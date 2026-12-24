import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { hubs, minorHubs } from '../data/hubs'
import { lanes } from '../data/lanes'
import { asset } from '../lib/asset'
import { laneCurve, toVec } from './geo'
import { Ocean } from './Ocean'
import { atmoFrag, atmoVert, earthFrag, earthVert, hazeFrag, hazeVert, hubFrag, hubVert, laneFrag, laneVert, skyFrag, starsFrag, starsVert } from './shaders'
import { createShip, SHIP_LENGTH } from './ship'
import { HOME_VIEW, stage } from './state'

const EARTH_D = 420
const SHIP_SCALE = 13 / SHIP_LENGTH
const HAZE = new THREE.Color('#10264a')
const TOP = new THREE.Color('#060b16')
const lerp = THREE.MathUtils.lerp
const ease = (t: number) => t * t * (3 - 2 * t)

export type Quality = 'high' | 'low'

/** Композиция кадра в долях экрана: где стоит Земля и на какой высоте горизонт */
function layout(aspect: number) {
  if (aspect > 1.15)
    return { fov: 28, horizon: 0.54, ship: 0.49, shipX: 0.37, yaw: 0.6, hero: { x: 0.34, y: 0.1, r: 0.475 }, net: { x: aspect > 1.5 ? 0.09 : 0.14, y: 0, r: aspect > 1.5 ? 0.4 : 0.36 } }
  if (aspect > 0.65)
    return { fov: 34, horizon: 0.05, ship: 0.74, shipX: 0.12, yaw: 0.56, hero: { x: 0.24, y: 0.4, r: 0.33 }, net: { x: 0, y: 0.2, r: 0.27 } }
  return { fov: 40, horizon: -0.17, ship: 0.96, shipX: 0.04, yaw: 0.6, hero: { x: 0.3, y: 0.52, r: 0.265 }, net: { x: 0, y: 0.27, r: 0.205 } }
}

function useTextures(quality: Quality, onReady: () => void) {
  const gl = useThree((s) => s.gl)
  const [tex, setTex] = useState<Record<'day' | 'night' | 'clouds' | 'surface' | 'waves', THREE.Texture> | null>(null)
  useEffect(() => {
    let alive = true
    const k = quality === 'high' ? '4k' : '2k'
    const loader = new THREE.TextureLoader()
    const load = (name: string, srgb = false, repeat = false) =>
      loader.loadAsync(asset(`textures/${name}.webp`)).then((t) => {
        t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
        t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())
        t.wrapS = THREE.RepeatWrapping
        t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping
        gl.initTexture(t)
        return t
      })
    Promise.all([load(`earth-day-${k}`, true), load(`earth-night-${k}`), load(`earth-clouds-${k}`), load('earth-surface-2k'), load('ocean-normals', false, true)])
      .then(([day, night, clouds, surface, waves]) => {
        if (!alive) return
        setTex({ day: day!, night: night!, clouds: clouds!, surface: surface!, waves: waves! })
        onReady()
      })
      .catch(() => {/* сеть подвела: на экране остаётся статичный кадр */})
    return () => { alive = false }
  }, [gl, quality, onReady])
  return tex
}

