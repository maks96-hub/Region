// Живой фон сайта. Один холст на всю страницу: он лежит под блоками, у которых есть data-scene,
// и рисует в каждом свою погоду. 0 лёд, 1 снег в тумане, 2 дождь на стекле, 3 тени листьев, 4 вода.
import { reduced } from './motion'

const HEAD = /* glsl */ `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 R;            // размер холста в точках
uniform float S;           // сколько точек в одном пикселе страницы
uniform float T, Y, P;     // время, прокрутка страницы, насколько пролистан блок (0..1)
uniform vec4 B;            // верх блока, низ, ширина мягкого края, прозрачность
uniform vec2 M;            // указатель или палец
uniform sampler2D A0, A1, A2;
uniform vec2 Z0;           // размер картинки
uniform vec3 K[6];         // круги на воде: x, y, возраст
#define W (R.x / S)
#define H (R.y / S)
float h1(vec2 p){ vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h2(vec2 p){ return vec2(h1(p), h1(p + 71.7)); }
float n1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
vec2 css(){ return vec2(gl_FragCoord.x, R.y - gl_FragCoord.y) / S; }
// картинка закрывает экран целиком и медленно едет, пока листаете блок
vec2 cover(vec2 c, float zoom){ vec2 d = Z0 * max(W / Z0.x, H / Z0.y) * zoom; return (c + (d - vec2(W, H)) * vec2(.5, P)) / d; }
void put(vec3 col, vec2 c){ float a = B.w * (B.z > 0. ? smoothstep(B.x - B.z, B.x + B.z, c.y) : 1.); o = vec4(col * a, a); }
`

const ICE = /* glsl */ `
void main(){
  vec2 c = css(), m = M - .5 * vec2(W, H), uv = cover(c, 1.2);
  vec3 a = texture(A0, uv).rgb;
  // второй слой льда лежит глубже и отстаёт, поэтому виден объём
  vec3 d = textureLod(A0, uv * 1.55 + vec2(.17, .09) + m * .00009, 3.).rgb;
  float l = dot(a, vec3(.25, .55, .2));
  vec3 col = a * a * vec3(.5, .56, .62) + d * vec3(.01, .11, .22) + vec3(.004, .025, .06);
  // фонарь подо льдом идёт за указателем
  float r = length((c - M) / min(max(W, 620.), H * 1.1));
  float beam = exp(-r * r * 7.);
  col += beam * (vec3(.02, .2, .34) + a * vec3(.12, .3, .36) + d * vec3(.0, .16, .2));
  // искры на гранях
  for (int i = 0; i < 2; i++){
    float s = i == 0 ? 74. : 128.;
    vec2 g = (c + vec2(0, Y * .2)) / s, id = floor(g), h = h2(id + float(i) * 19.);
    vec2 q = (fract(g) - .15 - .7 * h) * s;
    float tw = pow(.5 + .5 * sin(T * (.5 + h.x * 1.6) + h.y * 40. + (c.x + M.x) * .006), 26.) * step(.6, h1(id + 3.3));
    float star = exp(-dot(q, q) * .55) + .55 * exp(-abs(q.y) * 1.7 - abs(q.x) * .19) + .55 * exp(-abs(q.x) * 1.7 - abs(q.y) * .19);
    col += tw * star * vec3(.8, .94, 1.);
  }
  col = col / (1. + max(col - .32, 0.) * 1.5);
  put(col, c);
}`

const SNOW = /* glsl */ `
void main(){
  vec2 c = css();
  vec3 a = texture(A0, cover(c, 1.12)).rgb;
  float f = n1(c * .0021 + vec2(T * .035, 0.)) * .62 + n1(c * .0058 - vec2(T * .05, T * .012)) * .38;
  vec3 col = mix(a * a * vec3(.80, .86, .92) + vec3(.02, .03, .045), vec3(.70, .785, .87), smoothstep(.25, .95, f) * .62);
  col = mix(vec3(.675, .765, .87), col, .42);
  float wind = (M.x / W - .5) * 1.6 + .35;
  for (int i = 0; i < 6; i++){
    float k = float(i) / 5., s = mix(44., 210., k * k * .6 + k * .4);
    vec2 p = c + vec2(-T * wind * mix(16., 60., k), Y * (.12 + .5 * k) - T * mix(24., 104., k));
    p.x += sin(p.y * .006 + T * .3 + k * 9.) * 26. * k;
    vec2 id = floor(p / s), h = h2(id + k * 31.);
    vec2 q = (fract(p / s) - .5 - (h - .5) * .62) * s;
    q.x += sin(T * (.7 + h.y) + h.x * 6.3) * s * .07;
    float r = mix(1.2, 8.5, k * k) * (.55 + .8 * h.x), e = mix(.9, 5., k * k);
    col = mix(col, vec3(.985, .992, 1.), smoothstep(r + e, r - e, length(q)) * mix(.95, .42, k) * step(.3, h1(id + k)));
  }
  put(col, c);
}`

