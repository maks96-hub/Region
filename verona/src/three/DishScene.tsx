import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { pins } from '../data/filetto'

const MODEL = '/models/filetto.glb'
useGLTF.preload(MODEL, false, true)

export type DishControl = {
  /** Прокрутка секции 0..1 */
  progress: number
  /** Поворот тарелки рукой, радианы */
  spin: number
  velocity: number
  dragging: boolean
  active: string | null
}

const STAGES = 8 // пустая тарелка, шесть шагов, готовое блюдо
const clamp = THREE.MathUtils.clamp
const lerp = THREE.MathUtils.lerp
const smooth = (x: number) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t) }
const outCubic = (x: number) => 1 - Math.pow(1 - clamp(x, 0, 1), 3)
const rad = THREE.MathUtils.degToRad

// камера на каждом этапе: азимут, высота, расстояние, точка взгляда
const SHOTS: { az: number; el: number; d: number; t: [number, number, number] }[] = [
  { az: -24, el: 40, d: 7.0, t: [0, 0, 0] },
  { az: -34, el: 44, d: 5.6, t: [-0.22, 0.04, 0.05] },
  { az: 16, el: 23, d: 5.3, t: [0.08, 0.26, 0.05] },
  { az: -40, el: 30, d: 5.0, t: [-0.3, 0.14, 0] },
  { az: 38, el: 28, d: 4.9, t: [0.3, 0.16, -0.05] },
  { az: 4, el: 29, d: 4.9, t: [0.12, 0.12, 0.3] },
  { az: -20, el: 37, d: 4.5, t: [-0.04, 0.34, 0] },
  { az: 0, el: 31, d: 5.95, t: [0, 0.08, 0] },
]

// какой узел модели когда появляется: этап, задержка внутри этапа, наклон в начале
const PARTS: Record<string, { step: string; stage: number; delay: number; tilt: [number, number, number] }> = {
  meatA: { step: 'meat', stage: 2, delay: 0, tilt: [0.35, 0.5, -0.2] },
  meatB: { step: 'meat', stage: 2, delay: 0.16, tilt: [-0.3, -0.6, 0.35] },
  carrot1: { step: 'roots', stage: 3, delay: 0, tilt: [0.4, 0.5, 0.2] },
  carrot2: { step: 'roots', stage: 3, delay: 0.09, tilt: [-0.3, -0.4, 0.3] },
  carrot3: { step: 'roots', stage: 3, delay: 0.18, tilt: [0.2, 0.7, -0.3] },
  shallot1: { step: 'roots', stage: 3, delay: 0.26, tilt: [0.8, 0.2, 0.5] },
  shallot2: { step: 'roots', stage: 3, delay: 0.32, tilt: [-0.6, 0.4, -0.5] },
  morel1: { step: 'morels', stage: 4, delay: 0, tilt: [0.7, 0.5, 0.4] },
  morel2: { step: 'morels', stage: 4, delay: 0.13, tilt: [-0.6, 0.8, 0.3] },
  morel3: { step: 'morels', stage: 4, delay: 0.24, tilt: [0.5, -0.7, -0.5] },
  herbs: { step: 'herbs', stage: 6, delay: 0, tilt: [0.25, 1.1, 0.2] },
  salt: { step: 'herbs', stage: 6, delay: 0.2, tilt: [0, 0.3, 0] },
}

type Reveal = { value: number }

/** Пюре растягивается вдоль мазка, соус растекается от точки, куда его льют. */
function revealMaterial(m: THREE.MeshStandardMaterial, u: Reveal, mode: 'swipe' | 'pool') {
  m.onBeforeCompile = (s) => {
    s.uniforms.uReveal = u
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vRv; varying vec3 vRp;').replace('#include <project_vertex>', '#include <project_vertex>\nvRv = uv;\nvRp = (modelMatrix*vec4(transformed,1.)).xyz;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vRv; varying vec3 vRp; uniform float uReveal;')
      .replace(
        '#include <clipping_planes_fragment>',
        mode === 'swipe'
          ? '#include <clipping_planes_fragment>\n{ float e = uReveal*1.12 - .06 + .035*sin(vRv.y*23.) + .02*sin(vRv.y*61.); if(vRv.x > e) discard; }'
          : '#include <clipping_planes_fragment>\n{ vec2 q = vRv-.5; float a = atan(q.y,q.x); float e = uReveal*.86*(1.+.1*sin(a*3.+1.)+.06*sin(a*7.)); if(length(q) > e) discard; }',
      )
  }
  m.customProgramCacheKey = () => mode
}

