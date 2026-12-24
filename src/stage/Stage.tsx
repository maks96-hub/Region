import { createRoot, useFrame, useThree, type ReconcilerRoot } from '@react-three/fiber'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Safe } from '../components/Safe'
import { hubs, minorHubs } from '../data/hubs'
import { lanes } from '../data/lanes'
import { laneCurve, toVec } from './geo'
import type { Images, Quality } from './images'
import { Labels } from './labels'
import { Ocean } from './Ocean'
import { atmoFrag, atmoVert, earthFrag, earthVert, hazeFrag, hazeVert, hubFrag, hubVert, laneFrag, laneVert, skyFrag, starsFrag, starsVert } from './shaders'
import { sceneShape } from './scenes'
import { createShip, SHIP_FONT, SHIP_LENGTH } from './ship'
import { HOME_VIEW, stage } from './state'

const EARTH_D = 420
const SHIP_SCALE = 13 / SHIP_LENGTH
const HAZE = new THREE.Color('#10264a')
const TOP = new THREE.Color('#060b16')
const lerp = THREE.MathUtils.lerp
/** Сколько миллисекунд может занимать кадр, чтобы 60 кадров в секунду держались с запасом */
const ROOM = 10
const ease = (t: number) => t * t * (3 - 2 * t)

/** Композиция кадра в долях экрана: где стоит Земля и на какой высоте горизонт */
function layout(aspect: number) {
  if (aspect > 1.15)
    return { fov: 28, horizon: 0.54, ship: 0.49, shipX: 0.37, yaw: 0.6, hero: { x: 0.34, y: 0.1, r: 0.475 }, net: { x: aspect > 1.5 ? 0.09 : 0.14, y: 0, r: aspect > 1.5 ? 0.4 : 0.36 } }
  if (aspect > 0.65)
    return { fov: 34, horizon: 0.05, ship: 0.74, shipX: 0.12, yaw: 0.56, hero: { x: 0.24, y: 0.4, r: 0.33 }, net: { x: 0, y: 0.2, r: 0.27 } }
  return { fov: 40, horizon: -0.17, ship: 0.96, shipX: 0.04, yaw: 0.6, hero: { x: 0.3, y: 0.52, r: 0.265 }, net: { x: 0, y: 0.18, r: 0.205 } }
}

/** Отдаёт управление странице между тяжёлыми шагами: прокрутка и нажатия не ждут, пока соберётся вся сцена */
const breathe = () => new Promise<void>((done) => requestAnimationFrame(() => window.setTimeout(done)))
const wait = (ms: number) => new Promise<void>((done) => window.setTimeout(done, ms))

/** Окружение для бликов на металле */
function makeSurroundings(gl: THREE.WebGLRenderer) {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 128
  const g = c.getContext('2d')!
  const v = g.createLinearGradient(0, 0, 0, 128)
  v.addColorStop(0, '#0a1430'); v.addColorStop(0.42, '#1c3a78'); v.addColorStop(0.5, '#6d93d8'); v.addColorStop(0.53, '#0a1526'); v.addColorStop(1, '#04080f')
  g.fillStyle = v
  g.fillRect(0, 0, 256, 128)
  const s = g.createRadialGradient(170, 40, 0, 170, 40, 26)
  s.addColorStop(0, '#fff3df'); s.addColorStop(1, 'transparent')
  g.fillStyle = s
  g.fillRect(0, 0, 256, 128)
  const t = new THREE.CanvasTexture(c)
  t.mapping = THREE.EquirectangularReflectionMapping
  t.colorSpace = THREE.SRGBColorSpace
  const pm = new THREE.PMREMGenerator(gl)
  const env = pm.fromEquirectangular(t)
  t.dispose()
  pm.dispose()
  return env
}

/** Сколько кадров подряд рисуется на каждом шаге разогрева */
const WARM = [1, 1, 1, 5]

