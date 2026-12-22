import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import type { Fabric } from '../data/fabrics'
import { Cloth } from './cloth'
import { weave } from './weave'

const CLOTH_W = 3.5
const CLOTH_H = 2.3
const CLIPS = 5
const BAFFLES = 6
const STEP = 1 / 60

export type FabricHandle = { gust: () => void }

function Sheet({ fabric, calm, handle, onTouch }: { fabric: Fabric; calm: boolean; handle: RefObject<FabricHandle | null>; onTouch: () => void }) {
  const small = useThree((s) => s.size.width < 700)
  const cols = small ? 45 : 65
  const rows = small ? 37 : 49
  const cloth = useMemo(() => new Cloth(cols, rows, CLOTH_W, CLOTH_H, CLIPS), [cols, rows])
  const hand = useRef<{ x: number; y: number; z: number; r: number } | null>(null)
  const start = useRef({ x: 0, y: 0 })
  const held = useRef<{ i: number; x: number; y: number; z: number }[]>([])
  const puff = useRef(0)

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const uv = new Float32Array(cols * rows * 2)
    const idx: number[] = []
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        uv.set([(c / (cols - 1)) * (CLOTH_W / CLOTH_H), 1 - r / (rows - 1)], (r * cols + c) * 2)
        if (r < rows - 1 && c < cols - 1) {
          const a = r * cols + c
          idx.push(a, a + cols, a + 1, a + 1, a + cols, a + cols + 1)
        }
      }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cloth.pos), 3).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(cols * rows * 3), 3).setUsage(THREE.DynamicDrawUsage))
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    g.setIndex(idx)
    return g
  }, [cloth, cols, rows])
  useEffect(() => () => geo.dispose(), [geo])

  const mat = useMemo(() => {
    const m = new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, color: fabric.color, envMapIntensity: 0.9 })
    m.normalMap = weave(fabric.id).clone()
    return m
    // материал создаётся один раз, дальше его свойства плавно меняются ниже
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => () => mat.dispose(), [mat])

  const goal = useMemo(() => ({ color: new THREE.Color(fabric.color), sheen: new THREE.Color(fabric.look.sheenColor) }), [fabric])

  useEffect(() => {
    const old = mat.normalMap
    const t = weave(fabric.id).clone()
    t.repeat.setScalar(fabric.look.repeat)
    t.needsUpdate = true
    mat.normalMap = t
    old?.dispose()
    mat.needsUpdate = true
    if (!calm) cloth.gust = 1.1
  }, [fabric, mat, cloth, calm])

  useEffect(() => {
    handle.current = {
      gust: () => {
        cloth.gust = calm ? 1.2 : 3
          },
    }
  }, [handle, cloth, calm])

  const acc = useRef(0)
  useFrame(({ clock }, raw) => {
    const dt = Math.min(raw, 0.05)
    acc.current += dt
    const ph = calm ? { ...fabric.physics, wind: cloth.gust > 0.05 ? fabric.physics.wind : 0 } : fabric.physics
    let n = 0
    while (acc.current >= STEP && n < 3) {
      cloth.step(STEP, clock.elapsedTime, ph, held.current.length ? null : hand.current)
      acc.current -= STEP
      n++
    }
    if (n === 3) acc.current = 0
    const nor = geo.attributes.normal.array as Float32Array
    const out = geo.attributes.position.array as Float32Array
    normals(cloth.pos, nor, cols, rows)
    out.set(cloth.pos)
    // у пуховика секции по-настоящему надуты: точки между строчками выходят наружу
    puff.current += (fabric.look.puff - puff.current) * (1 - Math.exp(-6 * dt))
    if (puff.current > 0.001) {
      for (let r = 0; r < rows; r++) {
        const v = (1 - r / (rows - 1)) * BAFFLES
        const h = puff.current * Math.sqrt(Math.max(0, Math.sin((v - Math.floor(v)) * Math.PI)))
        for (let i = r * cols * 3; i < (r + 1) * cols * 3; i++) out[i] += nor[i] * h
      }
      normals(out, nor, cols, rows)
    }
    geo.attributes.position.needsUpdate = true
    geo.attributes.normal.needsUpdate = true
    const l = fabric.look
    const k = 1 - Math.exp(-6 * dt)
    mat.color.lerp(goal.color, k)
    mat.sheenColor.lerp(goal.sheen, k)
    mat.roughness += (l.roughness - mat.roughness) * k
    mat.metalness += (l.metalness - mat.metalness) * k
    mat.sheen += (l.sheen - mat.sheen) * k
    mat.sheenRoughness += (l.sheenRoughness - mat.sheenRoughness) * k
    mat.clearcoat += (l.clearcoat - mat.clearcoat) * k
    mat.clearcoatRoughness = 0.42
    mat.normalScale.lerp(new THREE.Vector2(l.normal, l.normal), k)
  })

  const down = (e: ThreeEvent<PointerEvent>) => {
    if (!cloth.pick(e.point.x, e.point.y, 0.2)) return
    ;(e.target as Element).setPointerCapture?.(e.pointerId)
    start.current = { x: e.point.x, y: e.point.y }
    held.current = cloth.grab.map((g) => ({ ...g }))
    onTouch()
  }
  const move = (e: ThreeEvent<PointerEvent>) => {
    if (held.current.length) {
      const dx = e.point.x - start.current.x
      const dy = e.point.y - start.current.y
      cloth.grab = held.current.map((g) => ({ i: g.i, x: g.x + dx, y: g.y + dy, z: g.z + 0.42 }))
    } else if (e.pointerType === 'mouse') {
      hand.current = { x: e.point.x, y: e.point.y, z: 0.3, r: 0.44 }
    }
  }
  const up = () => {
    held.current = []
    cloth.grab = []
    hand.current = null
  }

  return (
    <>
      <mesh geometry={geo} material={mat} castShadow receiveShadow frustumCulled={false} />
      <mesh visible={false} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => !held.current.length && up()}>
        <planeGeometry args={[14, 9]} />
      </mesh>
    </>
  )
}

