import { useEffect, useMemo, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { RingInput } from './HeroScene'

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Одно облако частиц: ниже нуля это снег, около +6 дождь, в жару пыль в солнечном свете.
// Частицы летят и перед фото, и за ними.
export function Weather({ input }: { input: RefObject<RingInput> }) {
  const { size, viewport } = useThree()
  const count = size.width < 700 ? 420 : 1000

  const points = useMemo(() => {
    const geo = new THREE.BufferGeometry()
    const p = new Float32Array(count * 3)
    const s = new Float32Array(count * 2)
    for (let i = 0; i < count; i++) {
      p.set([(Math.random() - 0.5) * 9, Math.random() * 6, Math.random() * 7 - 4.6], i * 3)
      s.set([Math.random(), Math.random()], i * 2)
    }
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3))
    geo.setAttribute('aRnd', new THREE.BufferAttribute(s, 2))
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: { value: 0 }, uSnow: { value: 0 }, uRain: { value: 0 }, uSun: { value: 0 }, uPx: { value: 1 }, uWind: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute vec2 aRnd; uniform float uTime, uSnow, uRain, uSun, uPx, uWind;
        varying float vA; varying float vSoft;
        void main(){
          vec3 p = position; float r = aRnd.x, q = aRnd.y;
          float speed = uSnow * mix(0.22, 0.6, r) + uRain * mix(5.0, 7.5, r) - uSun * mix(0.03, 0.12, r);
          p.y = mod(p.y - uTime * speed, 6.0) - 3.0;
          float sway = (uSnow * 0.35 + uSun * 0.5) * sin(uTime * mix(0.3, 0.9, q) + q * 40.0);
          p.x = mod(p.x + sway + uWind + uSnow * uTime * 0.12 + 4.5, 9.0) - 4.5;
          p.z += uSun * 0.3 * cos(uTime * 0.4 + r * 30.0);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float depth = -mv.z;
          float s = uSnow * mix(0.018, 0.062, r * r) + uRain * 0.21 + uSun * mix(0.012, 0.05, r * r * r);
          // чем ближе к камере, тем сильнее не в фокусе
          vSoft = smoothstep(3.4, 1.2, depth);
          gl_PointSize = clamp(s * (1.0 + vSoft * 1.4) * uPx / depth, 1.0, 130.0);
          vA = (uSnow * mix(0.55, 1.0, q) + uRain * step(0.45, q) * 0.4 + uSun * mix(0.25, 0.9, q)) * mix(1.0, 0.4, vSoft);
          vA *= smoothstep(9.5, 6.0, depth) * smoothstep(0.35, 0.9, depth);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uSnow, uRain, uSun; varying float vA; varying float vSoft;
        void main(){
          vec2 c = gl_PointCoord - 0.5; float d = length(c);
          float disc = 1.0 - smoothstep(mix(0.24, 0.02, vSoft), 0.5, d);
          float streak = (1.0 - smoothstep(0.006, 0.03, abs(c.x))) * (1.0 - smoothstep(0.1, 0.5, abs(c.y)));
          float glow = exp(-d * d * 22.0);
          float a = disc * uSnow + streak * uRain + glow * uSun;
          vec3 col = mix(vec3(1.0), vec3(1.0, 0.93, 0.76), uSun);
          if (a * vA < 0.004) discard;
          gl_FragColor = vec4(col, a * vA);
        }`,
    })
    const pts = new THREE.Points(geo, mat)
    pts.frustumCulled = false
    pts.renderOrder = 500
    return pts
  }, [count])

  useEffect(() => () => (points.geometry.dispose(), (points.material as THREE.Material).dispose()), [points])

  useFrame(({ clock, camera }, dt) => {
    const u = (points.material as THREE.ShaderMaterial).uniforms
    const t = input.current.temp
    const d = Math.min(dt, 0.05)
    u.uSnow.value = THREE.MathUtils.damp(u.uSnow.value, 1 - smooth(-3, 2, t), 4, d)
    u.uRain.value = THREE.MathUtils.damp(u.uRain.value, smooth(1, 3.5, t) * (1 - smooth(7, 11, t)), 4, d)
    u.uSun.value = THREE.MathUtils.damp(u.uSun.value, smooth(15, 23, t), 4, d)
    u.uWind.value += input.current.vel * d * -1.6
    u.uTime.value = clock.elapsedTime
    u.uPx.value = (size.height * viewport.dpr) / (2 * Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2)))
  })

  return <primitive object={points} />
}
