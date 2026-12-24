import * as THREE from 'three';
import { U } from '../engine/uniforms';
import { mod, rng } from '../core/math';

export type AirKind = 'rain' | 'snow' | 'sand' | 'leaf' | 'mote' | 'glow' | 'bubble';
const KIND: Record<AirKind, number> = { rain: 0, snow: 1, sand: 2, leaf: 3, mote: 4, glow: 5, bubble: 6 };

/**
 * Частицы в воздухе (дождь, снег, листья, светлячки). Целиком живут на видеокарте:
 * объём вокруг камеры «заворачивается», поэтому осадки бесконечны и не нагружают процессор.
 */
export class AirParticles {
  readonly mesh: THREE.Mesh;
  private geo = new THREE.InstancedBufferGeometry();
  private shift = new THREE.Vector3();
  readonly u;
  amount = 0; target = 0;

  constructor(private max: number, private box: THREE.Vector3, additive = false) {
    const r = rng(max), off = new Float32Array(max * 4); for (let i = 0; i < off.length; i++) off[i] = r();
    this.geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); this.geo.setIndex([0, 1, 2, 0, 2, 3]);
    this.geo.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 4)); this.geo.instanceCount = 0;
    this.u = { ...U, uShift: { value: new THREE.Vector3() }, uBox: { value: box }, uVel: { value: new THREE.Vector3() }, uKind: { value: 0 }, uSize: { value: 0.1 }, uColor: { value: new THREE.Color(1, 1, 1) }, uLight: { value: 1 }, uAlpha: { value: 1 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: /* glsl */ `
        attribute vec4 aOff; uniform vec3 uShift, uBox, uVel; uniform float uKind, uSize, uTime; varying vec2 vUv; varying float vF, vS;
        void main(){
          vec3 p = mod(aOff.xyz * uBox + uShift - cameraPosition, uBox) - uBox * 0.5; vec3 c = cameraPosition + p; vUv = position.xy + 0.5; vS = aOff.w;
          float t = uTime + aOff.w * 40.0; vec3 w;
          if (uKind < 0.5 || (uKind > 1.5 && uKind < 2.5)) { // штрихи вдоль скорости
            vec3 ax = normalize(uVel), v = normalize(c - cameraPosition), sd = normalize(cross(ax, v));
            float len = uKind < 0.5 ? clamp(length(uVel) * 0.022, 0.5, 2.6) : clamp(length(uVel) * 0.05, 0.6, 3.5);
            w = c + ax * position.y * len * (0.6 + aOff.w * 0.8) + sd * position.x * uSize;
          } else if (uKind > 2.5 && uKind < 3.5) { // листья кувыркаются
            c.x += sin(t * 1.3) * 0.8; c.z += cos(t * 1.1) * 0.8; float a = t * (1.0 + aOff.w * 2.0), b = t * 1.7; vec2 q = position.xy * uSize * (0.6 + aOff.w * 0.8);
            vec3 e1 = vec3(cos(a), sin(b) * 0.5, sin(a)), e2 = normalize(cross(e1, vec3(sin(b), cos(a), 0.4))); w = c + e1 * q.x + e2 * q.y;
          } else {
            c.x += sin(t * 0.9 + aOff.x * 9.0) * 0.5; c.y += sin(t * 0.7) * 0.25; vec3 rt = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
            w = c + (rt * position.x + up * position.y) * uSize * (0.5 + aOff.w * 0.9);
          }
          float d = length(p); vF = smoothstep(0.6, 2.4, d) * (1.0 - smoothstep(uBox.x * 0.36, uBox.x * 0.5, d));
          if (uKind > 4.5 && uKind < 5.5) vF *= 0.5 + 0.5 * sin(t * 2.2 + aOff.y * 30.0);
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor; uniform float uKind, uLight, uAlpha; varying vec2 vUv; varying float vF, vS;
        void main(){
          vec2 q = vUv - 0.5; float a, r = length(q); vec3 c = uColor;
          if (uKind < 0.5) a = (1.0 - abs(q.x) * 2.0) * smoothstep(0.0, 0.5, vUv.y) * 0.42;
          else if (uKind < 1.5) a = smoothstep(0.5, 0.18, r) * 0.95;
          else if (uKind < 2.5) a = (1.0 - abs(q.x) * 2.0) * sin(vUv.y * 3.14) * 0.32;
          else if (uKind < 3.5) { a = step(abs(q.x), 0.42 * sin(vUv.y * 3.14)); c *= 0.65 + vS * 0.7; c = mix(c, c.grb * vec3(1.1, 0.8, 0.5), step(0.7, vS) * 0.5); }
          else if (uKind < 5.5) a = smoothstep(0.5, 0.0, r) * (uKind < 4.5 ? 0.55 : 1.0);
          else a = smoothstep(0.5, 0.44, r) * (0.18 + 0.8 * smoothstep(0.3, 0.5, r)) + smoothstep(0.12, 0.05, length(q - vec2(-0.15, 0.15)));
          a *= vF * uAlpha; if (a < 0.004) discard; gl_FragColor = vec4(c * uLight, a);
        }`,
    });
    this.mesh = new THREE.Mesh(this.geo, mat); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 5;
  }
  setup(kind: AirKind, size: number, color: THREE.ColorRepresentation) { this.u.uKind.value = KIND[kind]; this.u.uSize.value = size; this.u.uColor.value.set(color); }
  originShift(dx: number, dz: number) { this.shift.x += dx; this.shift.z += dz; }
  update(dt: number, vel: THREE.Vector3, camVel: THREE.Vector3, light: number, instant = false) {
    this.amount = instant ? this.target : this.amount + (this.target - this.amount) * Math.min(1, dt * 0.8);
    this.shift.addScaledVector(vel, dt);
    this.shift.set(mod(this.shift.x, this.box.x), mod(this.shift.y, this.box.y), mod(this.shift.z, this.box.z));
    this.u.uShift.value.copy(this.shift); this.u.uVel.value.copy(vel).sub(camVel); this.u.uLight.value = light;
    this.geo.instanceCount = Math.floor(this.max * this.amount); this.mesh.visible = this.geo.instanceCount > 2;
  }
  dispose() { this.geo.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
