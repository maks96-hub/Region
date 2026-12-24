import { createRoot, useFrame, useThree, type ReconcilerRoot } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from 'react'
import * as THREE from 'three'
import { Safe } from '../components/Safe'
import { hubs, minorHubs } from '../data/hubs'
import { lanes } from '../data/lanes'
import { laneCurve, toVec } from './geo'
import type { Images, Quality } from './images'
import { Labels } from './labels'
import { Ocean } from './Ocean'
import { atmoFrag, atmoVert, earthFrag, earthVert, hazeFrag, hazeVert, hubFrag, hubVert, laneFrag, laneVert, skyFrag, starsFrag, starsVert } from './shaders'
import { createShip, SHIP_FONT, SHIP_LENGTH } from './ship'
import { HOME_VIEW, stage } from './state'

const EARTH_D = 420
const SHIP_SCALE = 13 / SHIP_LENGTH
const HAZE = new THREE.Color('#10264a')
const TOP = new THREE.Color('#060b16')
const lerp = THREE.MathUtils.lerp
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

async function buildWorld(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, quality: Quality, images: Promise<Images>, alive: () => boolean) {
  await Promise.race([document.fonts?.load(SHIP_FONT), wait(1200)])
  await breathe()
  const ship = createShip()
  const img = await images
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
  sky.renderOrder = -10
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
  earth.add(new THREE.Mesh(new THREE.SphereGeometry(1, quality === 'high' ? 160 : 96, quality === 'high' ? 100 : 64), earthMat))
  const OUT = 1.16
  const atmoMat = new THREE.ShaderMaterial({
    vertexShader: atmoVert, fragmentShader: atmoFrag, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uCenter: { value: new THREE.Vector3() }, uSun: { value: earthMat.uniforms.uSun!.value }, uR: { value: 1 }, uOuter: { value: OUT }, uNet: { value: 0 } },
  })
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(OUT * 1.02, 96, 64), atmoMat)
  atmo.renderOrder = 1
  earth.add(atmo)

  /* маршруты */
  const colors: Record<string, THREE.Color> = { ocean: new THREE.Color('#4f86ff'), air: new THREE.Color('#a9c4ff'), rail: new THREE.Color('#7ff0e0'), road: new THREE.Color('#ffffff') }
  const laneMeshes = lanes.map((lane, i) => {
    const curve = laneCurve(lane)
    const len = curve.getLength()
    const geo = new THREE.TubeGeometry(curve, Math.round(60 + len * 70), lane.mode === 'air' ? 0.0011 : 0.0015, 5, false)
    const mat = new THREE.ShaderMaterial({
      vertexShader: laneVert, fragmentShader: laneFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uReveal: { value: 1 }, uSpeed: { value: lane.mode === 'air' ? 0.16 : 0.075 }, uOffset: { value: (i * 0.37) % 1 }, uFocus: { value: 1 }, uNet: { value: 0 }, uColor: { value: colors[lane.mode] }, uPulses: { value: Math.max(1, Math.round(len * 1.1)) } },
    })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.renderOrder = 2
    earth.add(mesh)
    return { lane, mat }
  })

  /* огни узлов */
  const all = [...hubs.map((h) => [h.lon, h.lat, 1]), ...minorHubs.map(([a, b]) => [a, b, 0])] as [number, number, number][]
  const hp = new Float32Array(all.length * 3), hm = new Float32Array(all.length), hs = new Float32Array(all.length)
  all.forEach(([lon, lat, major], i) => { toVec(lon, lat, 1.005).toArray(hp, i * 3); hm[i] = major; hs[i] = rand(i, 9) })
  const hgeo = new THREE.BufferGeometry()
  hgeo.setAttribute('position', new THREE.BufferAttribute(hp, 3))
  hgeo.setAttribute('aMajor', new THREE.BufferAttribute(hm, 1))
  hgeo.setAttribute('aSeed', new THREE.BufferAttribute(hs, 1))
  const hubMat = new THREE.ShaderMaterial({ vertexShader: hubVert, fragmentShader: hubFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: { value: 0 }, uIntro: { value: 0 }, uDpr: { value: dpr }, uScale: { value: 1 } } })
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

  /* шейдеры собираются в фоне, сцена появляется уже готовой */
  root.updateMatrixWorld(true)
  await ocean.warm(gl, root, camera, scene)
  if (!alive()) { ocean.dispose(); return null }
  return { root, sun, sky, stars, earth, earthMat, atmoMat, laneMeshes, hubMat, haze, hazeMat, sea, ocean, ship, key, back }
}
type World = NonNullable<Awaited<ReturnType<typeof buildWorld>>>