/** Ждёт, пока видеокарта выполнит всё, что ей передали, и говорит, сколько это заняло */
async function finished(gl: THREE.WebGLRenderer, from: number) {
  const ctx = gl.getContext() as WebGL2RenderingContext
  const mark = ctx.fenceSync(ctx.SYNC_GPU_COMMANDS_COMPLETE, 0)
  ctx.flush()
  while (mark && !ctx.isContextLost() && ctx.getSyncParameter(mark, ctx.SYNC_STATUS) !== ctx.SIGNALED) {
    if (performance.now() - from > 4000) break
    await wait(1)
  }
  if (mark) ctx.deleteSync(mark)
  return performance.now() - from
}

async function buildWorld(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, quality: Quality, images: Promise<Images>, alive: () => boolean) {
  await Promise.race([document.fonts?.load(SHIP_FONT), wait(1200)])
  await breathe()
  const ship = await createShip(breathe)
  const img = await images
  /* пока выезжает заголовок, видеокарту не занимаем: загрузка текстур и сборка шейдеров подождут */
  await wait(Math.max(0, stage.textUntil - performance.now()))
  if (!alive()) return null
  /* проверка шейдеров нужна только при разработке: каждая такая проверка останавливает страницу, пока видеокарта не ответит */
  gl.debug.checkShaderErrors = import.meta.env.DEV
  const env = makeSurroundings(gl)
  scene.environment = env.texture
  const tex = {} as Record<keyof Images, THREE.Texture>
  for (const name of Object.keys(img) as (keyof Images)[]) {
    await breathe()
    if (!alive()) return null
    const t = tex[name] = new THREE.Texture(img[name])
    t.flipY = false
    t.colorSpace = name === 'day' ? THREE.SRGBColorSpace : THREE.NoColorSpace
    t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())
    t.wrapS = THREE.RepeatWrapping
    t.wrapT = name === 'waves' ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping
    t.needsUpdate = true
    gl.initTexture(t)
  }
  const shipMaps = new Set<THREE.Texture>()
  ship.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
    if (m?.map) shipMaps.add(m.map)
    if (m?.emissiveMap) shipMaps.add(m.emissiveMap)
  })
  for (const t of shipMaps) { await breathe(); if (!alive()) return null; gl.initTexture(t) }
  await breathe()
  if (!alive()) return null
  const sun = new THREE.Vector3(0.8, 0.42, 0.36).normalize()
  const root = new THREE.Group()
  const dpr = gl.getPixelRatio()

  /* небо и звёзды */
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(900, 32, 24),
    new THREE.ShaderMaterial({ vertexShader: atmoVert, fragmentShader: skyFrag, side: THREE.BackSide, depthWrite: false, uniforms: { uTop: { value: TOP }, uHaze: { value: HAZE } } }),
  )
  /* порядок рисования: судно, вода, Земля, небо. Закрытое ближними предметами видеокарта пропускает */
  sky.renderOrder = 3
  root.add(sky)
  const N = 1500, sp = new Float32Array(N * 3), ss = new Float32Array(N), sg = new Float32Array(N)
  const rand = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v) }
  for (let i = 0; i < N; i++) {
    const az = (rand(i, 1) - 0.5) * 2.4, el = rand(i, 2) * 1.2 + 0.03
    sp.set([Math.sin(az) * Math.cos(el) * 800, Math.sin(el) * 800, -Math.cos(az) * Math.cos(el) * 800], i * 3)
    const m = rand(i, 3) ** 7
    ss[i] = 1.1 + m * 2.2
    sg[i] = 0.1 + rand(i, 4) * 0.28 + m * 0.6
  }
  const sgeo = new THREE.BufferGeometry()
  sgeo.setAttribute('position', new THREE.BufferAttribute(sp, 3))
  sgeo.setAttribute('aSize', new THREE.BufferAttribute(ss, 1))
  sgeo.setAttribute('aGlow', new THREE.BufferAttribute(sg, 1))
  const stars = new THREE.Points(sgeo, new THREE.ShaderMaterial({ vertexShader: starsVert, fragmentShader: starsFrag, transparent: true, depthWrite: false, uniforms: { uDpr: { value: dpr }, uAlpha: { value: 0.85 } } }))
  stars.renderOrder = -9
  root.add(stars)

  /* Земля */
  const earth = new THREE.Group()
  const earthMat = new THREE.ShaderMaterial({
    vertexShader: earthVert, fragmentShader: earthFrag,
    uniforms: { tDay: { value: tex.day }, tNight: { value: tex.night }, tClouds: { value: tex.clouds }, tSurface: { value: tex.surface }, uSun: { value: sun.clone() }, uNet: { value: 0 }, uTime: { value: 0 }, uDetail: { value: quality === 'high' ? 1 : 0 } },
  })
  const globe = new THREE.Mesh(new THREE.SphereGeometry(1, quality === 'high' ? 160 : 96, quality === 'high' ? 100 : 64), earthMat)
  globe.renderOrder = 2
  earth.add(globe)
  const OUT = 1.16
  const atmoMat = new THREE.ShaderMaterial({
    vertexShader: atmoVert, fragmentShader: atmoFrag, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uCenter: { value: new THREE.Vector3() }, uSun: { value: earthMat.uniforms.uSun!.value }, uR: { value: 1 }, uOuter: { value: OUT }, uNet: { value: 0 } },
  })
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(OUT * 1.02, 48, 32), atmoMat)
  atmo.renderOrder = 1
  earth.add(atmo)

  /* маршруты */
  const colors: Record<string, THREE.Color> = { ocean: new THREE.Color('#4f86ff'), air: new THREE.Color('#a9c4ff'), rail: new THREE.Color('#7ff0e0'), road: new THREE.Color('#ffffff') }
  const tubes: THREE.BufferGeometry[] = [], tones: THREE.Color[] = [], traits: THREE.Vector4[] = []
  for (const [i, lane] of lanes.entries()) {
    const curve = laneCurve(lane)
    const len = curve.getLength()
    const geo = new THREE.TubeGeometry(curve, Math.round(60 + len * 70), lane.mode === 'air' ? 0.0011 : 0.0015, 5, false)
    geo.deleteAttribute('normal')
    geo.setAttribute('aLane', new THREE.BufferAttribute(new Float32Array(geo.attributes.position!.count).fill(i), 1))
    tubes.push(geo)
    tones.push(colors[lane.mode]!)
    // скорость, сдвиг, число огней на линии, яркость
    traits.push(new THREE.Vector4(lane.mode === 'air' ? 0.16 : 0.075, (i * 0.37) % 1, Math.max(1, Math.round(len * 1.1)), 1))
    if (i % 4 === 3) await breathe()
  }
  const laneMat = new THREE.ShaderMaterial({
    vertexShader: laneVert(lanes.length), fragmentShader: laneFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uNet: { value: 0 }, uColors: { value: tones }, uLanes: { value: traits } },
  })
  const routes = new THREE.Mesh(mergeGeometries(tubes), laneMat)
  routes.renderOrder = 2
  earth.add(routes)
  if (!alive()) return null

  /* огни узлов */
  const all = [...hubs.map((h) => [h.lon, h.lat, 1]), ...minorHubs.map(([a, b]) => [a, b, 0])] as [number, number, number][]
  const hp = new Float32Array(all.length * 3), hm = new Float32Array(all.length), hs = new Float32Array(all.length)
  all.forEach(([lon, lat, major], i) => { toVec(lon, lat, 1.005).toArray(hp, i * 3); hm[i] = major; hs[i] = rand(i, 9) })
  const hgeo = new THREE.BufferGeometry()
  hgeo.setAttribute('position', new THREE.BufferAttribute(hp, 3))
  hgeo.setAttribute('aMajor', new THREE.BufferAttribute(hm, 1))
  hgeo.setAttribute('aSeed', new THREE.BufferAttribute(hs, 1))
  const hubMat = new THREE.ShaderMaterial({ vertexShader: hubVert, fragmentShader: hubFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 }, uDpr: { value: dpr }, uScale: { value: 1 } } })
  const hubPts = new THREE.Points(hgeo, hubMat)
  hubPts.renderOrder = 3
  earth.add(hubPts)
  root.add(earth)

  /* дымка у горизонта: стоит между Землёй и морем и связывает их в один кадр */
  const hazeMat = new THREE.ShaderMaterial({ vertexShader: hazeVert, fragmentShader: hazeFrag, transparent: true, depthWrite: false, uniforms: { uHaze: { value: HAZE }, uAlpha: { value: 1 } } })
  const haze = new THREE.Mesh(new THREE.PlaneGeometry(1600, 62).translate(0, 30.2, 0), hazeMat)
  haze.position.z = -262
  haze.renderOrder = 4
  root.add(haze)

  /* море и судно */
  const sea = new THREE.Group()
  const ocean = new Ocean(quality === 'high' ? 1024 : 512, tex.waves, HAZE, sun)
  ocean.position.z = -250
  ocean.renderOrder = 1
  sea.add(ocean)
  ship.scale.setScalar(SHIP_SCALE)
  sea.add(ship)
  root.add(sea)

  /* свет: солнце справа, холодная подсветка от Земли */
  const key = new THREE.DirectionalLight('#ffe7cb', 3.4)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.camera.left = key.shadow.camera.bottom = -8
  key.shadow.camera.right = key.shadow.camera.top = 8
  key.shadow.camera.near = 1
  key.shadow.camera.far = 60
  key.shadow.bias = -0.0006
  key.shadow.normalBias = 0.012
  root.add(key, key.target)
  const back = new THREE.DirectionalLight('#5d8dff', 0.9)
  root.add(back, back.target)
  root.add(new THREE.HemisphereLight('#7fa3e6', '#0a1730', 0.42))

  await breathe()

  /* шейдеры собираются в фоне, сцена появляется уже готовой */
  root.updateMatrixWorld(true)
  await ocean.warm(gl, root, camera, scene)
  if (!alive()) { ocean.dispose(); return null }
  return { root, sun, sky, stars, earth, earthMat, atmoMat, laneMat, hubMat, haze, hazeMat, sea, ocean, ship, key, back }
}
type World = NonNullable<Awaited<ReturnType<typeof buildWorld>>>