function Dish({ control, still, onHover }: { control: MutableRefObject<DishControl>; still: boolean; onHover: (id: string | null) => void }) {
  const { scene } = useGLTF(MODEL, false, true)
  const root = useRef<THREE.Group>(null)
  const pour = useRef<THREE.Mesh>(null)
  const smoothP = useRef(still ? 1 : 0)
  const reveals = useMemo(() => ({ puree: { value: 0 }, jus: { value: 0 } }), [])
  const lift = useRef<Record<string, number>>({})

  const parts = useMemo(() => {
    const src = scene.clone(true)
    src.updateMatrixWorld(true)
    const out: { name: string; pivot: THREE.Group; home: THREE.Vector3 }[] = []
    const list = (src.children[0]?.children.length ?? 0) > 3 ? src.children[0].children : src.children
    for (const child of [...list]) {
      child.traverse((o) => {
        const m = o as THREE.Mesh
        if (!m.isMesh) return
        m.castShadow = child.name !== 'jus' && child.name !== 'puree'
        m.receiveShadow = true
        const mat = (m.material as THREE.MeshStandardMaterial).clone()
        if (child.name === 'puree') revealMaterial(mat, reveals.puree, 'swipe')
        if (child.name === 'jus') { revealMaterial(mat, reveals.jus, 'pool'); mat.roughness = 0.1; mat.envMapIntensity = 1.5 }
        if (child.name === 'plate') { mat.envMapIntensity = 0.8 }
        m.material = mat
      })
      const c = new THREE.Box3().setFromObject(child).getCenter(new THREE.Vector3())
      const pivot = new THREE.Group()
      pivot.name = child.name
      pivot.position.copy(c)
      child.applyMatrix4(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z))
      pivot.add(child)
      out.push({ name: child.name, pivot, home: c })
    }
    return out
  }, [scene, reveals])

  const { camera, size } = useThree()
  const look = useMemo(() => new THREE.Vector3(), [])

  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    const wide = size.width >= 1024
    // тарелка уступает место тексту: вправо на широком экране, вверх на узком
    cam.setViewOffset(size.width, size.height, wide ? -size.width * 0.19 : 0, wide ? 0 : size.height * 0.15, size.width, size.height)
    cam.updateProjectionMatrix()
    return () => cam.clearViewOffset()
  }, [camera, size])

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.12)
    const c = control.current
    smoothP.current = still ? 1 : THREE.MathUtils.damp(smoothP.current, c.progress, 8.5, dt)
    const s = smoothP.current * (STAGES - 0.001)
    const local = (stage: number, delay: number, len: number) => clamp((s - stage + 0.12 - delay) / len, 0, 1)

    reveals.puree.value = smooth(local(1, 0, 0.75))
    reveals.jus.value = outCubic(local(5, 0.12, 0.75))

    for (const p of parts) {
      const cfg = PARTS[p.name]
      if (p.name === 'puree') p.pivot.visible = reveals.puree.value > 0.001
      if (p.name === 'jus') p.pivot.visible = reveals.jus.value > 0.001
      const step = cfg?.step ?? p.name
      const want = c.active === step && s > 6.9 && p.name !== 'plate' && p.name !== 'jus' && p.name !== 'puree' ? 0.075 : 0
      lift.current[p.name] = THREE.MathUtils.damp(lift.current[p.name] ?? 0, want, 9, dt)
      if (!cfg) continue
      const t = local(cfg.stage, cfg.delay, 0.52)
      const e = outCubic(t)
      p.pivot.visible = t > 0
      p.pivot.position.set(p.home.x, p.home.y + (1 - e) * 2.4 + lift.current[p.name], p.home.z)
      p.pivot.rotation.set(cfg.tilt[0] * (1 - e), cfg.tilt[1] * (1 - e), cfg.tilt[2] * (1 - e))
    }

    // струя соуса
    if (pour.current) {
      const t = local(5, 0.02, 0.8)
      const on = t > 0 && t < 0.86
      pour.current.visible = on
      if (on) {
        const thin = Math.min(1, t * 8) * Math.min(1, (0.86 - t) * 9)
        pour.current.scale.set(thin * (1 + 0.12 * Math.sin(state.clock.elapsedTime * 9)), 1, thin)
      }
    }

    // камера
    const i = Math.min(STAGES - 2, Math.floor(Math.max(0, s - 0.3)))
    const f = smooth(clamp(s - 0.3 - i, 0, 1) * 1.15)
    const A = SHOTS[i]
    const B = SHOTS[i + 1]
    const aspect = size.width / size.height
    const fit = aspect < 1.25 ? clamp(1.02 / aspect, 1, 2.1) * 0.92 : 1
    const closeness = 1 - Math.abs(lerp(A.d, B.d, f) - 6.4) / 6.4
    const az = rad(lerp(A.az, B.az, f) + (still ? 0 : Math.sin(state.clock.elapsedTime * 0.22) * 2.2) + state.pointer.x * 3)
    const el = rad(lerp(A.el, B.el, f) - state.pointer.y * 2)
    const d = lerp(A.d, B.d, f) * lerp(1 + (fit - 1) * 0.72, fit, smooth((closeness - 0.6) / 0.4))
    look.set(lerp(A.t[0], B.t[0], f), lerp(A.t[1], B.t[1], f), lerp(A.t[2], B.t[2], f))
    camera.position.set(look.x + Math.sin(az) * Math.cos(el) * d, look.y + Math.sin(el) * d, look.z + Math.cos(az) * Math.cos(el) * d)
    camera.lookAt(look)

    // вращение: медленное само по себе в финале, рукой в любой момент финала
    const end = smooth((s - 6.6) / 0.5)
    if (!c.dragging) {
      c.velocity = THREE.MathUtils.damp(c.velocity, still || c.active ? 0 : 0.11, 2.2, dt)
      c.spin += c.velocity * dt * end
      if (end < 0.02) c.spin = THREE.MathUtils.damp(((c.spin + Math.PI) % (Math.PI * 2)) - Math.PI, 0, 4, dt)
    }
    if (root.current) root.current.rotation.y = c.spin * end
  })

  const over = (name: string) => (e: { stopPropagation: () => void }) => {
    if (smoothP.current * STAGES < 6.9 || control.current.dragging) return
    e.stopPropagation()
    onHover(PARTS[name]?.step ?? (name === 'plate' ? null : name))
  }

  return (
    <group ref={root}>
      {parts.map((p) => (
        <primitive key={p.name} object={p.pivot} onPointerOver={over(p.name)} onPointerOut={() => onHover(null)} />
      ))}
      <mesh ref={pour} position={[-0.1, 1.33, 0.84]} visible={false}>
        <cylinderGeometry args={[0.02, 0.012, 2.5, 12, 1]} />
        <meshStandardMaterial color="#2a0705" roughness={0.12} envMapIntensity={1.6} />
      </mesh>
    </group>
  )
}