function Scene({ quality, images, onReady }: { quality: Quality; images: Promise<Images>; onReady: () => void }) {
  const { gl, scene, size, camera: cam, invalidate } = useThree()
  const camera = cam as THREE.PerspectiveCamera
  const [world, setWorld] = useState<World | null>(null)

  /* окружение для бликов на металле */
  useEffect(() => {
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
    scene.environment = env.texture
    t.dispose()
    pm.dispose()
    return () => { scene.environment = null; env.dispose() }
  }, [gl, scene])

  useEffect(() => {
    let alive = true
    buildWorld(gl, scene, camera, quality, images, () => alive)
      .then((w) => { if (alive && w) setWorld(w) })
      .catch((e: unknown) => { if (alive) console.warn('3D-сцена не загрузилась, остаётся статичный кадр', e) })
    return () => { alive = false }
  }, [gl, scene, camera, quality, images])

  /* судно стоит на месте, поэтому тени считаем один раз */
  useEffect(() => {
    if (!world) return
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
    return () => { world.ocean.dispose() }
  }, [world, gl, size.width, size.height])

  const shadowAt = useRef(NaN)
  const drawn = useRef(false)
  const smoothPtr = useRef({ x: 0, y: 0 })
  const time = useRef(0)
  const labels = useMemo(() => new Labels(), [])
  const pace = useRef({ acc: 0, frame: 0, lift: -1, moving: true })
  const v = useMemo(() => {
    const V = () => new THREE.Vector3()
    return { a: V(), b: V(), out: V(), east: V(), north: V(), toCam: V(), right: V(), up: V(), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), q3: new THREE.Quaternion(), m: new THREE.Matrix4(), e: new THREE.Euler() }
  }, [])

  useFrame((_, dt) => {
    if (!world) return
    /* на экранах 120 и 144 Гц спокойная сцена рисуется через кадр: на глаз разницы нет, а телефон не греется */
    const p = pace.current
    p.acc += dt
    const moving = p.moving || stage.dragging || stage.intro < 1 || stage.lift !== p.lift
    if (!stage.reducedMotion && !moving && p.acc < 0.0095) return
    const d = Math.min(p.acc, 0.05)
    p.acc = 0
    p.frame++
    p.lift = stage.lift
    const shift = stage.lift > 0.4 ? labels.measure(gl.domElement, d) : 0
    if (!stage.reducedMotion) time.current += d
    const t = time.current
    const L = layout(size.width / size.height)
    const lift = ease(THREE.MathUtils.clamp(stage.lift, 0, 1))
    const half = Math.tan((L.fov * Math.PI) / 360)
    const aspect = size.width / size.height

    /* камера: наклон держит горизонт на нужной высоте, при прокрутке взгляд уходит вверх */
    const k = stage.reducedMotion ? 1 : 1 - Math.exp(-d * 3.2)
    smoothPtr.current.x = lerp(smoothPtr.current.x, stage.pointer.x, k)
    smoothPtr.current.y = lerp(smoothPtr.current.y, stage.pointer.y, k)
    const px = smoothPtr.current.x * (1 - lift * 0.7), py = smoothPtr.current.y * (1 - lift * 0.7)
    /* на невысоких телефонах камера чуть опускается, чтобы судно осталось над заголовком */
    const low = aspect < 0.65 ? THREE.MathUtils.clamp((844 - size.height) / 80, 0, 1.6) * 0.1 * ease(stage.intro) : 0
    const pitch = Math.atan(lerp(L.horizon - low, 3.1, lift) * half)
    const introPush = (1 - ease(stage.intro)) * 5
    const baseY = lerp(0.62, 4.5, lift)
    camera.fov = L.fov
    camera.near = 0.5
    camera.far = 1200
    camera.rotation.set(pitch, 0, 0, 'YXZ')
    camera.position.set(0, baseY, introPush)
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
    if (!stage.dragging && !stage.activeHub && idle && !stage.reducedMotion) {
      if (stage.lift < 0.5) { stage.target.lon = HOME_VIEW.lon + Math.sin(t * 0.03) * 22; stage.target.lat = HOME_VIEW.lat }
      else stage.target.lon += d * 1.1
    }
    const kv = stage.reducedMotion ? 1 : 1 - Math.exp(-d * (stage.dragging ? 14 : 2.6))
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
    const intro = stage.intro
    for (const { lane, mat } of world.laneMeshes) {
      const u = mat.uniforms
      u.uTime!.value = t + 3
      u.uNet!.value = lift
      u.uReveal!.value = Math.min(1, intro * 1.6)
      const goal = !stage.activeHub || lane.hubs.includes(stage.activeHub) ? 1.25 : 0.14
      u.uFocus!.value = lerp(u.uFocus!.value, stage.activeHub ? goal : 0.8, stage.reducedMotion ? 1 : 1 - Math.exp(-d * 6))
    }
    world.hubMat.uniforms.uTime!.value = t
    world.hubMat.uniforms.uIntro!.value = intro
    world.hubMat.uniforms.uScale!.value = Math.min(1, size.height / 800) * lerp(0.75, 1, lift)
    ;(world.stars.material as THREE.ShaderMaterial).uniforms.uAlpha!.value = lerp(0.85, 0.35, lift)

    /* море */
    const seaOn = lift < 0.97
    world.sea.visible = seaOn
    world.haze.visible = seaOn
    world.ocean.enabled = seaOn && lift < 0.85
    if (seaOn) {
      world.hazeMat.uniforms.uAlpha!.value = 1
      const dist = (13 * Math.cos(L.yaw)) / (L.ship * 2 * half * aspect)
      const sx = L.shipX * aspect * half * dist
      const s = world.ship
      s.position.set(sx + (1 - ease(intro)) * 1.6, 0.012 * Math.sin(t * 0.5), -dist)
      s.rotation.set(Math.sin(t * 0.42) * 0.004, Math.PI + L.yaw, Math.sin(t * 0.33 + 1) * 0.0028, 'YXZ')
      const u = world.ocean.material.uniforms
      u.uTime!.value = t + 40
      ;(u.uShipPos!.value as THREE.Vector2).set(s.position.x, s.position.z)
      ;(u.uShipDir!.value as THREE.Vector2).set(-Math.cos(L.yaw), Math.sin(L.yaw))
      world.key.position.copy(s.position).addScaledVector(world.sun, 26)
      world.key.target.position.copy(s.position)
      /* тени пересчитываются, только пока судно занимает место в кадре: потом они не меняются */
      if (!(Math.abs(s.position.x - shadowAt.current) < 0.004)) { shadowAt.current = s.position.x; gl.shadowMap.needsUpdate = true }
      world.back.position.copy(s.position).add(v.b.set(-4, 9, -14))
      world.back.target.position.copy(s.position)
      /* когда камера стоит, отражение обновляется через кадр: рябь идёт каждый кадр, поэтому это незаметно */
      if (moving || p.frame % 2) world.ocean.reflect(gl, scene, camera)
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

    gl.render(scene, camera)
    if (!drawn.current) { drawn.current = true; requestAnimationFrame(onReady) }
    if (stage.reducedMotion && (Math.abs(dl) > 0.01 || Math.abs(stage.target.lat - stage.view.lat) > 0.01)) invalidate()
  }, 1)

  useEffect(() => { invalidate() }, [world, invalidate])
  return world ? <primitive object={world.root} /> : null
}

