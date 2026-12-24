import * as THREE from 'three';
import { U } from '../engine/uniforms';
import { AirParticles } from '../environment/Particles';

export const SPRITE = { soft: 0, smoke: 1, spark: 2, petal: 3, confetti: 4, coin: 5, star: 6 } as const;
export interface Emit { x: number; y: number; z: number; vx?: number; vy?: number; vz?: number; life?: number; size?: number; grow?: number; color?: THREE.ColorRepresentation; hdr?: number; alpha?: number; drag?: number; gravity?: number; kind?: number; spin?: number; glow?: boolean }

const col = new THREE.Color();

/** Пул частиц фиксированного размера: ничего не создаётся и не удаляется во время эфира */
class ParticlePool {
  readonly mesh: THREE.Mesh; private geo = new THREE.InstancedBufferGeometry(); private n = 0; private d: Float32Array; private pos: Float32Array; private color: Float32Array; private misc: Float32Array;
  constructor(private cap: number, additive: boolean) {
    this.d = new Float32Array(cap * 12); this.pos = new Float32Array(cap * 4); this.color = new Float32Array(cap * 4); this.misc = new Float32Array(cap * 2);
    this.geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); this.geo.setIndex([0, 1, 2, 0, 2, 3]);
    const ia = (a: Float32Array, s: number) => new THREE.InstancedBufferAttribute(a, s).setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('iPos', ia(this.pos, 4)); this.geo.setAttribute('iCol', ia(this.color, 4)); this.geo.setAttribute('iMisc', ia(this.misc, 2)); this.geo.instanceCount = 0;
    this.mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide,
      vertexShader: `attribute vec4 iPos; attribute vec4 iCol; attribute vec2 iMisc; varying vec2 vUv; varying vec4 vC; varying float vK;
        void main(){ vUv = position.xy + 0.5; vC = iCol; vK = iMisc.x; float c = cos(iMisc.y), s = sin(iMisc.y); vec2 q = position.xy; if (vK > 2.5 && vK < 5.5) q.x *= 0.25 + 0.75 * abs(cos(iMisc.y * 1.7)); q = mat2(c, s, -s, c) * q * iPos.w; vec4 m = viewMatrix * vec4(iPos.xyz, 1.0); m.xy += q; gl_Position = projectionMatrix * m; }`,
      fragmentShader: `uniform sampler2D uNoise; varying vec2 vUv; varying vec4 vC; varying float vK;
        void main(){ vec2 q = vUv - 0.5; float r = length(q), a = 0.0; vec3 c = vC.rgb;
          if (vK < 0.5) a = smoothstep(0.5, 0.0, r); else if (vK < 1.5) { float n = texture2D(uNoise, vUv * 0.35 + vC.a * 0.2).r; a = smoothstep(0.5, 0.12, r + (n - 0.5) * 0.35) * 0.8; c *= 0.8 + n * 0.4; }
          else if (vK < 2.5) a = smoothstep(0.5, 0.0, r) * smoothstep(0.5, 0.0, r); else if (vK < 3.5) { float w = 0.36 * sin(clamp(vUv.y, 0.0, 1.0) * 3.14); a = step(abs(q.x), w); c *= 0.7 + 0.5 * vUv.y; }
          else if (vK < 4.5) a = step(abs(q.x), 0.42) * step(abs(q.y), 0.24); else if (vK < 5.5) { a = step(r, 0.48); c *= r > 0.38 ? 0.7 : 1.15; } else { float an = atan(q.y, q.x), s = 0.24 + 0.2 * cos(an * 5.0 + 1.57 * 3.0); a = smoothstep(s, s - 0.05, r); }
          a *= vC.a; if (a < 0.01) discard; gl_FragColor = vec4(c, a); }`,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 7 : 6;
  }
  emit(e: Emit) {
    if (this.n >= this.cap) return; const i = this.n++, o = i * 12, d = this.d; col.set(e.color ?? '#ffffff').multiplyScalar(e.hdr ?? 1);
    d[o] = e.vx ?? 0; d[o + 1] = e.vy ?? 0; d[o + 2] = e.vz ?? 0; d[o + 3] = d[o + 4] = e.life ?? 1; d[o + 5] = e.size ?? 0.3; d[o + 6] = e.grow ?? 0; d[o + 7] = e.alpha ?? 1; d[o + 8] = e.drag ?? 1; d[o + 9] = e.gravity ?? 0; d[o + 10] = e.spin ?? 0; d[o + 11] = 0;
    this.pos.set([e.x, e.y, e.z, e.size ?? 0.3], i * 4); this.color.set([col.r, col.g, col.b, e.alpha ?? 1], i * 4); this.misc.set([e.kind ?? 0, Math.random() * 6.28], i * 2);
  }
  update(dt: number) {
    const { d, pos, color, misc } = this;
    for (let i = 0; i < this.n; i++) {
      const o = i * 12; d[o + 3] -= dt;
      if (d[o + 3] <= 0) { const l = --this.n; if (l !== i) { d.copyWithin(o, l * 12, l * 12 + 12); pos.copyWithin(i * 4, l * 4, l * 4 + 4); color.copyWithin(i * 4, l * 4, l * 4 + 4); misc.copyWithin(i * 2, l * 2, l * 2 + 2); } i--; continue; }
      const k = Math.exp(-d[o + 8] * dt), t = d[o + 3] / d[o + 4]; d[o] *= k; d[o + 1] = d[o + 1] * k - d[o + 9] * dt; d[o + 2] *= k;
      pos[i * 4] += d[o] * dt; pos[i * 4 + 1] += d[o + 1] * dt; pos[i * 4 + 2] += d[o + 2] * dt; pos[i * 4 + 3] = d[o + 5] + d[o + 6] * (1 - t); color[i * 4 + 3] = d[o + 7] * Math.min(1, t * 2.2) * Math.min(1, (1 - t) * 12 + 0.2); misc[i * 2 + 1] += d[o + 10] * dt;
    }
    this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0;
    if (this.n) for (const a of ['iPos', 'iCol', 'iMisc']) { const at = this.geo.attributes[a] as THREE.InstancedBufferAttribute; at.clearUpdateRanges(); at.addUpdateRange(0, this.n * at.itemSize); at.needsUpdate = true; }
  }
  shift(dx: number, dz: number) { for (let i = 0; i < this.n; i++) { this.pos[i * 4] += dx; this.pos[i * 4 + 2] += dz; } }
  get count() { return this.n; }
}

