import { oceanFrag, oceanVert } from './shaders'

/**
 * Живой первый кадр. Большая 3D-сцена собирается несколько секунд, а здесь всего две вещи, которые в ней движутся:
 * вода и огни на маршрутах. Они рисуются поверх готовой картинки теми же формулами, что и в сцене, поэтому
 * заставка живая сразу после открытия страницы, а смена на 3D незаметна.
 * Картинка scene-XXX.webp, отражение water-XXX.webp и числа scene-XXX.json снимает scripts/first-frame.cjs.
 */

type Surface = HTMLCanvasElement | OffscreenCanvas
interface Kit { map: string; water: string; waves: string; sea: [string, string] }
interface Control { hold: boolean; off: boolean; wake: () => void }
export interface Prelude { name: string; hold: (on: boolean) => void; stop: () => void }
type Live = HTMLCanvasElement & { prelude?: Prelude; began?: number }

/** Числа, снятые вместе с картинкой. Точка маршрута: x, y на экране (от −1 до 1), место на линии, видимость */
export interface Shot {
  size: [number, number]
  proj: number[]; view: number[]; tex: number[]; eye: number[]
  ship: number[]; dir: number[]; sun: number[]; haze: number[]
  lanes: { c: number[]; v: number; o: number; n: number; w: number; p: number[] }[]
  hubs: number[][]
  hub: number
}