function Scene({ quality, images, fit, onReady, onFail }: { quality: Quality; images: Promise<Images>; fit: (ms: number) => number; onReady: () => void; onFail: () => void }) {
  const { gl, scene, size, camera: cam, setDpr } = useThree()
  const camera = cam as THREE.PerspectiveCamera
  const [world, setWorld] = useState<World | null>(null)

  useEffect(() => {
    let alive = true
    buildWorld(gl, scene, camera, quality, images, () => alive)
      .then((w) => {
        if (!alive || !w) return
        setWorld(w)
        /* доступ к сцене для съёмки первого кадра, в готовый сайт не попадает */
        if (import.meta.env.DEV) Object.assign(window, { nexora: { THREE, gl, scene, camera, world: w, stage, lanes, laneCurve, hubs, toVec } })
      })
      .catch((e: unknown) => { if (alive) { console.warn('3D-сцена не загрузилась, остаётся картинка', e); onFail() } })
    return () => { alive = false; scene.environment?.dispose(); scene.environment = null }
  }, [gl, scene, camera, quality, images, onFail])

  /* тень падает только с судна на само судно, а солнце едет вместе с ним: карту теней рисуем один раз */
  useEffect(() => {
    if (!world) return
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
    return () => { world.ocean.dispose() }
  }, [world, gl, size.width, size.height])

  const shadowYaw = useRef(NaN)
  const warm = useRef({ step: 0, from: 0, busy: false, times: [] as number[] })
  const smoothPtr = useRef({ x: 0, y: 0 })
  const time = useRef(0)
  /** Отдельные часы поворота Земли: идут, только когда сцену видно, поэтому планета трогается с места плавно */
  const turn = useRef(0)
  const labels = useMemo(() => new Labels(), [])
  const pace = useRef({ acc: 0, frame: 0, lift: -1, moving: true })
  const v = useMemo(() => {
    const V = () => new THREE.Vector3()
    return { a: V(), b: V(), out: V(), east: V(), north: V(), toCam: V(), right: V(), up: V(), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), q3: new THREE.Quaternion(), m: new THREE.Matrix4(), e: new THREE.Euler() }
  }, [])

  useFrame((_, dt) => {
    if (!world) return
    /*
     * Первые кадры самые тяжёлые, поэтому они рисуются за статичной картинкой: следующий начинаем, когда видеокарта закончила прошлый.
     * По последним двум шагам видно, сколько времени занимает один кадр, и под это подбирается режим. Потом сцена проявляется.
     */
    const w = warm.current
    if (w.step < WARM.length) {
      if (w.busy) return
      if (w.step && performance.now() - w.from > 4000) { w.step = WARM.length; onReady() }
    }
    /* на экранах 120 и 144 Гц спокойная сцена рисуется через кадр: на глаз разницы нет, а телефон не греется */
    const p = pace.current
    p.acc += dt
    const moving = p.moving || stage.dragging || stage.lift !== p.lift
    if (p.acc < (stage.load === 'half' ? 0.027 : stage.load === 'heavy' || !moving ? 0.0095 : 0)) return
    const d = Math.min(p.acc, 0.05)
    p.acc = 0
    p.frame++
    p.lift = stage.lift
    const shift = stage.lift > 0.4 ? labels.measure(gl.domElement, d) : 0
    /* пока сцену закрывает живой первый кадр, идём с ним секунда в секунду: при смене вода и огни продолжают движение с того же места */
    if (w.step < WARM.length && stage.began && !stage.frozen) time.current = Math.max(0, (performance.timeOrigin + performance.now() - stage.began) / 1000)
    else if (!stage.frozen) time.current += d
    if (w.step >= WARM.length && !stage.frozen) turn.current += d
    const t = time.current
    const lift = ease(THREE.MathUtils.clamp(stage.lift, 0, 1))
    /* на первом экране композиция та же, что у первого кадра, и так же обрезается по краям экрана; у глобуса она точно по экрану */
    const real = size.width / size.height
    const aspect = lerp(sceneShape(real), real, lift)
    const L = layout(aspect)
    const half = Math.tan((L.fov * Math.PI) / 360)
    const crop = Math.min(1, aspect / real)

    /* камера: наклон держит горизонт на нужной высоте, при прокрутке взгляд уходит вверх */
    const k = 1 - Math.exp(-d * 3.2)
    smoothPtr.current.x = lerp(smoothPtr.current.x, stage.pointer.x, k)
    smoothPtr.current.y = lerp(smoothPtr.current.y, stage.pointer.y, k)
    const px = smoothPtr.current.x * (1 - lift * 0.7), py = smoothPtr.current.y * (1 - lift * 0.7)
    /* на невысоких телефонах камера чуть опускается, чтобы судно осталось над заголовком */
    const low = aspect < 0.65 ? THREE.MathUtils.clamp((aspect - 0.435) / 0.09, 0, 1) * 0.16 : 0
    /* горизонт в долях половины экрана: при 1 он уходит за нижний край, и воды в кадре уже нет */
    const horizon = lerp(L.horizon - low, 3.1, lift)
    const pitch = Math.atan(horizon * half)
    const baseY = lerp(0.62, 4.5, lift)
    camera.fov = (Math.atan(half * crop) * 360) / Math.PI
    camera.near = 0.5
    camera.far = 1200
    camera.rotation.set(pitch, 0, 0, 'YXZ')
    camera.position.set(0, baseY, 0)
    camera.updateMatrixWorld()

    /* Земля стоит в долях экрана, поэтому композиция одинакова на любом мониторе */
    const ex = lerp(L.hero.x, L.net.x, lift), ey = lerp(L.hero.y, L.net.y, lift), er = lerp(L.hero.r, L.net.r, lift)
    v.a.set(ex * aspect * half, ey * half, -1).multiplyScalar(EARTH_D).applyMatrix4(camera.matrixWorld)
    world.earth.position.copy(v.a)
    const R = er * 2 * half * EARTH_D
    world.earth.scale.setScalar(R)

    camera.position.x += px * 0.75
    camera.position.y += -py * 0.16
    camera.rotation.y = -px * 0.004
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()

    /* поворот глобуса: нужная точка смотрит точно на зрителя */
    const idle = performance.now() - stage.touchedAt > 6000
    if (!stage.dragging && !stage.activeHub && idle) {
      if (stage.lift < 0.5) { stage.target.lon = HOME_VIEW.lon + Math.sin(turn.current * 0.03) * 22; stage.target.lat = HOME_VIEW.lat }
      else stage.target.lon += d * 1.1
    }
    const kv = 1 - Math.exp(-d * (stage.dragging ? 14 : 2.6))
    const dl = ((((stage.target.lon - stage.view.lon) % 360) + 540) % 360) - 180
    stage.view.lon += dl * kv
    stage.view.lat += (stage.target.lat - stage.view.lat) * kv
    toVec(stage.view.lon, stage.view.lat, 1, v.b)
    // базис «восток–север–наружу» в точке взгляда переводим в базис камеры
    const out = v.out.copy(v.b), east = v.east.set(0, 1, 0).cross(out).normalize(), north = v.north.copy(out).cross(east)
    const toCam = v.toCam.copy(camera.position).sub(world.earth.position).normalize()
    const right = v.right.set(0, 1, 0).cross(toCam).normalize(), up = v.up.copy(toCam).cross(right)
    v.q.setFromRotationMatrix(v.m.makeBasis(east, north, out)).invert()
    v.q2.setFromRotationMatrix(v.m.makeBasis(right, up, toCam))
    // лёгкий наклон оси: глобус выглядит живее, чем строго вертикальный
    const tilt = v.e.set(0, 0, lerp(-0.2, -0.06, lift))
    world.earth.quaternion.copy(v.q2).multiply(v.q3.setFromEuler(tilt)).multiply(v.q)

    /* солнце задано относительно камеры, чтобы терминатор всегда стоял красиво */
    const sunL = v.a.set(lerp(0.80, 0.62, lift), lerp(0.40, 0.5, lift), lerp(0.30, 0.62, lift)).normalize().applyQuaternion(v.q.setFromEuler(v.e.set(pitch, 0, 0)))
    ;(world.earthMat.uniforms.uSun!.value as THREE.Vector3).copy(sunL)

    world.earthMat.uniforms.uNet!.value = lift
    world.earthMat.uniforms.uTime!.value = t
    world.atmoMat.uniforms.uNet!.value = lift
    world.atmoMat.uniforms.uR!.value = R
    ;(world.atmoMat.uniforms.uCenter!.value as THREE.Vector3).copy(world.earth.position)
    const lu = world.laneMat.uniforms, blend = 1 - Math.exp(-d * 6)
    lu.uTime!.value = t + 3
    lu.uNet!.value = lift
    lanes.forEach((lane, i) => {
      const trait = (lu.uLanes!.value as THREE.Vector4[])[i]!
      trait.w = lerp(trait.w, !stage.activeHub ? 0.8 : lane.hubs.includes(stage.activeHub) ? 1.25 : 0.14, blend)
    })
    const dots = gl.getPixelRatio()
    ;(world.stars.material as THREE.ShaderMaterial).uniforms.uDpr!.value = dots
    world.hubMat.uniforms.uDpr!.value = dots
    world.hubMat.uniforms.uTime!.value = t
    world.hubMat.uniforms.uScale!.value = Math.min(1, size.height / 800) * lerp(0.75, 1, lift)
    ;(world.stars.material as THREE.ShaderMaterial).uniforms.uAlpha!.value = lerp(0.85, 0.35, lift)

    /* море */
    const seaOn = lift < 0.97
    world.sea.visible = seaOn
    world.haze.visible = seaOn
    world.ocean.visible = horizon / crop < 1.02
    if (seaOn) {
      world.hazeMat.uniforms.uAlpha!.value = 1
      const dist = (13 * Math.cos(L.yaw)) / (L.ship * 2 * half * aspect)
      const sx = L.shipX * aspect * half * dist
      const s = world.ship
      s.position.set(sx, 0.012 * Math.sin(t * 0.5), -dist)
      s.rotation.set(Math.sin(t * 0.42) * 0.004, Math.PI + L.yaw, Math.sin(t * 0.33 + 1) * 0.0028, 'YXZ')
      const u = world.ocean.material.uniforms
      u.uTime!.value = t + 40
      ;(u.uShipPos!.value as THREE.Vector2).set(s.position.x, s.position.z)
      ;(u.uShipDir!.value as THREE.Vector2).set(-Math.cos(L.yaw), Math.sin(L.yaw))
      world.key.position.copy(s.position).addScaledVector(world.sun, 26)
      world.key.target.position.copy(s.position)
      world.key.updateMatrixWorld()
      world.key.target.updateMatrixWorld()
      world.key.shadow.updateMatrices(world.key)
      if (shadowYaw.current !== L.yaw) { shadowYaw.current = L.yaw; gl.shadowMap.needsUpdate = true }
      world.back.position.copy(s.position).add(v.b.set(-4, 9, -14))
      world.back.target.position.copy(s.position)
      /* когда камера стоит, отражение обновляется через кадр: рябь идёт каждый кадр, поэтому это незаметно */
      if (world.ocean.visible && (moving || w.step < WARM.length || p.frame % 2)) world.ocean.reflect(gl, scene, camera, horizon / crop)
    }

    /* подписи узлов в HTML следуют за точками на глобусе */
    if (stage.lift > 0.4) {
      world.earth.updateMatrixWorld()
      hubs.forEach((h, i) => {
        const s = labels.spots[i]!
        toVec(h.lon, h.lat, 1.005, v.a).applyMatrix4(world.earth.matrixWorld)
        s.face = v.b.copy(v.a).sub(world.earth.position).normalize().dot(toCam)
        v.a.project(camera)
        s.x = ((v.a.x + 1) / 2) * size.width
        s.y = ((1 - v.a.y) / 2) * size.height
      })
      labels.place(size.width, shift, stage.lift > 0.75, stage.activeHub)
    }
    p.moving = Math.abs(dl) > 0.3 || Math.abs(stage.target.lat - stage.view.lat) > 0.2 || Math.abs(smoothPtr.current.x - stage.pointer.x) + Math.abs(smoothPtr.current.y - stage.pointer.y) > 0.004

    const start = performance.now()
    gl.render(scene, camera)
    if (w.step < WARM.length) {
      w.from ||= performance.now()
      w.busy = true
      const wet = world.sea.visible && world.ocean.visible
      for (let i = 1; i < WARM[w.step]!; i++) { if (wet && i % 2) world.ocean.reflect(gl, scene, camera, horizon / crop); gl.render(scene, camera) }
      void finished(gl, start).then((ms) => {
        w.busy = false
        w.times.push(ms)
        /* два последних шага это замер мощности: первый кадр на эти доли секунды уступает видеокарту */
        if (++w.step < WARM.length) { if (w.step === WARM.length - 2) stage.hush(true); return }
        stage.hush(false)
        const [one, many] = w.times.slice(-2) as [number, number]
        const next = fit(Math.max(0, many - one) / (WARM.at(-1)! - 1))
        if (!next) return
        if (next !== gl.getPixelRatio()) setDpr(next)
        onReady()
      })
    }
  }, 1)

  return world ? <primitive object={world.root} /> : null
}

