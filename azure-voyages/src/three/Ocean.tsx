import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { asset } from '@/lib/asset'
import type { SceneState } from './Atmosphere'
import { waterFragment, waterVertex } from './shaders'

/** Disc with rings that get wider with distance, so vertices sit where waves are visible. */
function radialGrid(rings: number, segments: number, radius: number) {
  const pos: number[] = [0, 0, 0]
  const idx: number[] = []
  for (let r = 1; r <= rings; r++) {
    const d = radius * Math.pow(r / rings, 3.1)
    for (let s = 0; s < segments; s++) {
      const a = (s / segments) * Math.PI * 2
      pos.push(Math.cos(a) * d, 0, Math.sin(a) * d)
    }
  }
  for (let s = 0; s < segments; s++) idx.push(0, 1 + ((s + 1) % segments), 1 + s)
  for (let r = 0; r < rings - 1; r++) {
    for (let s = 0; s < segments; s++) {
      const a = 1 + r * segments + s
      const b = 1 + r * segments + ((s + 1) % segments)
      const c = a + segments
      const d = b + segments
      idx.push(a, b, c, b, d, c)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  return g
}

const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)

interface OceanProps {
  state: SceneState
  /** Render the ship a second time for a true reflection. */
  mirror: boolean
  /** Length of the ship in scene units. The wake texture is fitted to it. */
  shipLength: number
  wake?: number
}

export function Ocean({ state, mirror, shipLength, wake = 1 }: OceanProps) {
  const { gl, scene, camera, size } = useThree()
  const mesh = useRef<THREE.Mesh>(null)
  const [normals, noise, wakeMap] = useTexture(
    [asset('textures/water-n.webp'), asset('textures/noise.webp'), asset('textures/wake.webp')],
    ([n, f, w]) => {
      for (const t of [n!, f!]) {
        t.wrapS = t.wrapT = THREE.RepeatWrapping
        t.anisotropy = 8
      }
      w!.anisotropy = 8
      w!.wrapS = w!.wrapT = THREE.ClampToEdgeWrapping
    },
  )

  const geometry = useMemo(() => radialGrid(mirror ? 150 : 90, mirror ? 220 : 128, 900), [mirror])
  useEffect(() => () => geometry.dispose(), [geometry])

  const target = useMemo(
    () =>
      mirror
        ? new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, samples: 2, generateMipmaps: false })
        : null,
    [mirror],
  )
  useEffect(() => () => target?.dispose(), [target])
  useEffect(() => {
    if (!target) return
    const w = Math.min(960, Math.round(size.width * 0.6))
    target.setSize(w, Math.max(1, Math.round((w * size.height) / size.width)))
  }, [size, target])

  const uniforms = useMemo(() => {
    const k = shipLength / 29.2
    return {
      uSun: { value: state.sun },
      uDusk: { value: state.dusk },
      uTime: { value: 0 },
      uTravel: { value: 0 },
      uNormalMap: { value: normals },
      uNoise: { value: noise },
      uWake: { value: wakeMap },
      uMirror: { value: target?.texture ?? null },
      uHasMirror: { value: target ? 1 : 0 },
      uTexMatrix: { value: new THREE.Matrix4() },
      uWakeRect: { value: new THREE.Vector4(-78.6 * k, 19 * k, 11.5 * Math.max(0.72, k), wake) },
    }
  }, [normals, noise, wakeMap, target, shipLength, state, wake])

  const m = useMemo(
    () => ({
      cam: new THREE.PerspectiveCamera(),
      plane: new THREE.Plane(),
      normal: new THREE.Vector3(0, 1, 0),
      clip: new THREE.Vector4(),
      q: new THREE.Vector4(),
      look: new THREE.Vector3(),
      rot: new THREE.Matrix4(),
      pos: new THREE.Vector3(),
      clear: new THREE.Color(),
    }),
    [],
  )

  useFrame(() => {
    uniforms.uDusk.value = state.dusk
    uniforms.uTime.value = state.time
    uniforms.uTravel.value = state.travel
    if (mesh.current) mesh.current.position.set(camera.position.x * 0.0, 0, 0)
    if (!target || camera.position.y < 0.05) return

    // Mirror the camera in the plane y = 0 and render only layer 1 (the ship).
    const cam = m.cam
    camera.updateMatrixWorld()
    m.pos.setFromMatrixPosition(camera.matrixWorld)
    m.rot.extractRotation(camera.matrixWorld)
    m.look.set(0, 0, -1).applyMatrix4(m.rot).add(m.pos)
    cam.position.set(m.pos.x, -m.pos.y, m.pos.z)
    cam.up.set(0, 1, 0).applyMatrix4(m.rot)
    cam.up.set(cam.up.x, -cam.up.y, cam.up.z)
    cam.lookAt(m.look.x, -m.look.y, m.look.z)
    cam.layers.set(1)
    cam.updateMatrixWorld()
    cam.projectionMatrix.copy(camera.projectionMatrix)
    uniforms.uTexMatrix.value.copy(BIAS).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse)

    // Oblique near plane: nothing below the waterline is reflected.
    m.plane.setFromNormalAndCoplanarPoint(m.normal, m.look.set(0, 0.0, 0)).applyMatrix4(cam.matrixWorldInverse)
    m.clip.set(m.plane.normal.x, m.plane.normal.y, m.plane.normal.z, m.plane.constant)
    const p = cam.projectionMatrix
    m.q.x = (Math.sign(m.clip.x) + p.elements[8]) / p.elements[0]
    m.q.y = (Math.sign(m.clip.y) + p.elements[9]) / p.elements[5]
    m.q.z = -1
    m.q.w = (1 + p.elements[10]) / p.elements[14]
    m.clip.multiplyScalar(2 / m.clip.dot(m.q))
    p.elements[2] = m.clip.x
    p.elements[6] = m.clip.y
    p.elements[10] = m.clip.z + 1 - 0.003
    p.elements[14] = m.clip.w

    const shadowAuto = gl.shadowMap.autoUpdate
    gl.shadowMap.autoUpdate = false
    gl.getClearColor(m.clear)
    const alpha = gl.getClearAlpha()
    gl.setRenderTarget(target)
    gl.setClearColor(0x000000, 0)
    gl.clear()
    gl.render(scene, cam)
    gl.setRenderTarget(null)
    gl.setClearColor(m.clear, alpha)
    gl.shadowMap.autoUpdate = shadowAuto
  })

  return (
    <mesh ref={mesh} geometry={geometry} frustumCulled={false}>
      <shaderMaterial vertexShader={waterVertex} fragmentShader={waterFragment} uniforms={uniforms} />
    </mesh>
  )
}
