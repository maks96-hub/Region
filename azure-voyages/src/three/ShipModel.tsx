import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { asset } from '@/lib/asset'
import type { SceneState } from './Atmosphere'

/** Physical look of every material exported from the ship generator. */
const LOOK: Record<string, THREE.MeshPhysicalMaterialParameters> = {
  navy: { color: '#0a1b31', roughness: 0.24, metalness: 0.05, clearcoat: 0.6, clearcoatRoughness: 0.2 },
  teal: { color: '#0c3239', roughness: 0.26, metalness: 0.05, clearcoat: 0.6, clearcoatRoughness: 0.2 },
  white2: { color: '#eeeeea', roughness: 0.28, clearcoat: 0.4, clearcoatRoughness: 0.25 },
  white: { color: '#eceae4', roughness: 0.42 },
  hullwhite: { color: '#efede7', roughness: 0.36 },
  boot: { color: '#8d2f22', roughness: 0.5 },
  gold: { color: '#c39a57', roughness: 0.32, metalness: 0.75 },
  lettering: { color: '#d8b67a', roughness: 0.38, metalness: 0.45 },
  letternavy: { color: '#12263f', roughness: 0.4 },
  trim: { color: '#d8d6cf', roughness: 0.5 },
  teak: { color: '#b98a5c', roughness: 0.72 },
  deckgrey: { color: '#5f6b72', roughness: 0.8 },
  window: { color: '#0a141c', roughness: 0.06, metalness: 0.35, envMapIntensity: 1.35 },
  winlit: { color: '#0d1820', roughness: 0.08, metalness: 0.3, emissive: '#ffb867', emissiveIntensity: 0 },
  railglass: { color: '#a9c4c8', roughness: 0.05, transparent: true, opacity: 0.3, depthWrite: false },
  screen: { color: '#0d1a22', roughness: 0.2, emissive: '#3d86a0', emissiveIntensity: 0.12 },
  metal: { color: '#c3c8ca', roughness: 0.32, metalness: 0.85 },
  poolwater: { color: '#22a2ad', roughness: 0.05, emissive: '#17a0ac', emissiveIntensity: 0.12 },
  tile: { color: '#cfe0df', roughness: 0.4 },
  lounger: { color: '#ece4d4', roughness: 0.85 },
  canvas: { color: '#f3efe5', roughness: 0.9 },
  courtblue: { color: '#24607f', roughness: 0.8 },
  line: { color: '#f5f5f0', roughness: 0.7 },
  boatorange: { color: '#d8602a', roughness: 0.42 },
  black: { color: '#0b0d10', roughness: 0.6 },
}

/** After sunset some cabins switch their lights on. One hash per cabin, no extra geometry. */
function cabinLights(mat: THREE.Material, night: { value: number }) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uNight = night
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vShip;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvShip = (modelMatrix * vec4(position, 1.0)).xyz;')
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vShip;
uniform float uNight;
float cabin(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
{
  vec3 id = vec3(floor(vShip.x / 0.34), floor(vShip.y / 0.295), sign(vShip.z));
  float h = cabin(id);
  float on = step(0.56, h) * smoothstep(h * 0.55, h * 0.55 + 0.25, uNight);
  totalEmissiveRadiance += mix(vec3(1.0, 0.52, 0.20), vec3(1.0, 0.70, 0.42), fract(h * 17.0)) * on * (0.35 + 0.9 * fract(h * 7.0));
}`,
      )
  }
  mat.customProgramCacheKey = () => 'cabin-lights'
}

const NO_SHADOW = new Set(['railglass', 'line', 'lettering', 'letternavy', 'screen', 'poolwater', 'winlit', 'gold'])

interface ShipModelProps {
  url: string
  state: SceneState
  shadows?: boolean
  /** Gentle pitch and roll. */
  sway?: number
  children?: ReactNode
}

export function ShipModel({ url, state, shadows = false, sway = 1, children }: ShipModelProps) {
  const group = useRef<THREE.Group>(null)
  const { scene } = useGLTF(url)
  const teak = useTexture(asset('textures/teak.webp'), (t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
  })

  const night = useMemo(() => ({ value: 0 }), [])

  const { model, glow } = useMemo(() => {
    const model = scene.clone(true)
    const cache = new Map<string, THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial>()
    const glow: { m: THREE.MeshStandardMaterial; base: number; night: number }[] = []
    model.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      const source = mesh.material as THREE.MeshStandardMaterial
      const name = source.name
      let mat = cache.get(name)
      if (!mat) {
        const look = LOOK[name] ?? { color: source.color, roughness: 0.6 }
        const physical = 'clearcoat' in look
        mat = physical ? new THREE.MeshPhysicalMaterial(look) : new THREE.MeshStandardMaterial(look)
        mat.name = name
        if (name !== 'railglass') mat.side = THREE.DoubleSide
        if (name === 'window') cabinLights(mat, night)
        mat.vertexColors = Boolean(mesh.geometry.getAttribute('color'))
        if (name === 'teak') {
          mat.map = teak
          mat.color.setRGB(1.75, 1.72, 1.66) // sun-bleached teak
        }
        if (name === 'winlit') glow.push({ m: mat, base: 0, night: 2.6 })
        if (name === 'poolwater') glow.push({ m: mat, base: 0.1, night: 1.1 })
        if (name === 'screen') glow.push({ m: mat, base: 0.08, night: 0.9 })
        cache.set(name, mat)
      }
      mesh.material = mat
      mesh.layers.enable(1)
      const solid = !NO_SHADOW.has(name)
      mesh.castShadow = shadows && solid
      mesh.receiveShadow = shadows && name !== 'railglass'
      if (name === 'railglass') mesh.renderOrder = 5
    })
    return { model, glow }
  }, [night, scene, shadows, teak])

  useEffect(
    () => () => {
      model.traverse((o) => {
        const mesh = o as THREE.Mesh
        if (mesh.isMesh) (mesh.material as THREE.Material).dispose()
      })
    },
    [model],
  )

  useFrame(() => {
    night.value = THREE.MathUtils.smoothstep(state.dusk, 0.3, 0.92)
    for (const g of glow) g.m.emissiveIntensity = THREE.MathUtils.lerp(g.base, g.night, night.value)
    if (group.current) {
      const t = state.time
      group.current.rotation.z = Math.sin(t * 0.42) * 0.0024 * sway
      group.current.rotation.x = Math.sin(t * 0.33 + 1.2) * 0.0052 * sway
      group.current.position.y = Math.sin(t * 0.5) * 0.02 * sway
    }
  })

  return (
    <group ref={group}>
      <primitive object={model} />
      {children}
    </group>
  )
}