interface Ring { mesh: THREE.Mesh; t: number; life: number; r: number; active: boolean }

/** Частицы, ударные волны, фейерверки, линии скорости и гиперпространственный тоннель */
export class EffectsSystem {
  readonly group = new THREE.Group();
  private solid: ParticlePool; private add: ParticlePool; private rings: Ring[] = []; private streaks: AirParticles; readonly warp: THREE.Mesh; private warpMat: THREE.ShaderMaterial;
  private rockets: Array<{ x: number; y: number; z: number; vy: number; t: number; color: string }> = [];
  scale = 1; speedLines = 0;

  constructor() {
    this.solid = new ParticlePool(1400, false); this.add = new ParticlePool(2200, true); this.group.add(this.solid.mesh, this.add.mesh);
    const rg = new THREE.RingGeometry(0.86, 1, 64); rg.rotateX(-Math.PI / 2);
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); m.visible = false; m.renderOrder = 6; this.rings.push({ mesh: m, t: 0, life: 1, r: 1, active: false }); this.group.add(m); }
    this.streaks = new AirParticles(700, new THREE.Vector3(34, 16, 60), true); this.streaks.setup('sand', 0.022, '#dfefff'); this.group.add(this.streaks.mesh);
    this.warpMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: { ...U, uA: { value: new THREE.Color('#ffb43c') }, uB: { value: new THREE.Color('#2bd4c8') }, uK: { value: 0 }, uDir: { value: 1 } },
      vertexShader: 'varying vec2 vUv; varying float vZ; void main(){ vUv = uv; vec3 p = position; vZ = -p.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
      fragmentShader: `uniform sampler2D uNoise; uniform float uTime, uK, uDir; uniform vec3 uA, uB; varying vec2 vUv; varying float vZ;
        float st(float n, float sp, float w){ float x = vUv.x * n, id = floor(x), r = fract(sin(id * 91.7 + n) * 43758.5); float f = abs(fract(x) - 0.5), p = fract(vZ / (140.0 + r * 160.0) + uTime * uDir * sp * (0.6 + r) + r * 7.0); return smoothstep(w, 0.0, f) * smoothstep(0.0, 0.12, p) * smoothstep(0.75, 0.12, p) * step(0.35, r); }
        void main(){ float n = texture2D(uNoise, vec2(vUv.x * 2.0, vZ / 260.0 + uTime * uDir * 1.1)).r; float dep = smoothstep(430.0, 60.0, vZ);
          vec3 c = mix(vec3(0.006, 0.012, 0.03), uB * 0.32, smoothstep(0.42, 0.85, n) * dep); c += uA * st(150.0, 1.9, 0.32) * 2.4 + uB * st(96.0, 1.4, 0.26) * 2.2 + vec3(1.0) * st(260.0, 2.6, 0.3) * 1.5; c += mix(uB, vec3(1.0), 0.6) * pow(smoothstep(120.0, 440.0, vZ), 3.0) * 2.8;
          gl_FragColor = vec4(c, uK); }`,
    });
    const cg = new THREE.CylinderGeometry(15, 11, 460, 48, 1, true); cg.rotateX(-Math.PI / 2); cg.translate(0, 0, -200);
    this.warp = new THREE.Mesh(cg, this.warpMat); this.warp.visible = false; this.warp.frustumCulled = false; this.warp.renderOrder = 4; this.group.add(this.warp);
  }
  setWarp(k: number, a?: string, b?: string, dir = 1) { this.warpMat.uniforms.uK.value = k; this.warp.visible = k > 0.01; if (a) this.warpMat.uniforms.uA.value.set(a); if (b) this.warpMat.uniforms.uB.value.set(b); this.warpMat.uniforms.uDir.value = dir; }
  get alive() { return this.solid.count + this.add.count; }

  emit(e: Emit) { if (this.scale < 1 && Math.random() > this.scale) return; (e.glow ? this.add : this.solid).emit(e); }
  /** Сферический выброс */
  burst(p: THREE.Vector3, n: number, speed: number, e: Partial<Emit> & { colors: string[]; up?: number }) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, y = Math.random() * 2 - 1, q = Math.sqrt(1 - y * y), s = speed * (0.35 + Math.random() * 0.65); this.emit({ ...e, x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * q * s + (e.vx ?? 0), vy: y * s + (e.up ?? 0), vz: Math.sin(a) * q * s + (e.vz ?? 0), color: e.colors[Math.floor(Math.random() * e.colors.length)], life: (e.life ?? 1) * (0.6 + Math.random() * 0.8), size: (e.size ?? 0.2) * (0.6 + Math.random() * 0.8), spin: e.spin ? (Math.random() - 0.5) * 2 * e.spin : 0 }); }
  }
  ring(p: THREE.Vector3, r: number, life: number, color: string, hdr = 2) { const g = this.rings.find((x) => !x.active); if (!g) return; g.active = true; g.t = 0; g.life = life; g.r = r; g.mesh.visible = true; g.mesh.position.copy(p); (g.mesh.material as THREE.MeshBasicMaterial).color.set(color).multiplyScalar(hdr); }
  firework(x: number, y: number, z: number, color: string) { this.rockets.push({ x, y, z, vy: 34 + Math.random() * 14, t: 1.1 + Math.random() * 0.5, color }); }

  update(dt: number, camVel: THREE.Vector3) {
    this.solid.update(dt); this.add.update(dt); this.streaks.target = this.speedLines; this.streaks.amount += (this.speedLines - this.streaks.amount) * Math.min(1, dt * 5); this.streaks.update(dt, V.set(0, 0, 0), camVel, 0.75);
    for (const g of this.rings) if (g.active) { g.t += dt / g.life; if (g.t >= 1) { g.active = false; g.mesh.visible = false; continue; } const s = g.r * (1 - Math.pow(1 - g.t, 3)); g.mesh.scale.set(s, 1, s); (g.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - g.t) * 0.9; }
    for (let i = this.rockets.length - 1; i >= 0; i--) { const r = this.rockets[i]; r.t -= dt; r.y += r.vy * dt; r.vy -= 14 * dt; this.emit({ x: r.x, y: r.y, z: r.z, vy: -4, life: 0.5, size: 0.7, color: '#ffd9a0', hdr: 2, glow: true, kind: SPRITE.spark }); if (r.t <= 0) { this.rockets.splice(i, 1); this.burst(V.set(r.x, r.y, r.z), 90, 26, { colors: [r.color, r.color, '#ffffff'], hdr: 3, life: 1.6, size: 1.1, drag: 1.5, gravity: 5, glow: true, kind: SPRITE.spark }); this.onBoom?.(); } }
  }
  onBoom: (() => void) | null = null;
  shift(dx: number, dz: number) { this.solid.shift(dx, dz); this.add.shift(dx, dz); this.streaks.originShift(dx, dz); for (const g of this.rings) { g.mesh.position.x += dx; g.mesh.position.z += dz; } for (const r of this.rockets) { r.x += dx; r.z += dz; } }
}
const V = new THREE.Vector3();