/** Ниже этого разрешение не опускаем: на телефоне и ноутбуке картинка остаётся чёткой, запас есть только у больших мониторов */
const lowest = (w: number, h: number) => THREE.MathUtils.clamp(Math.sqrt(9e5 / (w * h)), 0.6, 1.25)

/**
 * Следит за частотой кадров уже во время показа: если видеокарта не успевает, немного снижает разрешение, а когда становится легче, возвращает.
 * Если и этого мало, сцена переходит на ровные 30 кадров: это выглядит спокойнее, чем скачущие 40.
 */
function Governor({ max, dpr }: { max: MutableRefObject<number>; dpr: MutableRefObject<number> }) {
  const size = useThree((s) => s.size)
  const setDpr = useThree((s) => s.setDpr)
  const st = useRef({ sum: 0, n: 0, hold: 0, step: 4, rest: 3 })
  useFrame((_, dt) => {
    const s = st.current
    /* первые секунды не в счёт: сцена ещё собирается и сменяет первый кадр */
    if (dt > 0.25 || !stage.shown || (s.rest -= dt) > 0) return
    s.sum += dt
    if (++s.n < 50) return
    const avg = s.sum / s.n
    s.sum = s.n = 0
    s.hold--
    let next = dpr.current
    if (avg > 0.024) {
      const low = lowest(size.width, size.height)
      if (next <= low) stage.load = 'half'
      next = Math.max(Math.min(next, low), next - 0.25)
      s.hold = s.step
      s.step = Math.min(64, s.step * 2)
    } else if (avg < 0.0178 && s.hold <= 0) next = Math.min(max.current, next + 0.125)
    if (next !== dpr.current) setDpr((dpr.current = next))
  })
  return null
}