const RAIN = /* glsl */ `
// капля: куда смотрит точка внутри неё (-1..1) и маска
vec3 drops(vec2 c, float s, float seed, float amount){
  vec2 id = floor(c / s), h = h2(id + seed), f = fract(c / s) - .5;
  float n = h1(id + seed + 5.5), life = fract(T * (.02 + .05 * n) + h.x);
  float r = (.09 + .2 * h.y * h.y) * smoothstep(0., .12, life) * smoothstep(1., .86, life) * step(n, amount);
  vec2 d = f - (h - .5) * .5;
  d += .012 * sin(d.yx * 13. + h * 20.);
  vec2 v = d / max(r, .001);
  return vec3(v, smoothstep(1., .84, length(v)));
}
// бегущая капля и чистая дорожка за ней
vec4 runner(vec2 c, float w, float seed){
  float id = floor(c.x / w), h = h1(vec2(id, seed)), tall = w * 6.5;
  float t = T * (.55 + .5 * h) + h * 60.;
  float yy = c.y - (t + .42 * sin(t * 1.9) + .2 * sin(t * 4.3)) * w * 1.25;
  float row = floor(yy / tall);
  vec2 g = h2(vec2(id * 3.1 + seed, row));
  if (g.x > .62) return vec4(0);
  float x = (fract(c.x / w) - .5 - (g.y - .5) * .5 - .05 * sin(c.y * .024 + g.x * 30.)) * w, fy = fract(yy / tall);
  float r = w * (.075 + .06 * g.y);
  vec2 d = vec2(x, (fy - .84) * tall);
  d.y *= d.y < 0. ? .62 : 1.;
  float tr = smoothstep(r * .85, r * .45, abs(x)) * smoothstep(.12, .8, fy) * step(fy, .84);
  return vec4(d / r, smoothstep(1., .86, length(d) / r), tr);
}
vec2 city(vec2 c){ vec2 d = Z0 * max(W / Z0.x, H / Z0.y) * 1.08; return (c + (d - vec2(W, H)) * vec2(.5, mix(.62, 1., P))) / d; }
void main(){
  vec2 c = css();
  float wipe = texture(A2, c / vec2(W, H)).r;
  vec4 r1 = runner(c, 116., 1.), r2 = runner(c + vec2(37., 211.), 70., 7.);
  vec3 s1 = drops(c, 58., 11., .75), s2 = drops(c + 17., 27., 23., .8), s3 = drops(c + 5., 13., 37., .4);
  float dry = clamp(max(max(r1.w, r2.w), wipe), 0., 1.), keep = 1. - dry;
  vec2 v = vec2(0); float mask = 0.;
  if (s3.z * keep > mask){ mask = s3.z * keep * .6; v = s3.xy; }
  if (s2.z * keep > mask){ mask = s2.z * keep; v = s2.xy; }
  if (s1.z * keep > mask){ mask = s1.z * keep; v = s1.xy; }
  if (r2.z > mask){ mask = r2.z; v = r2.xy; }
  if (r1.z > mask){ mask = r1.z; v = r1.xy; }
  vec3 soft = texture(A1, city(c)).rgb;
  soft = max(mix(vec3(dot(soft, vec3(.3, .55, .15))), soft, 1.9), 0.);   // огни города сочнее
  float mist = n1(c * .9) * .5 + n1(c * .006 + T * .02) * .5;
  vec3 glass = soft * soft * 1.7 + soft * .42 + vec3(.012, .026, .044) * (.6 + mist);
  vec3 col = mix(glass, texture(A0, city(c)).rgb * mix(.9, 2.3, wipe) + soft * .1, dry * .94);
  // капля как линза: видно весь город вверх ногами
  vec3 lens = textureLod(A0, city(c - v * 170.), 1.5).rgb * 1.2 + soft * .6;
  lens *= mix(.72, 1.15, smoothstep(-.9, .9, -v.y));
  lens += .5 * smoothstep(.42, .0, length(v - vec2(-.36, -.46)));
  col = mix(col, lens, mask);
  col *= .84;
  col = col / (1. + max(col - .24, 0.) * 1.9);
  put(col, c);
}`

