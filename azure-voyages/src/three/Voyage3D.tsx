import { Suspense, useMemo, useRef, type MutableRefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { asset } from '@/lib/asset'
import { isGraphicsChosen, setGraphics, type Graphics } from '@/lib/graphics'
import { Atmosphere, createSceneState, placeSun, type SceneState } from './Atmosphere'
import { Ocean } from './Ocean'
import { ShipModel } from './ShipModel'

/** Camera stops along the scroll. Scene units are 10 m; the bow points to +X. */
export interface CameraStop {
  at: number
  eye: [number, number, number]
  look: [number, number, number]
  fov: number
  dusk: number
}

export const STOPS: CameraStop[] = [
  { at: 0.0, eye: [31, 3.2, 21], look: [1.5, 2.0, 0], fov: 30, dusk: 0.1 },
  { at: 0.17, eye: [24, 1.5, 10.5], look: [6, 2.3, 0], fov: 32, dusk: 0.14 },
  { at: 0.36, eye: [4.5, 2.3, 9.2], look: [-0.5, 2.5, 0], fov: 34, dusk: 0.2 },
  { at: 0.56, eye: [-2.6, 9.6, 6.6], look: [0.2, 4.3, 0], fov: 38, dusk: 0.3 },
  { at: 0.74, eye: [15.5, 7.6, 7.4], look: [5.4, 4.1, 0], fov: 33, dusk: 0.52 },
  { at: 1.0, eye: [-34, 5.4, 17], look: [-3, 2.4, 0], fov: 32, dusk: 0.93 },
]

function sampleStops(p: number, aspect: number, eye: THREE.Vector3, look: THREE.Vector3) {
  let i = 0
  while (i < STOPS.length - 2 && p > STOPS[i + 1]!.at) i++
  const a = STOPS[i]!
  const b = STOPS[i + 1]!
  const raw = THREE.MathUtils.clamp((p - a.at) / (b.at - a.at), 0, 1)
  // Hold briefly at every stop so the caption can be read.
  const t = THREE.MathUtils.smootherstep(raw, 0.04, 0.96)
  const prev = STOPS[Math.max(0, i - 1)]!
  const next = STOPS[Math.min(STOPS.length - 1, i + 2)]!
  const cr = (p0: number, p1: number, p2: number, p3: number) => {
    const m1 = (p2 - p0) * 0.18
    const m2 = (p3 - p1) * 0.18
    const t2 = t * t
    const t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * p1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2 + (t3 - t2) * m2
  }
  eye.set(
    cr(prev.eye[0], a.eye[0], b.eye[0], next.eye[0]),
    Math.max(0.7, cr(prev.eye[1], a.eye[1], b.eye[1], next.eye[1])),
    cr(prev.eye[2], a.eye[2], b.eye[2], next.eye[2]),
  )
  look.set(
    THREE.MathUtils.lerp(a.look[0], b.look[0], t),
    THREE.MathUtils.lerp(a.look[1], b.look[1], t),
    THREE.MathUtils.lerp(a.look[2], b.look[2], t),
  )
  // Portrait screens need more distance to keep the subject in frame.
  const pull = aspect < 1 ? 1 + (1 - aspect) * 0.95 : 1
  eye.sub(look).multiplyScalar(pull).add(look)
  return {
    fov: THREE.MathUtils.lerp(a.fov, b.fov, t) * (aspect < 1 ? 1.22 : 1),
    dusk: THREE.MathUtils.lerp(a.dusk, b.dusk, t),
  }
}

function Director({ state, progress }: { state: SceneState; progress: MutableRefObject<number> }) {
  const { camera, size } = useThree()
  const v = useMemo(
    () => ({ eye: new THREE.Vector3(), look: new THREE.Vector3(), right: new THREE.Vector3(), p: -1, px: 0, py: 0 }),
    [],
  )
  useFrame(({ pointer }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    state.time += delta
    state.travel += delta * 1.15
    v.p = v.p < 0 ? progress.current : THREE.MathUtils.damp(v.p, progress.current, 4.2, delta)
    const { fov, dusk } = sampleStops(v.p, size.width / size.height, v.eye, v.look)
    state.dusk = dusk
    placeSun(state, THREE.MathUtils.lerp(62, 205, THREE.MathUtils.smoothstep(v.p, 0.25, 1)))
    v.px = THREE.MathUtils.damp(v.px, pointer.x, 2, delta)
    v.py = THREE.MathUtils.damp(v.py, pointer.y, 2, delta)
    const cam = camera as THREE.PerspectiveCamera
    const dist = v.eye.distanceTo(v.look)
    cam.position.copy(v.eye)
    cam.lookAt(v.look)
    v.right.set(1, 0, 0).applyQuaternion(cam.quaternion)
    cam.position.addScaledVector(v.right, v.px * dist * 0.022)
    cam.position.y = Math.max(0.6, cam.position.y + v.py * dist * 0.012 + Math.sin(state.time * 0.5) * 0.04)
    cam.lookAt(v.look)
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov
      cam.updateProjectionMatrix()
    }
  }, -1)
  return null
}

function Ready({ onReady }: { onReady?: () => void }) {
  const frames = useRef(0)
  useFrame(() => {
    frames.current += 1
    if (frames.current === 3) onReady?.()
  })
  return null
}

interface Voyage3DProps {
  progress: MutableRefObject<number>
  active: boolean
  graphics: Exclude<Graphics, 'still'>
  onReady?: () => void
}

export default function Voyage3D({ progress, active, graphics, onReady }: Voyage3DProps) {
  const state = useMemo(() => createSceneState(0.1), [])
  const full = graphics === 'full'
  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      dpr={full ? [1, 1.75] : [1, 1.4]}
      shadows={full ? 'percentage' : false}
      gl={{ antialias: true, powerPreference: 'high-performance', stencil: false }}
      camera={{ position: STOPS[0]!.eye, fov: STOPS[0]!.fov, near: 0.3, far: 1200 }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 0.92
      }}
    >
      <PerformanceMonitor flipflops={2} onDecline={() => full && !isGraphicsChosen() && setGraphics('light', false)}>
        <Director state={state} progress={progress} />
        <Suspense fallback={null}>
          <Atmosphere state={state} clouds shadows={full} />
          <Ocean state={state} mirror={full} shipLength={29.2} />
          <ShipModel url={asset(full ? 'models/aurelia.glb' : 'models/aurelia-lite.glb')} state={state} shadows={full} />
          <Ready onReady={onReady} />
        </Suspense>
      </PerformanceMonitor>
    </Canvas>
  )
}
