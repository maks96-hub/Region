import { retry } from '../lib/load'
import { WORDMARK } from '../assets/wordmark'

/**
 * Первый экран: фотография, разложенная по глубине, на чистом WebGL.
 * Название стоит между чёрным фоном и ложкой, свет и камера живут в шейдере.
 */
const VERT = `attribute vec2 p; varying vec2 v; void main(){ v = p*.5+.5; v.y = 1.-v.y; gl_Position = vec4(p,0.,1.); }`
const FRAG = `
precision highp float;
varying vec2 v;
uniform sampler2D uImg, uDepth, uMatte, uText;
uniform vec2 uOrg, uSpan;          // видимая часть снимка: начало и размер
uniform vec4 uBox;                 // место названия на экране: x, y, w, h (0..1)
uniform vec2 uPan;
uniform float uDolly, uTime, uLight, uFade, uReady, uAspect;
uniform float uL[6]; uniform vec2 uLB[6];
uniform vec2 uLamp;

float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n(p); p=p*2.03+17.; a*=.5; } return s; }

float text(vec2 s){
  vec2 q = (s-uBox.xy)/uBox.zw;
  if(q.x<0.||q.x>1.) return 0.;
  float off = 1.;
  for(int i=0;i<6;i++){ if(q.x>=uLB[i].x && q.x<uLB[i].y) off = uL[i]; }
  q.y -= off*1.06;
  if(q.y<0.||q.y>1.) return 0.;
  return texture2D(uText,q).r;
}

void main(){
  vec2 base = uOrg + v*uSpan;
  vec2 c = vec2(.5,.5);
  // смещение по карте глубины: несколько шагов, чтобы края не рвались
  vec2 uv = base;
  for(int i=0;i<5;i++){
    float d = texture2D(uDepth, clamp(uv,0.,1.)).r;
    vec2 goal = c + (base-c)*(1.-uDolly*(.35+d)) + uPan*(d-.42);
    uv = mix(uv, goal, .72);
  }
  uv = clamp(uv, .001, .999);
  float d = texture2D(uDepth, uv).r;
  vec3 img = texture2D(uImg, uv).rgb;
  float m = texture2D(uMatte, uv).r;

  // тёплое пятно света идёт по столу, второе следует за курсором
  float asp = uSpan.x/uSpan.y;
  vec2 lamp = vec2(.47+.13*sin(uTime*.21), .5+.05*cos(uTime*.17));
  float a = exp(-dot((uv-lamp)*vec2(1.15,1.5),(uv-lamp)*vec2(1.15,1.5))*7.5);
  float b = exp(-dot(uv-uLamp,uv-uLamp)*17.);
  vec3 warm = mix(vec3(.86,.92,1.0), vec3(1.07,.985,.87), a);
  float breathe = 1.+.035*sin(uTime*.9)+.02*sin(uTime*2.3);
  vec3 col = img*warm*(.62+.40*a*breathe+.30*b);
  // включение света: от спокойной полутени к полной яркости, начиная с тарелки
  float on = smoothstep(0.,1., uLight*1.7 - length((uv-vec2(.5,.5))*vec2(1.,1.2))*1.05);
  col = col*on; col = mix(col, 1.-exp(-col*1.7), smoothstep(.62,1.05,max(col.r,max(col.g,col.b)))*.8);

  // пар над соусом
  vec2 st = uv-vec2(.52,.40);
  float sway = (fbm(vec2(uv.y*5.+uTime*.16, uTime*.09))-.5)*.16*smoothstep(0.,-.3,st.y);
  float sm = fbm(vec2((st.x+sway)*11., uv.y*5.5+uTime*.23));
  sm = smoothstep(.42,.86,sm)*smoothstep(.13,.0,abs(st.x+sway))*smoothstep(.02,-.05,st.y)*smoothstep(-.34,-.06,st.y);
  vec3 steam = vec3(.86,.80,.74)*sm*.34*on;

  // название: за предметами, перед чёрным фоном; пар проходит перед ним
  float t = text(v - uPan*vec2(.10,.08));
  float glow = .80+.20*exp(-pow((v.x-lamp.x+uOrg.x*0.)*2.0,2.));
  vec3 letter = vec3(.957,.918,.855)*glow;
  float behind = 1.-m*uReady*clamp(on*1.6,0.,1.);
  col = mix(col, letter + col*.25, t*behind*uFade);
  col += steam*(1.-.25*t);

  // низ уходит в цвет страницы
  vec3 ink = vec3(.047,.035,.027);
  col = mix(col, ink, smoothstep(.72,1.,v.y)*.62);
  col = mix(ink, col, uFade);
  col += (h(v*917.+fract(uTime))-.5)*.022;
  gl_FragColor = vec4(max(col, ink*.55),1.);
}`

type Frame = { x: number; y: number; w: number; h: number }
export type HeroState = {
  /** Высота букв: 1 скрыты, 0 на месте */
  letters: number[]
  light: number
  dolly: number
  fade: number
}

const load = (src: string, srcset?: string, sizes?: string) => retry(() =>
  new Promise<HTMLImageElement>((ok, no) => {
    const i = new Image()
    i.decoding = 'async'
    if (srcset) { i.sizes = sizes ?? '100vw'; i.srcset = srcset }
    i.onload = () => ok(i)
    i.onerror = no
    i.src = src
  }))