const LEAF = /* glsl */ `
void main(){
  vec2 c = css(), u = c / max(W, H);
  float gust = .5 + .5 * sin(T * .37 + sin(T * .21) * 2.);
  vec2 sway = vec2(n1(u * 2.4 + vec2(T * .16, 0.)) - .5, n1(u * 2.4 + vec2(9., T * .13)) - .5) * (.022 + .034 * gust);
  sway += (M / vec2(W, H) - .5) * -.012;
  vec2 uv = cover(c, 1.15);
  float near = textureLod(A0, uv + sway, 1.2).r;
  float far = textureLod(A0, uv.yx * vec2(1., .72) + .21 - sway * 1.7, 4.2).r;
  float sun = smoothstep(.16, .82, near) * mix(.55, 1., smoothstep(.2, .75, far));
  float wall = n1(c * .55) * .02 + n1(c * .045) * .035 + n1(c * vec2(.012, .03)) * .03;
  vec3 shade = vec3(.80, .625, .49), lit = vec3(1., .90, .705);
  vec3 col = mix(shade, lit, sun);
  col += vec3(.10, .03, -.03) * sun * (1. - sun) * 1.6;      // тёплая кромка между светом и тенью
  col += vec3(.04, .02, 0.) * (1. - length(u - .4)) - wall;
  for (int i = 0; i < 2; i++){
    float s = i == 0 ? 120. : 210.;
    vec2 p = c + vec2(T * 7., Y * .3 + T * (9. + float(i) * 6.)) + sway * 900., id = floor(p / s), h = h2(id + float(i) * 7.);
    vec2 q = (fract(p / s) - .15 - .7 * h) * s;
    col += vec3(.34, .28, .16) * exp(-dot(q, q) * .16) * sun * (.5 + .5 * sin(T + h.x * 30.));
  }
  put(col, c);
}`

const POOL = /* glsl */ `
// сетка света на дне: светлее всего там, где до двух точек одинаково далеко
float net(vec2 p, float t){
  p += .28 * sin(p.yx * 1.9 + t * vec2(.9, -.7));
  vec2 i = floor(p), f = fract(p); float a = 9., b = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
    vec2 g = vec2(x, y), h = h2(i + g), d = g + .5 + .42 * sin(t * (.7 + h.x) + h * 6.283) - f;
    float l = dot(d, d);
    if (l < a){ b = a; a = l; } else if (l < b) b = l;
  }
  float e = sqrt(b) - sqrt(a);
  return exp(-e * 9.) + .35 * exp(-e * 2.6);
}
void main(){
  vec2 c = css(), p = c + vec2(0, Y * .3), g = vec2(0);
  g += vec2(.8, .6) * cos(dot(p, vec2(.8, .6)) * .019 + T * 1.1);
  g += vec2(-.5, .86) * cos(dot(p, vec2(-.5, .86)) * .027 - T * 1.4) * .7;
  g += vec2(.96, -.28) * cos(dot(p, vec2(.96, -.28)) * .047 + T * 2.1) * .32;
  float gl = 0.;
  for (int i = 0; i < 6; i++){
    vec2 d = c - K[i].xy; float l = length(d) + .01, t = K[i].z;
    float w = sin((l - t * 190.) * .085) * exp(-pow((l - t * 190.) / 58., 2.)) * exp(-t * 1.25);
    g += d / l * w * 2.6; gl += w;
  }
  vec2 q = p + g * 7.5;
  float ts = 96.;
  vec2 t = abs(fract(q / ts) - .5), id = floor(q / ts);
  float seam = smoothstep(.462, .487, max(t.x, t.y));
  float deep = n1(q * .0016 + 3.);
  vec3 col = mix(vec3(.17, .70, .775), vec3(.36, .85, .855), smoothstep(.15, .85, deep));
  col *= .965 + .07 * h1(id);
  col = mix(col, col * 1.13 + .045, seam);
  float n = net(q * .0092, T * .62), n2 = net(q * .0067 + 7.3, T * .5 + 4.);
  col += vec3(.52, .55, .46) * (n * .5 + n2 * .32);
  col += gl * .16;
  col = min(col, vec3(1.));
  put(col, c);
}`