function normals(p: Float32Array, out: Float32Array, cols: number, rows: number) {
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const l = (r * cols + Math.max(0, c - 1)) * 3
      const R = (r * cols + Math.min(cols - 1, c + 1)) * 3
      const u = (Math.max(0, r - 1) * cols + c) * 3
      const d = (Math.min(rows - 1, r + 1) * cols + c) * 3
      const ax = p[R] - p[l]
      const ay = p[R + 1] - p[l + 1]
      const az = p[R + 2] - p[l + 2]
      const bx = p[u] - p[d]
      const by = p[u + 1] - p[d + 1]
      const bz = p[u + 2] - p[d + 2]
      let x = ay * bz - az * by
      let y = az * bx - ax * bz
      let z = ax * by - ay * bx
      const m = Math.hypot(x, y, z) || 1
      const i = (r * cols + c) * 3
      out[i] = x / m
      out[i + 1] = y / m
      out[i + 2] = z / m
    }
}

function Rail() {
  const steel = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d9dde1', metalness: 0.85, roughness: 0.32 }), [])
  const clip = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1a1d21', roughness: 0.55 }), [])
  return (
    <group position={[0, CLOTH_H / 2, 0]}>
      <mesh position={[0, 0.13, 0]} rotation={[0, 0, Math.PI / 2]} material={steel} castShadow>
        <cylinderGeometry args={[0.026, 0.026, 12, 24]} />
      </mesh>
      {Array.from({ length: CLIPS }, (_, k) => (
        <group key={k} position={[(k / (CLIPS - 1) - 0.5) * CLOTH_W * 0.86, 0, 0]}>
          <mesh position={[0, 0.115, 0]} rotation={[0, Math.PI / 2, 0]} material={steel} castShadow>
            <torusGeometry args={[0.05, 0.009, 10, 28]} />
          </mesh>
          <mesh position={[0, 0.012, 0]} material={clip} castShadow>
            <boxGeometry args={[0.12, 0.09, 0.05]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function Framing() {
  const { camera, size } = useThree()
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    const aspect = size.width / size.height
    const half = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))
    // ткань видна целиком: на телефоне по ширине, на компьютере по высоте
    const wide = aspect > 1.1
    const dist = Math.max((CLOTH_H * 0.5) / ((wide ? 0.56 : 0.46) * half), (CLOTH_W * 0.45) / ((wide ? 0.6 : 0.94) * half * aspect))
    // сдвиг вверх: снизу стоят заголовок и переключатель
    const down = (wide ? 0.14 : 0.25) * 2 * half * dist * 0.72
    cam.position.set(0, 0.1 - down, dist)
    cam.lookAt(0, -down, 0)
    cam.updateProjectionMatrix()
  }, [camera, size])
  return null
}

export default function FabricScene({ fabric, active, calm, handle, onTouch }: { fabric: Fabric; active: boolean; calm: boolean; handle: RefObject<FabricHandle | null>; onTouch: () => void }) {
  return (
    <Canvas
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={[1, 2]}
      frameloop={active ? 'always' : 'never'}
      camera={{ fov: 30, position: [0, 0.1, 6], near: 0.5, far: 30 }}
      gl={{ alpha: true, antialias: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 0.92 }}
      style={{ touchAction: 'pan-y' }}
      aria-hidden
    >
      <Framing />
      <spotLight position={[-3.4, 3.6, 4.6]} angle={0.78} penumbra={1} intensity={88} castShadow shadow-radius={6} shadow-mapSize={[1024, 1024]} shadow-bias={-0.0006} shadow-normalBias={0.02} />
      <directionalLight position={[4, 1.2, -1.5]} intensity={1.1} />
      <Sheet fabric={fabric} calm={calm} handle={handle} onTouch={onTouch} />
      <Rail />
      <mesh position={[0, 0, -0.62]} receiveShadow>
        <planeGeometry args={[24, 14]} />
        <shadowMaterial transparent opacity={0.3} />
      </mesh>
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#0c0d0f']} />
        <Lightformer form="rect" intensity={3.2} position={[-4, 3, 4]} scale={[3, 5, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.6} position={[5, 1, 2]} scale={[1.2, 6, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.9} position={[0, 5, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[8, 3, 1]} />
        <Lightformer form="rect" intensity={1.1} position={[0, -4, 3]} rotation={[-Math.PI / 2, 0, 0]} scale={[8, 4, 1]} />
      </Environment>
    </Canvas>
  )
}