export function createHero(canvas: HTMLCanvasElement, state: HeroState, onReady: () => void, onFail: () => void) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' })
  if (!gl) return null
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader')
    return s
  }
  let prog: WebGLProgram
  try {
    prog = gl.createProgram()!
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  } catch {
    return null
  }
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(prog, 'p')
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)

  const U = Object.fromEntries(
    ['uImg', 'uDepth', 'uMatte', 'uText', 'uOrg', 'uSpan', 'uBox', 'uPan', 'uDolly', 'uTime', 'uLight', 'uFade', 'uReady', 'uL', 'uLB', 'uLamp'].map((k) => [k, gl.getUniformLocation(prog, k)]),
  ) as Record<string, WebGLUniformLocation | null>

  const tex = (unit: number) => {
    const t = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]))
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    return t
  }
  const fill = (unit: number, src: TexImageSource) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src)
  }
  const textures = [0, 1, 2, 3].map(tex)
  gl.uniform1i(U.uImg, 0); gl.uniform1i(U.uDepth, 1); gl.uniform1i(U.uMatte, 2); gl.uniform1i(U.uText, 3)

  const H = WORDMARK.cap - WORDMARK.top
  let ready = 0
  let dead = false
  let W = 1
  let Hh = 1

  const text = document.createElement('canvas')
  const drawText = (px: number) => {
    const max = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE) as number, 4096)
    text.width = Math.min(max, Math.round(px))
    text.height = Math.round((text.width * H) / WORDMARK.width)
    const c = text.getContext('2d')!
    const k = text.width / WORDMARK.width
    c.fillStyle = '#000'
    c.fillRect(0, 0, text.width, text.height)
    c.setTransform(k, 0, 0, k, 0, -WORDMARK.top * k)
    c.fillStyle = '#fff'
    for (const l of WORDMARK.letters) c.fill(new Path2D(l.d))
    fill(3, text)
  }
  // границы букв посередине просветов, чтобы каждая поднималась сама
  const ls = WORDMARK.letters
  const bounds = ls.flatMap((l, i) => [i ? (ls[i - 1].x2 + l.x) / 2 / WORDMARK.width : -0.01, i < ls.length - 1 ? (l.x2 + ls[i + 1].x) / 2 / WORDMARK.width : 1.01])
  gl.uniform2fv(U.uLB, new Float32Array(bounds))

  const box: Frame = { x: 0, y: 0, w: 1, h: 1 }
  const resize = (frame: Frame) => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    W = canvas.clientWidth
    Hh = canvas.clientHeight
    if (!W || !Hh) return
    const k = W * Hh * dpr * dpr > 5.2e6 ? Math.sqrt(5.2e6 / (W * Hh)) : dpr // потолок по числу точек
    canvas.width = Math.round(W * k)
    canvas.height = Math.round(Hh * k)
    gl.viewport(0, 0, canvas.width, canvas.height)
    Object.assign(box, frame)
    drawText(frame.w * k * 1.05)
    gl.uniform4f(U.uBox, frame.x / W, frame.y / Hh, frame.w / W, frame.h / Hh)
    // кадр: на широком экране снимок по ширине, на узком по высоте с центром на тарелке
    const wide = W / Hh > 0.92
    const side = wide ? Math.max(W, Hh / 0.86) : Hh * 1.02
    const sx = W / side
    const sy = Hh / side
    const ox = wide ? (1 - sx) / 2 : Math.min(1 - sx, Math.max(0, 0.445 - sx / 2))
    const oy = wide ? Math.min(1 - sy, Math.max(0, 0.665 - (Hh - Math.min(150, Hh * 0.17)) / side)) : 0
    gl.uniform2f(U.uOrg, ox, oy)
    gl.uniform2f(U.uSpan, sx, sy)
  }

  const pan = { x: 0, y: 0 }
  const lamp = { x: 0.5, y: 0.5 }
  const draw = (time: number, p: { x: number; y: number }, l: { x: number; y: number }) => {
    if (dead) return
    pan.x += (p.x - pan.x) * 0.045
    pan.y += (p.y - pan.y) * 0.045
    lamp.x += (l.x - lamp.x) * 0.05
    lamp.y += (l.y - lamp.y) * 0.05
    gl.uniform2f(U.uPan, pan.x * 0.03, pan.y * 0.02)
    gl.uniform2f(U.uLamp, lamp.x, lamp.y)
    gl.uniform1f(U.uTime, time)
    gl.uniform1f(U.uDolly, state.dolly)
    gl.uniform1f(U.uLight, ready ? state.light : 0)
    gl.uniform1f(U.uFade, state.fade)
    gl.uniform1f(U.uReady, ready)
    gl.uniform1fv(U.uL, new Float32Array(state.letters))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  Promise.all([
    load('/img/hero-1600.webp', '/img/hero-1080.avif 1080w, /img/hero-1600.avif 1600w, /img/hero-2560.avif 2560w', 'max(100vw, 100vh)').catch(() => load('/img/hero-1600.webp')),
    load('/img/hero-depth.webp'),
    load('/img/hero-matte.webp'),
  ])
    .then(([a, b, c]) => {
      if (dead) return
      fill(0, a); fill(1, b); fill(2, c)
      ready = 1
      onReady()
    })
    .catch(() => { if (!dead) onFail() })

  return {
    resize,
    draw,
    destroy: () => {
      dead = true
      textures.forEach((t) => gl.deleteTexture(t))
      gl.deleteProgram(prog)
    },
  }
}