const FLAT = /* glsl */ `uniform vec3 C; void main(){ put(C, css()); }`
const VERT = `#version 300 es
void main(){ vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(p, 0, 1); }`

const SCENES: { frag: string; tex: string[] }[] = [
  { frag: ICE, tex: ['led'] },
  { frag: SNOW, tex: ['tuman'] },
  { frag: RAIN, tex: ['dozhd', 'dozhd-b'] },
  { frag: LEAF, tex: ['palma'] },
  { frag: POOL, tex: [] },
]
const EDGE = 110 // на сколько пикселей соседние погоды растворяются друг в друге

type Prog = { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null; ok: boolean }
type Scene = { prog: Prog; tex: WebGLTexture[]; size: [number, number]; left: number }
type Look = { scene: number; prev: number; mix: number }

export function startSky(canvas: HTMLCanvasElement): () => void {
  const html = document.documentElement
  const calm = reduced()
  const phone = matchMedia('(pointer: coarse)').matches
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' })
  if (!gl) return () => {}

  const par = gl.getExtension('KHR_parallel_shader_compile')
  const css = getComputedStyle(html)
  const base = SCENES.map((_, i) => {
    const h = css.getPropertyValue(`--sky-${i}`).trim()
    return [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255)
  })

  let scenes: (Scene | undefined)[] = []
  let flat: Prog
  let wipeTex: WebGLTexture
  let alive = true
  let lost = false
  let dirty = true

  const program = (frag: string): Prog => {
    const p = gl.createProgram()!
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, HEAD + frag]] as const) {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      gl.attachShader(p, s)
    }
    gl.linkProgram(p)
    const at = new Map<string, WebGLUniformLocation | null>()
    return { p, ok: false, u: (n) => (at.has(n) ? at.get(n)! : (at.set(n, gl.getUniformLocation(p, n)), at.get(n)!)) }
  }
  const done = (g: Prog) => {
    if (g.ok) return true
    if (par && !gl.getProgramParameter(g.p, par.COMPLETION_STATUS_KHR)) return false
    if (!gl.getProgramParameter(g.p, gl.LINK_STATUS)) {
      if (!gl.isContextLost()) console.error('sky:', gl.getAttachedShaders(g.p)!.map((s) => gl.getShaderInfoLog(s)).join(''))
      return false
    }
    return (g.ok = true)
  }
  const texture = (mip: boolean) => {
    const t = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT)
    return t
  }
  const load = (i: number) => {
    if (scenes[i]) return
    const { frag, tex } = SCENES[i]
    const s: Scene = { prog: program(frag), tex: [], size: [1, 1], left: tex.length }
    scenes[i] = s
    tex.forEach((name, k) => {
      const im = new Image()
      im.crossOrigin = 'anonymous'
      im.src = `./sky/${name}.webp`
      im.decode().then(() => {
        if (!alive || scenes[i] !== s) return
        s.tex[k] = texture(true)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im)
        gl.generateMipmap(gl.TEXTURE_2D)
        if (k === 0) s.size = [im.naturalWidth, im.naturalHeight]
        s.left--
        dirty = true
      }).catch(() => {}) // без картинки останется ровный цвет
    })
  }

  // След пальца на запотевшем стекле
  const pad = document.createElement('canvas')
  const ink = pad.getContext('2d')!
  let wet = 0
  let fade = 0

  const init = () => {
    scenes = []
    flat = program(FLAT)
    wipeTex = texture(false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(3))
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    html.classList.add('gl')
  }
  init()

  let w = 0
  let h = 0
  let quality = 1
  const size = () => {
    w = canvas.clientWidth
    h = canvas.clientHeight
    const cap = (phone ? 0.62e6 : 1.5e6) * quality
    const s = Math.min(devicePixelRatio, 2, Math.sqrt(cap / (w * h)))
    canvas.width = Math.round(w * s)
    canvas.height = Math.round(h * s)
    const ph = Math.round((200 * h) / w)
    if (pad.height !== ph || pad.width !== 200) {
      pad.width = 200
      pad.height = ph
    }
    dirty = true
  }
  const ro = new ResizeObserver(size)
  ro.observe(canvas)
  // погода или высота страницы поменялась: перерисовать, даже если движение отключено
  const wake = () => { dirty = true }
  const page = new ResizeObserver(wake)
  page.observe(document.body)
  const mo = new MutationObserver(wake)
  mo.observe(document.body, { subtree: true, attributeFilter: ['data-scene'] })

  // Указатель. Пока его нет, свет сам гуляет по экрану
  const mouse = { x: 0, y: 0, tx: 0, ty: 0, at: -1e9, lx: -999, ly: -999 }
  const rings = new Float32Array(18).map((_, i) => (i % 3 === 2 ? 99 : 0))
  let ring = 0
  const touch = (x: number, y: number, tap = false) => {
    const near = performance.now() - mouse.at < 160
    if (near && scenes[2] && !calm) {
      const k = pad.width / w
      ink.strokeStyle = '#fff'
      ink.lineCap = 'round'
      ink.lineWidth = (phone ? 46 : 62) * k
      ink.filter = `blur(${7 * k}px)`
      ink.beginPath()
      ink.moveTo(mouse.tx * k, mouse.ty * k)
      ink.lineTo(x * k, y * k)
      ink.stroke()
      wet = 9
    }
    mouse.tx = x
    mouse.ty = y
    mouse.at = performance.now()
    if (tap || Math.hypot(x - mouse.lx, y - mouse.ly) > 120) {
      rings.set([x, y, 0], ring * 3)
      ring = (ring + 1) % 6
      mouse.lx = x
      mouse.ly = y
    }
  }
  const onMove = (e: PointerEvent) => e.pointerType === 'mouse' && touch(e.clientX, e.clientY)
  const onDown = (e: PointerEvent) => touch(e.clientX, e.clientY, true)
  const onTouch = (e: TouchEvent) => touch(e.touches[0].clientX, e.touches[0].clientY)
  const onLost = (e: Event) => {
    e.preventDefault()
    lost = true
    html.classList.remove('gl')
  }
  const onBack = () => {
    lost = false
    init()
    dirty = true
  }
  if (!calm) {
    addEventListener('pointermove', onMove, { passive: true })
    addEventListener('pointerdown', onDown, { passive: true })
    addEventListener('touchmove', onTouch, { passive: true })
  }
  canvas.addEventListener('webglcontextlost', onLost)
  canvas.addEventListener('webglcontextrestored', onBack)

  const states = new WeakMap<Element, Look>()
  let lastY = -1
  let last = performance.now()
  let odd = false
  let raf = 0
  let slow = 0
  let count = 0

  const draw = (g: Prog, sc: Scene | null, top: number, bottom: number, edge: number, alpha: number, time: number) => {
    const s = canvas.width / w
    const y0 = Math.max(0, top - edge)
    const y1 = Math.min(h, bottom + EDGE)
    if (y1 <= y0) return
    gl.scissor(0, Math.floor((h - y1) * s), canvas.width, Math.ceil((y1 - y0) * s) + 1)
    gl.useProgram(g.p)
    gl.uniform2f(g.u('R'), canvas.width, canvas.height)
    gl.uniform1f(g.u('S'), s)
    gl.uniform1f(g.u('T'), time)
    gl.uniform1f(g.u('Y'), scrollY)
    gl.uniform1f(g.u('P'), Math.min(1, Math.max(0, -top / Math.max(1, bottom - top - h))))
    gl.uniform4f(g.u('B'), top, bottom, edge, alpha)
    gl.uniform2f(g.u('M'), mouse.x, mouse.y)
    if (sc) {
      gl.uniform2f(g.u('Z0'), sc.size[0], sc.size[1])
      gl.uniform3fv(g.u('K'), rings)
      ;[sc.tex[0], sc.tex[1], wipeTex].forEach((t, i) => {
        gl.activeTexture(gl.TEXTURE0 + i)
        gl.bindTexture(gl.TEXTURE_2D, t ?? null)
        gl.uniform1i(g.u(`A${i}`), i)
      })
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 3)
  }

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    if (lost || !w || document.hidden) return
    const moved = scrollY !== lastY
    odd = !odd
    // без движения и на телефоне рисуем реже: меньше греется
    if (!moved && !dirty && (calm || (phone && odd))) return
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now

    const seen: [Element, DOMRect][] = []
    let first: Element | null = null
    for (const el of document.querySelectorAll('[data-scene]')) {
      first ??= el
      const r = el.getBoundingClientRect()
      if (r.top < h * 2.2 && r.bottom > -h) load(+el.getAttribute('data-scene')!)
      if (r.top < h + EDGE && r.bottom > -EDGE) seen.push([el, r])
    }
    lastY = scrollY
    if (!seen.length || !done(flat)) return
    dirty = false

    const time = calm ? 12 : now / 1000
    const idle = now - mouse.at > 4000
    const gx = idle ? w * (0.5 + 0.34 * Math.sin(time * 0.23)) : mouse.tx
    const gy = idle ? h * (0.46 + 0.3 * Math.sin(time * 0.31 + 1)) : mouse.ty
    const k = calm ? 1 : 1 - Math.exp(-dt * (idle ? 0.9 : 6))
    mouse.x += (gx - mouse.x) * k
    mouse.y += (gy - mouse.y) * k
    for (let i = 2; i < 18; i += 3) rings[i] += dt
    if (wet > 0) {
      wet -= dt
      fade += dt
      // запотевает обратно ступеньками: слишком слабая заливка застревает на округлении
      if (fade > 0.15 || wet <= 0) {
        ink.filter = 'none'
        ink.fillStyle = `rgb(0 0 0 / ${wet <= 0 ? 1 : 0.055})`
        ink.fillRect(0, 0, pad.width, pad.height)
        fade = 0
      }
      gl.activeTexture(gl.TEXTURE2)
      gl.bindTexture(gl.TEXTURE_2D, wipeTex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pad)
    }

    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.enable(gl.SCISSOR_TEST)
    for (const [el, r] of seen) {
      const want = +el.getAttribute('data-scene')!
      let s = states.get(el)
      if (!s) states.set(el, (s = { scene: want, prev: -1, mix: 0 }))
      if (s.scene !== want) {
        if (s.mix > 0.4) s.prev = s.scene
        s.scene = want
        s.mix = 0
      }
      const sc = scenes[want]
      const ready = !!sc && !sc.left && done(sc.prog)
      if (ready) s.mix = calm ? 1 : Math.min(1, s.mix + dt / 0.8)
      else dirty = true
      const edge = el === first ? 0 : EDGE
      if (s.mix < 1) {
        dirty = true
        const old = s.prev >= 0 ? scenes[s.prev] : undefined
        if (old && !old.left && done(old.prog)) draw(old.prog, old, r.top, r.bottom, edge, 1, time)
        else {
          gl.useProgram(flat.p)
          gl.uniform3fv(flat.u('C'), base[want])
          draw(flat, null, r.top, r.bottom, edge, 1, time)
        }
      }
      if (ready) draw(sc.prog, sc, r.top, r.bottom, edge, s.mix * s.mix * (3 - 2 * s.mix), time)
    }

    // не успеваем за экраном: чуть уменьшаем чёткость фона
    if (!calm && quality > 0.3) {
      slow += dt
      if (++count === 50) {
        if (slow / count > (phone ? 0.052 : 0.03)) {
          quality *= 0.7
          size()
        }
        slow = count = 0
      }
    }
  }
  raf = requestAnimationFrame(frame)

  return () => {
    alive = false
    cancelAnimationFrame(raf)
    ro.disconnect()
    page.disconnect()
    mo.disconnect()
    removeEventListener('pointermove', onMove)
    removeEventListener('pointerdown', onDown)
    removeEventListener('touchmove', onTouch)
    canvas.removeEventListener('webglcontextlost', onLost)
    canvas.removeEventListener('webglcontextrestored', onBack)
    html.classList.remove('gl')
  }
}
