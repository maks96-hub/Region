import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { img, looks } from '../data/catalog'
import { air, clamp, lookIndex } from '../lib/temp'
import { Weather } from './Weather'

export type RingInput = {
  /** температура, к которой едет кольцо */
  temp: number
  /** скорость прокрутки кольца: от неё фото изгибаются */
  vel: number
  px: number
  py: number
  /** границы места под фото, в пикселях от верха экрана */
  top: number
  bottom: number
}

const STEP = 0.43 // угол между фото, радианы
const RADIUS = 2.75
const W = 1.12
const H = 1.4

const vert = /* glsl */ `
  uniform float uTime, uVel, uPhase, uCalm;
  varying vec2 vUv; varying vec3 vN; varying vec3 vP;
  // лист висит за верхний край: низ отстаёт при движении и чуть дышит на ветру
  vec3 sheet(vec2 p){
    float k = 0.5 - p.y / ${H.toFixed(2)};           // 0 сверху, 1 снизу
    float z = -0.10 * p.x * p.x;
    z += uCalm * k * k * 0.036 * sin(p.x * 4.2 + uTime * 1.5 + uPhase);
    z += uCalm * k * 0.018 * sin(p.y * 5.0 - uTime * 1.9 + uPhase * 2.0);
    z += abs(uVel) * k * 0.10 * sin(p.x * 6.0 + uTime * 7.0);
    float x = p.x - uVel * k * k * 0.34;
    return vec3(x, p.y + abs(uVel) * k * 0.05, z);
  }
  void main(){
    vUv = uv;
    vec3 a = sheet(position.xy);
    vec3 b = sheet(position.xy + vec2(0.02, 0.0));
    vec3 c = sheet(position.xy + vec2(0.0, 0.02));
    vN = normalize(normalMatrix * normalize(cross(b - a, c - a)));
    vec4 mv = modelViewMatrix * vec4(a, 1.0);
    vP = mv.xyz;
    gl_Position = projectionMatrix * mv;
  }`

const frag = /* glsl */ `
  uniform sampler2D uMap; uniform vec3 uAir; uniform float uFog, uAlpha, uFocus, uShift;
  varying vec2 vUv; varying vec3 vN; varying vec3 vP;
  float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
  void main(){
    vec2 size = vec2(${W.toFixed(2)}, ${H.toFixed(2)});
    float d = box((vUv - 0.5) * size, size * 0.5, 0.075);
    float aa = fwidth(d);
    float mask = 1.0 - smoothstep(-aa, aa * 0.5, d);
    if (mask < 0.01) discard;
    // лёгкий параллакс: снимок чуть смещается внутри рамки
    vec2 uv = (vUv - 0.5) * 0.92 + 0.5 + vec2(uShift * 0.04, 0.0);
    vec3 col = texture2D(uMap, uv).rgb;
    vec3 n = normalize(vN);
    vec3 v = normalize(-vP);
    vec3 l = normalize(vec3(-0.45, 0.75, 0.9));
    float dif = dot(n, l);
    col *= mix(0.74, 1.05, smoothstep(0.1, 0.95, dif));
    float spec = pow(max(dot(n, normalize(l + v)), 0.0), 46.0);
    col += spec * 0.10;
    col = mix(col, uAir, uFog);
    gl_FragColor = vec4(col, mask * uAlpha);
    #include <colorspace_fragment>
  }`

const shadowFrag = /* glsl */ `
  uniform float uAlpha; varying vec2 vUv;
  float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
  void main(){
    vec2 size = vec2(${(W + 0.7).toFixed(2)}, ${(H + 0.7).toFixed(2)});
    float d = box((vUv - 0.5) * size, vec2(${(W / 2).toFixed(3)}, ${(H / 2).toFixed(3)}) - 0.02, 0.1);
    float s = 1.0 - smoothstep(-0.14, 0.33, d);
    gl_FragColor = vec4(0.05, 0.08, 0.12, s * s * 0.36 * uAlpha);
  }`

function useLooks(onReady: () => void) {
  const { gl, size } = useThree()
  const small = useRef(size.width < 700).current
  const textures = useMemo(() => looks.map(() => new THREE.Texture()), [])
  useEffect(() => {
    let alive = true
    let left = 3 // первые три фото рядом с текущим: после них можно начинать
    const start = Math.round(lookIndex(-9))
    const order = looks.map((_, i) => i).sort((a, b) => Math.abs(a - start) - Math.abs(b - start))
    order.forEach((i) => {
      const image = new Image()
      image.crossOrigin = 'anonymous' // иначе в чужой рамке браузер не отдаст фото в 3D
      image.src = img(looks[i].slug, small)
      image
        .decode()
        .then(() => {
          if (!alive) return
          const t = textures[i]
          t.image = image
          t.colorSpace = THREE.SRGBColorSpace
          t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())
          t.generateMipmaps = true
          t.minFilter = THREE.LinearMipmapLinearFilter
          t.needsUpdate = true
          gl.initTexture(t)
          if (--left === 0) onReady()
        })
        .catch(() => {
          if (alive && --left === 0) onReady()
        })
    })
    return () => {
      alive = false
      textures.forEach((t) => t.dispose())
    }
  }, [gl, textures, small, onReady])
  return textures
}