interface Props { quality: Quality; active: boolean; images: Promise<Images>; onReady: () => void; onFail: () => void; onLost: () => void }

export default function Stage({ quality, active, images, onReady, onFail, onLost }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const root = useRef<ReconcilerRoot<HTMLCanvasElement> | null>(null)
  const [size, setSize] = useState({ width: 0, height: 0, top: 0, left: 0 })
  const real = () => Math.min(window.devicePixelRatio || 1, quality === 'high' ? 1.75 : 1.5)
  const screen = useRef(real())
  const max = useRef(screen.current)
  const dpr = useRef(screen.current)

  useLayoutEffect(() => {
    const box = canvas.current!.parentElement!
    const read = () => {
      /* окно перетащили на другой монитор или изменили масштаб страницы */
      const now = real()
      if (now !== screen.current) screen.current = max.current = dpr.current = now
      setSize((s) => (s.width === box.clientWidth && s.height === box.clientHeight ? s : { width: box.clientWidth, height: box.clientHeight, top: 0, left: 0 }))
    }
    read()
    const ro = new ResizeObserver(read)
    ro.observe(box)
    return () => ro.disconnect()
  }, [])

  /**
   * Подбирает режим по времени одного кадра. Быстрые устройства получают всё без изменений, остальные столько точек,
   * сколько успевают нарисовать. Если и это слишком тяжело, остаётся статичный кадр той же сцены.
   */
  const fit = useCallback((ms: number) => {
    const box = canvas.current
    if (!box) return 0
    const was = dpr.current, low = Math.min(was, lowest(box.clientWidth, box.clientHeight))
    const next = ms > ROOM ? THREE.MathUtils.clamp(Math.floor(was * Math.sqrt(ROOM / ms) * 16) / 16, low, was) : was
    const cost = ms * (next / was) ** 2
    if (cost > 55) { onFail(); return 0 }
    stage.load = cost > 15 ? 'half' : cost > 6 ? 'heavy' : 'light'
    max.current = dpr.current = next
    return next
  }, [onFail])

  /* корень React Three Fiber создаём сами, а не через <Canvas>: так в сборку не попадают лишние части three.js */
  useEffect(() => {
    if (!size.width || !size.height || !canvas.current) return
    try {
      root.current ??= createRoot(canvas.current)
      root.current.configure({
        size, dpr: dpr.current, shadows: 'percentage', frameloop: active ? 'always' : 'never',
        gl: { antialias: true, alpha: false, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 },
        camera: { fov: 28, near: 0.5, far: 1200, position: [0, 0.6, 0] },
      }).catch(onFail)
      root.current.render(
        <Safe onFail={onFail}>
          <Governor max={max} dpr={dpr} />
          <Scene quality={quality} images={images} fit={fit} onReady={onReady} onFail={onFail} />
        </Safe>,
      )
    } catch { onFail() }
  }, [size, active, quality, images, fit, onReady, onFail])
  useEffect(() => {
    const box = canvas.current!
    box.addEventListener('webglcontextlost', onLost)
    return () => { box.removeEventListener('webglcontextlost', onLost); root.current?.unmount(); root.current = null }
  }, [onLost])

  return <canvas ref={canvas} aria-hidden="true" />
}