function Scene({ quality, onReady }: { quality: Quality; onReady: () => void }) {
  const { gl, scene, size, camera: cam, invalidate } = useThree()
  const camera = cam as THREE.PerspectiveCamera
  const tex = useTextures(quality, onReady)

  const world = useMemo(() => {
    if (!tex) return null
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
    const ship = createShip()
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

    return { root, sun, sky, stars, earth, earthMat, atmoMat, laneMeshes, hubMat, haze, hazeMat, sea, ocean, ship, key, back }
  }, [tex, gl, quality])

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

  /* судно стоит на месте, поэтому тени считаем один раз */
  useEffect(() => {
    if (!world) return
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
    return () => { world.ocean.dispose() }
  }, [world, gl, size.width, size.height])

  const shadowAt = useRef(NaN)
  const smoothPtr = useRef({ x: 0, y: 0 })
  const time = useRef(0)
  const v = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), m: new THREE.Matrix4(), e: new THREE.Euler() }), [])

  useFrame((_, dt) => {
    if (!world) return
    const d = Math.min(dt, 0.05)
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
    const pitch = Math.atan(lerp(L.horizon, 3.1, lift) * half)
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
    const out = v.b.clone(), east = new THREE.Vector3(0, 1, 0).cross(out).normalize(), north = out.clone().cross(east)
    const toCam = camera.position.clone().sub(world.earth.position).normalize()
    const right = new THREE.Vector3(0, 1, 0).cross(toCam).normalize(), up = toCam.clone().cross(right)
    v.q.setFromRotationMatrix(v.m.makeBasis(east, north, out)).invert()
    v.q2.setFromRotationMatrix(v.m.makeBasis(right, up, toCam))
    // лёгкий наклон оси: глобус выглядит живее, чем строго вертикальный
    const tilt = v.e.set(0, 0, lerp(-0.2, -0.06, lift))
    world.earth.quaternion.copy(v.q2).multiply(new THREE.Quaternion().setFromEuler(tilt)).multiply(v.q)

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
      world.ocean.reflect(gl, scene, camera)
    }

    /* подписи узлов в HTML следуют за точками на глобусе */
    if (stage.lift > 0.4)
      for (const h of hubs) {
        const el = document.getElementById(`hub-${h.id}`)
        if (!el) continue
        toVec(h.lon, h.lat, 1.005, v.a).applyMatrix4(world.earth.matrixWorld)
        v.b.copy(v.a).sub(world.earth.position).normalize()
        const face = v.b.dot(toCam)
        v.a.project(camera)
        el.style.transform = `translate3d(${((v.a.x + 1) / 2) * size.width}px, ${((1 - v.a.y) / 2) * size.height}px, 0)`
        const on = face > 0.2 && stage.lift > 0.75
        /* подпись у края экрана переворачивается внутрь */
        const x = ((v.a.x + 1) / 2) * size.width, side = x > size.width - 112 ? 'l' : x < 72 ? 'r' : ''
        if (el.dataset.side !== side) el.dataset.side = side
        el.style.opacity = String(on ? Math.min(1, (face - 0.2) * 6) : 0)
        el.style.visibility = on ? 'visible' : 'hidden'
      }
    if (stage.reducedMotion && (Math.abs(dl) > 0.01 || Math.abs(stage.target.lat - stage.view.lat) > 0.01)) invalidate()
  })

  useEffect(() => { invalidate() }, [world, invalidate])
  return world ? <primitive object={world.root} /> : null
}

/** Следит за частотой кадров и снижает разрешение, если видеокарта не успевает */
function Governor({ max }: { max: number }) {
  const setDpr = useThree((s) => s.setDpr)
  const st = useRef({ sum: 0, n: 0, dpr: max })
  useFrame((_, dt) => {
    if (dt > 0.25) return
    const s = st.current
    s.sum += dt
    if (++s.n < 50) return
    const avg = s.sum / s.n
    s.sum = s.n = 0
    const next = avg > 0.024 ? Math.max(0.75, s.dpr - 0.25) : avg < 0.0145 ? Math.min(max, s.dpr + 0.125) : s.dpr
    if (next !== s.dpr) setDpr((s.dpr = next))
  })
  return null
}

export default function Stage({ quality, active, onReady }: { quality: Quality; active: boolean; onReady: () => void }) {
  const max = Math.min(window.devicePixelRatio || 1, quality === 'high' ? 1.75 : 1.5)
  const reduced = stage.reducedMotion
  return (
    <Canvas
      dpr={max}
      shadows="percentage"
      frameloop={!active ? 'never' : reduced ? 'demand' : 'always'}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      camera={{ fov: 28, near: 0.5, far: 1200, position: [0, 0.6, 0] }}
      style={{ position: 'absolute', inset: 0 }}
      aria-hidden="true"
    >
      <Kick />
      {!reduced && <Governor max={max} />}
      <Scene quality={quality} onReady={onReady} />
    </Canvas>
  )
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