function Ring({ input, calm, ready, onReady }: { input: RefObject<RingInput>; calm: boolean; ready: RefObject<boolean>; onReady: () => void }) {
  const group = useRef<THREE.Group>(null)
  const { camera, size } = useThree()
  const textures = useLooks(onReady)
  const pos = useRef(lookIndex(input.current.temp))
  const vel = useRef(0)
  const intro = useRef(calm ? 1 : 0)

  const parts = useMemo(() => {
    const geo = new THREE.PlaneGeometry(W, H, 36, 44)
    const sgeo = new THREE.PlaneGeometry(W + 0.7, H + 0.7)
    return looks.map((_, i) => {
      const mat = new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: {
          uMap: { value: textures[i] }, uAir: { value: new THREE.Color() }, uFog: { value: 0 }, uAlpha: { value: 0 },
          uFocus: { value: 0 }, uShift: { value: 0 }, uTime: { value: 0 }, uVel: { value: 0 }, uPhase: { value: i * 1.7 }, uCalm: { value: calm ? 0 : 1 },
        },
      })
      const smat = new THREE.ShaderMaterial({
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: shadowFrag,
        transparent: true,
        depthWrite: false,
        uniforms: { uAlpha: { value: 0 } },
      })
      return { mesh: new THREE.Mesh(geo, mat), shadow: new THREE.Mesh(sgeo, smat), mat, smat }
    })
  }, [textures, calm])

  useEffect(() => () => parts.forEach((p) => (p.mat.dispose(), p.smat.dispose(), p.mesh.geometry.dispose(), p.shadow.geometry.dispose())), [parts])

  useFrame(({ clock }, raw) => {
    const dt = Math.min(raw, 0.05)
    const { temp, px, py } = input.current
    // кольцо «прилипает» к ближайшему фото, но едет за пальцем
    const f = lookIndex(temp)
    const n = Math.round(f)
    const k = (f - n) * 2
    const goal = n + (Math.sign(k) * Math.abs(k) ** 2.6) / 2
    const before = pos.current
    pos.current = calm ? goal : THREE.MathUtils.damp(pos.current, goal, 5.2, dt)
    const v = dt > 0 ? (pos.current - before) / dt : 0
    vel.current = calm ? 0 : THREE.MathUtils.damp(vel.current, clamp(v * 0.28, -1, 1), 9, dt)
    input.current.vel = vel.current

    if (ready.current) intro.current = Math.min(1, intro.current + dt / 1.7)
    const e = 1 - (1 - intro.current) ** 4
    const [r, g, b] = air(temp)
    const t = clock.elapsedTime

    parts.forEach(({ mesh, shadow, mat, smat }, i) => {
      const d = i - pos.current
      const ad = Math.abs(d)
      const a = d * STEP * (0.35 + 0.65 * e) + (1 - e) * (1.5 + i * 0.12)
      const R = RADIUS * (0.7 + 0.3 * e)
      const near = Math.max(0, 1 - ad)
      mesh.position.set(Math.sin(a) * R, (1 - e) * -0.5, Math.cos(a) * R - RADIUS + near * 0.34)
      mesh.rotation.set(0, a * 0.86, vel.current * -0.05)
      const s = 0.9 + 0.1 * near
      mesh.scale.setScalar(s)
      const order = 100 - Math.round(ad * 10)
      mesh.renderOrder = order
      shadow.renderOrder = order - 1
      shadow.position.copy(mesh.position)
      shadow.rotation.copy(mesh.rotation)
      shadow.position.y -= 0.09
      shadow.position.z -= 0.05
      shadow.scale.setScalar(s)
      const alpha = clamp(4.4 - ad, 0, 1) * clamp(e * 2.2 - ad * 0.22, 0, 1)
      mesh.visible = shadow.visible = alpha > 0.01
      const u = mat.uniforms
      u.uAlpha.value = alpha
      smat.uniforms.uAlpha.value = alpha * (0.5 + 0.5 * near)
      u.uFog.value = clamp((ad - 0.35) * 0.12, 0, 0.5)
      u.uAir.value.setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace)
      u.uShift.value = clamp(d, -1, 1)
      u.uTime.value = t
      u.uVel.value = vel.current
    })

    // камера: на узком экране отъезжает так, чтобы главное фото занимало около 60% ширины
    const cam = camera as THREE.PerspectiveCamera
    const aspect = size.width / size.height
    const half = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))
    const tall = aspect < 0.9
    const { top, bottom } = input.current
    const room = Math.max(160, bottom - top - 44)
    const byHeight = (H * 0.5 * size.height) / (room * half)
    const byWidth = (W * 0.5) / ((tall ? 0.72 : 0.4) * half * aspect)
    const reach = Math.max(byHeight, byWidth)
    const dist = reach + 0.34
    // кольцо стоит посередине свободного места
    if (group.current) group.current.position.y = (0.5 - (top + bottom - 14) / 2 / size.height) * 2 * half * reach
    const mx = calm ? 0 : px * 0.22
    const my = calm ? 0 : py * 0.12
    cam.position.x = THREE.MathUtils.damp(cam.position.x, mx, 3, dt)
    cam.position.y = THREE.MathUtils.damp(cam.position.y, 0.16 - my, 3, dt)
    cam.position.z = dist
    cam.lookAt(0, 0, 0)
  })

  return (
    <group ref={group}>
      {parts.map((p, i) => (
        <group key={i}>
          <primitive object={p.shadow} />
          <primitive object={p.mesh} />
        </group>
      ))}
    </group>
  )
}

export default function HeroScene({ input, active, calm, ready, onReady }: { input: RefObject<RingInput>; active: boolean; calm: boolean; ready: RefObject<boolean>; onReady: () => void }) {
  return (
    <Canvas
      flat
      dpr={[1, 2]}
      frameloop={active ? 'always' : 'never'}
      camera={{ fov: 32, position: [0, 0.16, 5], near: 0.1, far: 30 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      style={{ touchAction: 'pan-y' }}
      aria-hidden
    >
      <Ring input={input} calm={calm} ready={ready} onReady={onReady} />
      {!calm && <Weather input={input} />}
    </Canvas>
  )
}