/** Проекция точек блюда в DOM: подписи остаются обычным HTML и доступны с клавиатуры. */
function PinTracker({ control, pinRefs }: { control: MutableRefObject<DishControl>; pinRefs: RefObject<(HTMLElement | null)[]> }) {
  const v = useMemo(() => new THREE.Vector3(), [])
  const { camera, size } = useThree()
  useFrame(() => {
    const spin = control.current.spin
    pins.forEach((p, i) => {
      const el = pinRefs.current?.[i]
      if (!el) return
      const [x, y, z] = p.at
      v.set(x * Math.cos(spin) + z * Math.sin(spin), y, -x * Math.sin(spin) + z * Math.cos(spin)).project(camera)
      const px = (v.x * 0.5 + 0.5) * size.width
      const py = (-v.y * 0.5 + 0.5) * size.height
      el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`
      el.dataset.side = px > size.width * 0.68 ? 'left' : 'right'
    })
  })
  return null
}

function Table() {
  const alpha = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const g = c.getContext('2d')!
    const r = g.createRadialGradient(128, 128, 20, 128, 128, 127)
    r.addColorStop(0, '#fff')
    r.addColorStop(0.3, '#8a8a8a')
    r.addColorStop(0.62, '#2c2c2c')
    r.addColorStop(1, '#000')
    g.fillStyle = r
    g.fillRect(0, 0, 256, 256)
    return new THREE.CanvasTexture(c)
  }, [])
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={-0.012} receiveShadow>
      <circleGeometry args={[5.2, 64]} />
      <meshStandardMaterial color="#0c0806" roughness={0.6} alphaMap={alpha} transparent envMapIntensity={0.2} />
    </mesh>
  )
}

const STEAM_FS = `varying vec2 vUv; uniform float uT; uniform float uA;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n(p); p=p*2.03+11.; a*=.5; } return s; }
void main(){ vec2 u=vUv; float sw=(fbm(vec2(u.y*2.4-uT*.22,uT*.07))-.5)*.5*u.y; float x=u.x-.5+sw;
 float s=smoothstep(.44,.85,fbm(vec2(x*5.,u.y*2.6-uT*.3))); s*=smoothstep(.34,.0,abs(x))*smoothstep(.0,.16,u.y)*smoothstep(1.,.3,u.y);
 gl_FragColor=vec4(vec3(.95,.88,.8),s*uA); }`

function Steam({ control }: { control: MutableRefObject<DishControl> }) {
  const m = useRef<THREE.ShaderMaterial>(null)
  const g = useRef<THREE.Mesh>(null)
  const uniforms = useMemo(() => ({ uT: { value: 0 }, uA: { value: 0 } }), [])
  useFrame(({ camera, clock }, dt) => {
    uniforms.uT.value = clock.elapsedTime
    const p = control.current.progress * STAGES
    uniforms.uA.value = THREE.MathUtils.damp(uniforms.uA.value, p > 2.4 ? 0.3 : 0, 2, dt)
    if (g.current) g.current.rotation.y = Math.atan2(camera.position.x, camera.position.z)
  })
  return (
    <mesh ref={g} position={[0.08, 1.12, 0]}>
      <planeGeometry args={[1.3, 1.5]} />
      <shaderMaterial ref={m} uniforms={uniforms} transparent depthWrite={false} blending={THREE.AdditiveBlending} vertexShader="varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }" fragmentShader={STEAM_FS} />
    </mesh>
  )
}

/** Шейдеры собираются заранее, пока секция ещё не на экране: при прокрутке нет рывка. */
function Ready({ onReady }: { onReady: () => void }) {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    let off = false
    const done = () => { if (!off) onReady() }
    gl.compileAsync(scene, camera).then(done, done)
    return () => { off = true }
  }, [gl, scene, camera, onReady])
  return null
}

/** Если видеокарта не успевает, картинка по шагам становится чуть мягче, а движение остаётся плавным. */
const CAPS = [1.75, 1.25, 1, 0.7]
function Pace({ onSlow }: { onSlow: () => void }) {
  const a = useRef({ n: 0, t: 0 })
  useFrame((_, dt) => {
    const q = a.current
    if (!q.n && dt > 0.3) return // первый кадр после паузы
    q.n++
    q.t += dt
    if (q.t < 1.2) return
    if (q.t / q.n > 1 / 38) onSlow()
    a.current = { n: 0, t: 0 }
  })
  return null
}

type Props = {
  control: MutableRefObject<DishControl>
  running: boolean
  still: boolean
  pinRefs: RefObject<(HTMLElement | null)[]>
  onHover: (id: string | null) => void
  onReady: () => void
}

export default function DishScene({ control, running, still, pinRefs, onHover, onReady }: Props) {
  const [level, setLevel] = useState(0)
  const slow = useCallback(() => setLevel((n) => Math.min(n + 1, CAPS.length - 1)), [])
  return (
    <Canvas
      shadows="percentage"
      dpr={Math.min(window.devicePixelRatio, CAPS[level])}
      frameloop={running ? 'always' : 'never'}
      camera={{ fov: 30, near: 0.5, far: 40, position: [0, 4, 6] }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.3 }}
      className="touch-pan-y"
      aria-hidden="true"
    >
      <spotLight position={[-3.4, 4.6, -2.6]} angle={0.52} penumbra={0.9} intensity={120} color="#ffdcb4" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-radius={2.2} />
      <spotLight position={[2.8, 3.2, 3.6]} angle={0.5} penumbra={1} intensity={34} color="#ffe9d2" />
      <pointLight position={[3.2, 1.2, -2.4]} intensity={5} color="#ff9d5c" />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#0b0705']} />
        <Lightformer form="rect" intensity={3.2} color="#ffe3c4" position={[-3, 4, -3]} scale={[4, 2.4, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.4} color="#fff2e2" position={[3, 3.4, 4]} scale={[3, 2, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={2.6} color="#ffb27a" position={[5, 1.2, -1]} scale={[0.6, 3, 1]} target={[0, 0, 0]} />
        <Lightformer form="circle" intensity={1.1} color="#cfd8e6" position={[-5, 2, 3]} scale={1.6} target={[0, 0, 0]} />
      </Environment>
      <Dish control={control} still={still} onHover={onHover} />
      <Table />
      <Steam control={control} />
      <PinTracker control={control} pinRefs={pinRefs} />
      <Pace onSlow={slow} />
      <Ready onReady={onReady} />
    </Canvas>
  )
}
