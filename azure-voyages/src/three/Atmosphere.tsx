import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { asset } from '@/lib/asset'
import { domeFragment, domeVertex, skyChunk } from './shaders'

/** Values that the scene director writes each frame and every part of the scene reads. */
export interface SceneState {
  dusk: number
  sun: THREE.Vector3
  travel: number
  time: number
}

export function createSceneState(dusk = 0): SceneState {
  return { dusk, sun: new THREE.Vector3(), travel: 0, time: 0 }
}

/** Sun position: late afternoon off the starboard bow, sinking towards the horizon. */
export function placeSun(state: SceneState, azimuth: number) {
  const el = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(17, 1.6, state.dusk))
  const az = THREE.MathUtils.degToRad(azimuth)
  state.sun.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)).normalize()
}

const envFragment = /* glsl */ `
precision highp float;
varying vec3 vDir;
${skyChunk}
void main() {
  vec3 d = normalize(vDir);
  vec3 c = skyColor(vec3(d.x, abs(d.y), d.z));
  vec3 sea = mix(vec3(0.030, 0.105, 0.155), vec3(0.020, 0.030, 0.060), uDusk);
  c = mix(sea + c * 0.16, c, smoothstep(-0.03, 0.02, d.y));
  gl_FragColor = vec4(c, 1.0);
}
`

export function Atmosphere({ state, clouds, shadows }: { state: SceneState; clouds: boolean; shadows: boolean }) {
  const { gl, scene } = useThree()
  const noise = useTexture(asset('textures/noise.webp'), (t) => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
  })
  const sunLight = useRef<THREE.DirectionalLight>(null)
  const hemi = useRef<THREE.HemisphereLight>(null)

  const uniforms = useMemo(
    () => ({
      uSun: { value: state.sun },
      uDusk: { value: state.dusk },
      uNoise: { value: noise },
      uTime: { value: 0 },
      uClouds: { value: clouds ? 1 : 0 },
    }),
    [clouds, noise, state],
  )

  // Image-based light is baked from the same sky and refreshed only when dusk has moved.
  const env = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const envScene = new THREE.Scene()
    const material = new THREE.ShaderMaterial({
      vertexShader: domeVertex,
      fragmentShader: envFragment,
      side: THREE.BackSide,
      depthWrite: false,
      toneMapped: false,
      uniforms: { uSun: { value: state.sun }, uDusk: { value: 0 } },
    })
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), material)
    mesh.frustumCulled = false
    envScene.add(mesh)
    return { pmrem, envScene, material, mesh, target: null as THREE.WebGLRenderTarget | null, dusk: -1 }
  }, [gl, state])

  useEffect(
    () => () => {
      scene.environment = null
      env.target?.dispose()
      env.pmrem.dispose()
      env.material.dispose()
      env.mesh.geometry.dispose()
    },
    [env, scene],
  )

  useEffect(() => {
    sunLight.current?.layers.enable(1)
    hemi.current?.layers.enable(1)
  }, [])

  const warm = useMemo(() => ({ day: new THREE.Color('#ffd3a0'), dusk: new THREE.Color('#ff9a5c') }), [])

  useFrame(() => {
    uniforms.uDusk.value = state.dusk
    uniforms.uTime.value = state.time
    if (Math.abs(env.dusk - state.dusk) > 0.045) {
      env.dusk = state.dusk
      env.material.uniforms.uDusk!.value = state.dusk
      const next = env.pmrem.fromScene(env.envScene, 0, 0.1, 100)
      env.target?.dispose()
      env.target = next
      scene.environment = next.texture
      scene.environmentIntensity = 1
    }
    if (sunLight.current) {
      sunLight.current.position.copy(state.sun).multiplyScalar(40)
      sunLight.current.color.lerpColors(warm.day, warm.dusk, state.dusk)
      sunLight.current.intensity = THREE.MathUtils.lerp(5.0, 0.6, Math.pow(state.dusk, 0.8))
    }
  })

  return (
    <>
      <mesh frustumCulled={false} renderOrder={-10}>
        <sphereGeometry args={[60, 48, 32]} />
        <shaderMaterial
          vertexShader={domeVertex}
          fragmentShader={domeFragment}
          uniforms={uniforms}
          side={THREE.BackSide}
          depthWrite={false}
          depthTest={false}
        />
      </mesh>
      <directionalLight
        ref={sunLight}
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-17}
        shadow-camera-right={17}
        shadow-camera-top={9}
        shadow-camera-bottom={-7}
        shadow-camera-near={5}
        shadow-camera-far={80}
      />
      <hemisphereLight ref={hemi} args={['#bcd3e6', '#18384a', 0.12]} />
    </>
  )
}
