import { Suspense, useEffect, useMemo, useRef, type MutableRefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { CameraControls, PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import type { Ship } from '@/data/types'
import { asset } from '@/lib/asset'
import { isGraphicsChosen, setGraphics, type Graphics } from '@/lib/graphics'
import { Atmosphere, createSceneState, placeSun, type SceneState } from '@/three/Atmosphere'
import { Ocean } from '@/three/Ocean'
import { ShipModel } from '@/three/ShipModel'

export interface ViewerHandle { zoom: (by: number) => void }

interface Props {
  ship: Ship
  /** Hotspot the camera looks at, or null for the whole ship. */
  spot: number | null
  evening: boolean
  active: boolean
  graphics: Exclude<Graphics, 'still'>
  /** HTML pins placed over the canvas, in hotspot order. */
  pins: MutableRefObject<(HTMLElement | null)[]>
  handle: MutableRefObject<ViewerHandle | null>
  onReady: () => void
}

/** Viewpoint for the whole ship: further away on narrow screens. */
const overview = (length: number): [number, number, number] => {
  const pull = Math.max(1, Math.min(2.1, 1.45 / (window.innerWidth / window.innerHeight)))
  return [length * 0.92 * pull, length * 0.215 * pull, length * 0.95 * pull]
}

function Weather({ state, evening }: { state: SceneState; evening: boolean }) {
  useFrame((_, raw) => {
    const d = Math.min(raw, 0.05)
    state.time += d
    state.travel += d * 0.9
    state.dusk = THREE.MathUtils.damp(state.dusk, evening ? 0.93 : 0.12, 1.6, d)
    placeSun(state, THREE.MathUtils.lerp(64, 112, state.dusk))
  }, -1)
  return null
}

function Pins({ ship, pins }: { ship: Ship; pins: Props['pins'] }) {
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ camera, size }) => {
    ship.hotspots.forEach((h, i) => {
      const el = pins.current[i]
      if (!el) return
      v.set(...h.at).project(camera)
      // A pin on the side of the hull is hidden when the camera is on the other side.
      const facing = Math.abs(h.at[2]) < 0.5 ? camera.position.y > h.at[1] * 0.75 : Math.sign(camera.position.z) === Math.sign(h.at[2])
      const seen = facing && v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1
      el.style.transform = `translate3d(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px, 0)`
      el.style.opacity = seen ? '1' : '0'
      el.style.pointerEvents = seen ? 'auto' : 'none'
    })
  })
  return null
}

function Ready({ onReady }: { onReady: () => void }) {
  const n = useRef(0)
  useFrame(() => { if (++n.current === 3) onReady() })
  return null
}

export default function ShipViewer3D({ ship, spot, evening, active, graphics, pins, handle, onReady }: Props) {
  const state = useMemo(() => createSceneState(0.12), [])
  const controls = useRef<CameraControls>(null)
  const full = graphics === 'full'
  const L = ship.modelLength
  const model = full || ship.id !== 'aurelia' ? ship.model : 'models/aurelia-lite.glb'

  useEffect(() => {
    handle.current = { zoom: (by) => void controls.current?.dolly(by * L * 0.25, true) }
    return () => { handle.current = null }
  }, [L, handle])

  useEffect(() => {
    const c = controls.current
    if (!c) return
    const h = spot === null ? null : ship.hotspots[spot]
    c.smoothTime = 0.75
    if (h) void c.setLookAt(...h.view, ...h.at, true)
    else void c.setLookAt(...overview(L), L * 0.03, 1.6, 0, true)
  }, [spot, ship, L])

  return (
    <Canvas frameloop={active ? 'always' : 'never'} dpr={full ? [1, 1.75] : [1, 1.4]} shadows={full ? 'percentage' : false} className="!touch-pan-y [&_canvas]:!touch-pan-y"
      gl={{ antialias: true, powerPreference: 'high-performance', stencil: false }} camera={{ position: overview(L), fov: 28, near: 0.3, far: 1200 }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 0.92 }}>
      <PerformanceMonitor flipflops={2} onDecline={() => full && !isGraphicsChosen() && setGraphics('light', false)}>
        <Weather state={state} evening={evening} />
        <CameraControls ref={controls} makeDefault minDistance={L * 0.28} maxDistance={L * 2.6} minPolarAngle={0.55} maxPolarAngle={1.53} mouseButtons={{ left: 1, middle: 0, right: 0, wheel: 0 }} touches={{ one: 64, two: 32768, three: 0 }} />
        <Suspense fallback={null}>
          <Atmosphere state={state} clouds shadows={full} />
          <Ocean state={state} mirror={full} shipLength={L} wake={0.7} />
          <ShipModel url={asset(model)} state={state} shadows={full} />
          <Pins ship={ship} pins={pins} />
          <Ready onReady={onReady} />
        </Suspense>
      </PerformanceMonitor>
    </Canvas>
  )
}