/**
 * Следит за частотой кадров: если видеокарта не успевает, немного снижает разрешение, а когда становится легче, возвращает.
 * Первые секунды не считаем: страница ещё загружается, и по ним нельзя судить об устройстве.
 */
function Governor({ max, dpr }: { max: number; dpr: MutableRefObject<number> }) {
  const setDpr = useThree((s) => s.setDpr)
  const st = useRef({ sum: 0, n: 0, hold: 0, step: 4 })
  useFrame((_, dt) => {
    if (dt > 0.25 || stage.intro < 1) return
    const s = st.current
    s.sum += dt
    if (++s.n < 50) return
    const avg = s.sum / s.n
    s.sum = s.n = 0
    s.hold--
    let next = dpr.current
    if (avg > 0.024) {
      next = Math.max(0.75, next - 0.25)
      s.hold = s.step
      s.step = Math.min(64, s.step * 2)
    } else if (avg < 0.0178 && s.hold <= 0) next = Math.min(max, next + 0.125)
    if (next !== dpr.current) setDpr((dpr.current = next))
  })
  return null
}

interface Props { quality: Quality; active: boolean; images: Promise<Images>; onReady: () => void; onFail: () => void }

export default function Stage({ quality, active, images, onReady, onFail }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const root = useRef<ReconcilerRoot<HTMLCanvasElement> | null>(null)
  const [size, setSize] = useState({ width: 0, height: 0, top: 0, left: 0 })
  const max = useMemo(() => Math.min(window.devicePixelRatio || 1, quality === 'high' ? 1.75 : 1.5), [quality])
  const dpr = useRef(max)

  useLayoutEffect(() => {
    const box = canvas.current!.parentElement!
    const read = () => setSize((s) => (s.width === box.clientWidth && s.height === box.clientHeight ? s : { width: box.clientWidth, height: box.clientHeight, top: 0, left: 0 }))
    read()
    const ro = new ResizeObserver(read)
    ro.observe(box)
    return () => ro.disconnect()
  }, [])

  /* корень React Three Fiber создаём сами, а не через <Canvas>: так в сборку не попадают лишние части three.js */
  useEffect(() => {
    if (!size.width || !size.height || !canvas.current) return
    const reduced = stage.reducedMotion
    try {
      root.current ??= createRoot(canvas.current)
      root.current.configure({
        size, dpr: dpr.current, shadows: 'percentage', frameloop: !active ? 'never' : reduced ? 'demand' : 'always',
        gl: { antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 },
        camera: { fov: 28, near: 0.5, far: 1200, position: [0, 0.6, 0] },
      }).catch(onFail)
      root.current.render(
        <Safe onFail={onFail}>
          <Kick />
          {!reduced && <Governor max={max} dpr={dpr} />}
          <Scene quality={quality} images={images} onReady={onReady} />
        </Safe>,
      )
    } catch { onFail() }
  }, [size, active, quality, images, max, onReady, onFail])
  useEffect(() => () => { root.current?.unmount(); root.current = null }, [])

  return <canvas ref={canvas} aria-hidden="true" />
}

/** Разрешает коду снаружи попросить кадр, когда анимации выключены */
function Kick() {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    const f = () => invalidate()
    window.addEventListener('stage:kick', f)
    return () => window.removeEventListener('stage:kick', f)
  }, [invalidate])
  return null
}