/** Вся программа внутри одной функции: она уходит в отдельный поток текстом, поэтому снаружи ничего не берёт */
async function play(kit: Kit, surface: Surface, ctl: Control, started: (at: number) => void) {
  const get = (url: string) => fetch(url, { priority: 'high' }).then((r) => (r.ok ? r : Promise.reject(new Error(url))))
  const picture = async (url: string) => createImageBitmap(await (await get(url)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
  const [shot, water, waves] = await Promise.all([get(kit.map).then((r) => r.json() as Promise<Shot>), picture(kit.water), picture(kit.waves)])
  if (ctl.off) return
  const gl = surface.getContext('webgl2', { alpha: true, antialias: true, depth: false, stencil: false, failIfMajorPerformanceCaveat: true }) as WebGL2RenderingContext | null
  if (!gl) return

  const head = '#version 300 es\nprecision highp float;precision highp int;\n'
  const program = (vert: string, frag: string) => {
    const p = gl.createProgram()
    for (const [type, code] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
      const s = gl.createShader(type)!
      gl.shaderSource(s, head + code)
      gl.compileShader(s)
      gl.attachShader(p, s)
    }
    gl.linkProgram(p)
    return p
  }
  /* общая часть: картинка water-XXX разбита на три окна: отражение, где видна вода, где видно небо и Землю */
  const shared = `uniform sampler2D tWater; uniform vec2 uSize; out vec4 color;
    vec3 enc(vec3 c){ return mix(1.055 * pow(max(c, 0.), vec3(.41666)) - .055, c * 12.92, vec3(lessThanEqual(c, vec3(.0031308)))); }
    float pane(float n){ vec2 p = gl_FragCoord.xy / uSize; return texture(tWater, vec2((n + clamp(p.x, .002, .998)) / 3., 1. - p.y)).r; }\n`
  const sea = program(
    `#define varying out\nin vec3 position; uniform mat4 modelMatrix, viewMatrix, projectionMatrix;\n${kit.sea[0]}`,
    `#define varying in\n#define texture2D texture\n#define gl_FragColor color\nuniform vec3 cameraPosition; uniform float uShow;\n${shared}
    vec4 mirrorAt(vec2 p){ vec3 c = texture(tWater, vec2(p.x / 3., 1. - p.y)).rgb; return vec4(c * c * 2., 1.); }
    vec3 film(vec3 c){
      c = mat3(.59719,.07600,.02840, .35458,.90834,.13383, .04823,.01566,.83777) * (c * 1.75);
      c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .4329510) + .238081);
      return clamp(mat3(1.60475,-.10208,-.00327, -.53108,1.10813,-.07276, -.07367,-.00605,1.07602) * c, 0., 1.);
    }\n${kit.sea[1]}`,
  )
  /* огни маршрутов прибавляются к картинке, где сама линия уже нарисована */
  const glow = program(
    `in vec4 aPos; in vec4 aHue; in vec3 aRun; out float vT, vS, vV; out vec3 vHue; flat out vec3 vRun;
    void main(){ vT = aPos.z; vV = aPos.w; vS = aHue.w; vHue = aHue.rgb; vRun = aRun; gl_Position = vec4(aPos.xy, 0., 1.); }`,
    `${shared} in float vT, vS, vV; in vec3 vHue; flat in vec3 vRun; uniform float uTime, uShow;
    void main(){
      float show = uShow * smoothstep(.1, .9, pane(2.));
      if (vRun.z < 0.) {
        float d = length(vec2(vT, vS)), t = fract(uTime * .28 + vRun.y);
        color = vec4(vec3(.55, .72, 1.) * smoothstep(.09, .0, abs(d - t * .95)) * (1. - t) * .55 * vV * show, 0.);
        return;
      }
      float f = fract(vT * vRun.z - uTime * vRun.x + vRun.y);
      float h = pow(f, 40.) + pow(f, 7.) * .3;
      color = vec4((enc(vHue * (.2 + h * 1.25) * vV + h * .55 * vV) - enc(vHue * .2 * vV)) * show, 0.);
    }`,
  )
  if (!gl.getProgramParameter(sea, gl.LINK_STATUS) || !gl.getProgramParameter(glow, gl.LINK_STATUS)) throw new Error(`первый кадр: ${gl.getProgramInfoLog(sea)} ${gl.getProgramInfoLog(glow)}`)

  const load = (unit: number, image: ImageBitmap, wrap: number) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap)
    if (wrap === gl.REPEAT) {
      gl.generateMipmap(gl.TEXTURE_2D)
      const sharp = gl.getExtension('EXT_texture_filter_anisotropic')
      if (sharp) gl.texParameteri(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(sharp.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number))
    } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    image.close()
  }
  load(0, water, gl.CLAMP_TO_EDGE)
  load(1, waves, gl.REPEAT)

  /* вода: одна большая плоскость, как в сцене */
  const plane = [-700, 0, 40, 700, 0, 40, -700, 0, -540, 700, 0, -540]
  /* огни: лента вдоль каждой линии (по два края на точку) и квадрат вокруг каждого узла */
  const [W, H] = shot.size, ribbon: number[] = []
  const quad = (a: number[], b: number[], c: number[], d: number[]) => ribbon.push(...a, ...b, ...c, ...b, ...d, ...c)
  for (const l of shot.lanes) {
    const edge = (i: number, side: number) => {
      const p = l.p, a = Math.max(0, i - 1) * 4, b = Math.min(p.length / 4 - 1, i + 1) * 4
      const dx = (p[b]! - p[a]!) * W, dy = (p[b + 1]! - p[a + 1]!) * H, k = l.w * H / (Math.hypot(dx, dy) || 1) * side
      return [p[i * 4]! - dy * k / W, p[i * 4 + 1]! + dx * k / H, p[i * 4 + 2]!, p[i * 4 + 3]!, ...l.c, 0, l.v, l.o, l.n]
    }
    for (let i = 0; i < l.p.length / 4 - 1; i++) quad(edge(i, 1), edge(i, -1), edge(i + 1, 1), edge(i + 1, -1))
  }
  for (const [x, y, see, seed] of shot.hubs as [number, number, number, number][]) {
    const corner = (i: number, j: number) => [x + i * shot.hub * H / W, y + j * shot.hub, i, see, 0, 0, 0, j, 0, seed, -1]
    quad(corner(-1, -1), corner(1, -1), corner(-1, 1), corner(1, 1))
  }
  const shape = (p: WebGLProgram, data: number[], parts: [string, number][]) => {
    const vao = gl.createVertexArray(), all = parts.reduce((n, [, k]) => n + k, 0)
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW)
    let at = 0
    for (const [name, k] of parts) {
      const i = gl.getAttribLocation(p, name)
      if (i >= 0) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, all * 4, at * 4) }
      at += k
    }
    return vao
  }
  const seaShape = shape(sea, plane, [['position', 3]])
  const glowShape = shape(glow, ribbon, [['aPos', 4], ['aHue', 4], ['aRun', 3]])

  const spot = (p: WebGLProgram, name: string) => gl.getUniformLocation(p, name)
  gl.useProgram(sea)
  for (const [name, m] of [['projectionMatrix', shot.proj], ['viewMatrix', shot.view], ['uTexMatrix', shot.tex]] as const) gl.uniformMatrix4fv(spot(sea, name), false, m)
  gl.uniformMatrix4fv(spot(sea, 'modelMatrix'), false, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])
  for (const [name, v] of [['cameraPosition', shot.eye], ['uSun', shot.sun], ['uHaze', shot.haze]] as const) gl.uniform3fv(spot(sea, name), v)
  gl.uniform2fv(spot(sea, 'uShipPos'), shot.ship)
  gl.uniform2fv(spot(sea, 'uShipDir'), shot.dir)
  gl.uniform1f(spot(sea, 'uShipLen'), 13)
  gl.uniform1f(spot(sea, 'uFade'), 1)
  gl.uniform1i(spot(sea, 'tWaves'), 1)

  const seaTime = spot(sea, 'uTime'), seaShow = spot(sea, 'uShow'), seaSize = spot(sea, 'uSize')
  const glowTime = spot(glow, 'uTime'), glowShow = spot(glow, 'uShow'), glowSize = spot(glow, 'uSize')
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

  const now = () => performance.timeOrigin + performance.now()
  const next = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (f: FrameRequestCallback) => setTimeout(() => f(performance.now()), 16)
  let began = 0, last = 0, asleep = false
  /* следующий кадр начинаем, только когда видеокарта закончила прошлый: иначе очередь мешала бы собираться 3D-сцене */
  let mark: WebGLSync | null = null, strain = 0, rest = 0
  const least = surface.width * 0.5
  const frame = (at: number) => {
    if (ctl.off || gl.isContextLost()) { gl.getExtension('WEBGL_lose_context')?.loseContext(); return }
    asleep = ctl.hold
    if (asleep) return
    next(frame)
    const gap = at - last
    if (mark) {
      if (gl.getSyncParameter(mark, gl.SYNC_STATUS) !== gl.SIGNALED) {
        if (gap > 12) strain++
        /* кадр идёт дольше двух обновлений экрана: после него столько же отдыхаем */
        if (gap > 20) rest++
        return
      }
      gl.deleteSync(mark)
      mark = null
      strain = Math.max(0, strain - 0.25)
    }
    if (rest > 0) { rest--; return }
    /* на экранах 120 Гц рисуем через кадр */
    if (gap < 9.5) return
    last = at
    /* слабое устройство: рисуем воду чуть мельче, зато ровно */
    if (strain > 10) {
      strain = 0
      if (surface.width > least) { surface.width = Math.round(surface.width * 0.8); surface.height = Math.round(surface.height * 0.8) }
    }
    if (!began) started(began = now())
    const t = (now() - began) / 1000, w = surface.width, h = surface.height, show = Math.min(1, t / 0.25)
    gl.viewport(0, 0, w, h)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.useProgram(sea)
    gl.uniform1f(seaTime, t + 40)
    gl.uniform1f(seaShow, show)
    gl.uniform2f(seaSize, w, h)
    gl.bindVertexArray(seaShape)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    gl.useProgram(glow)
    gl.uniform1f(glowTime, t + 3)
    gl.uniform1f(glowShow, show)
    gl.uniform2f(glowSize, w, h)
    gl.bindVertexArray(glowShape)
    gl.drawArrays(gl.TRIANGLES, 0, ribbon.length / 11)
    mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    gl.flush()
  }
  ctl.wake = () => { if (asleep) { asleep = false; next(frame) } }
  next(frame)
}

/** Шейдер воды общий со сценой; здесь меняется только откуда берётся отражение и как результат ложится на картинку */
const sea: [string, string] = [oceanVert, oceanFrag
  .replace('uniform sampler2D tMirror, tWaves;', 'uniform sampler2D tWaves;')
  .replaceAll('texture2D(tMirror, ', 'mirrorAt(')
  .replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = film(gl_FragColor.rgb);')
  .replace('#include <colorspace_fragment>', 'float seen = smoothstep(.35, .95, pane(1.)) * uShow; gl_FragColor = vec4(enc(gl_FragColor.rgb) * seen, seen);')]

/** Какая картинка стоит на экране сейчас: scene-046, scene-160… */
export function sceneName(canvas: HTMLCanvasElement) {
  const box = canvas.parentElement!
  const fit = [...box.querySelectorAll('source')].find((s) => matchMedia(s.media).matches)
  return fit?.getAttribute('srcset') ?? box.querySelector('img')?.getAttribute('src') ?? ''
}

export function startPrelude(el: HTMLCanvasElement): Prelude | null {
  const canvas = el as Live
  if (canvas.prelude) return canvas.prelude
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  const name = sceneName(canvas)
  if (conn?.saveData || !name || !('WebGL2RenderingContext' in window)) return null
  const full = (path: string) => new URL(path, document.baseURI).href
  const kit: Kit = { map: full(name.replace('.webp', '.json')), water: full(name.replace('scene-', 'water-')), waves: full(name.replace(/hero\/.*/, 'textures/ocean-normals.webp')), sea }

  /* рисуем столько точек, сколько нужно экрану, но не больше самой картинки */
  const box = canvas.parentElement!.getBoundingClientRect(), shape = +name.match(/(\d+)\.webp/)![1]! / 100
  canvas.height = Math.round(Math.min(1700, Math.max(box.height, box.width / shape) * Math.min(devicePixelRatio || 1, 1.75)))
  canvas.width = Math.round(canvas.height * shape)

  const started = (at: number) => { canvas.began = at }
  /* отдельный поток не замечает, как страница в это время загружает и собирает всё остальное */
  let probe: WebGLRenderingContext | null = null
  try { probe = new OffscreenCanvas(1, 1).getContext('webgl2', { failIfMajorPerformanceCaveat: true }) as WebGLRenderingContext | null } catch { /* старый браузер */ }
  if (probe && 'transferControlToOffscreen' in canvas) {
    probe.getExtension('WEBGL_lose_context')?.loseContext()
    const code = `const ctl={hold:false,off:false,wake(){}};onmessage=({data:d})=>{if(d.kit)(${play})(d.kit,d.surface,ctl,(at)=>postMessage(at)).catch((e)=>console.warn(e));else{ctl.hold=d.hold;ctl.wake()}}`
    const worker = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })))
    const surface = canvas.transferControlToOffscreen()
    worker.onmessage = (e: MessageEvent<number>) => started(e.data)
    worker.postMessage({ kit, surface }, [surface])
    canvas.prelude = { name, hold: (hold) => worker.postMessage({ hold }), stop: () => worker.terminate() }
  } else {
    const ctl: Control = { hold: false, off: false, wake() {} }
    play(kit, canvas, ctl, started).catch((e: unknown) => console.warn(e))
    canvas.prelude = { name, hold: (hold) => { ctl.hold = hold; ctl.wake() }, stop: () => { ctl.off = true } }
  }
  return canvas.prelude
}

/** Когда первый кадр начал двигаться, мс от 1970 года; 0 = ещё не начал */
export const preludeBegan = (el: HTMLCanvasElement | null) => (el as Live | null)?.began ?? 0
