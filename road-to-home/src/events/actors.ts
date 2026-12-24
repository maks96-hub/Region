import * as THREE from 'three';
import { clamp, damp, lerp, smoothstep } from '../core/math';
import type { BiomeId } from '../core/types';
import type { World } from '../engine/World';
import { glossMat, solidMat } from '../engine/materials';
import { GeoBuilder } from '../environment/props/GeoBuilder';
import { CarModel } from '../vehicles/CarModel';
import { SPRITE } from '../fx/EffectsSystem';

const V = new THREE.Vector3();
/** Ставит объект в точку дороги (s, u). Вызывается каждый кадр, поэтому переносы мира ему не страшны */
export function place(w: World, o: THREE.Object3D, s: number, u: number, yaw = 0, y = 0, ground = true) {
  const f = w.road.path.frame(Math.max(0, s)); w.road.point(Math.max(0, s), u, V); const road = Math.abs(u) < f.half + 0.6;
  o.position.set(V.x, (ground && !road ? w.road.groundAt(Math.max(0, s), u) : V.y) + y, V.z); o.rotation.set(0, -f.heading + yaw, 0);
}
const mesh = (g: GeoBuilder, mat: THREE.Material = solidMat, shadow = true) => { const m = new THREE.Mesh(g.build(), mat); m.castShadow = m.receiveShadow = shadow; return m; };
export function free(o: THREE.Object3D) { o.removeFromParent(); o.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); }

// ————————————————————————— Животные —————————————————————————
export type Species = 'cow' | 'sheep' | 'deer' | 'camel' | 'duck' | 'boar' | 'fox';
export const HERD: Partial<Record<BiomeId, { kind: Species; name: string; n: number }>> = {
  countryside: { kind: 'cow', name: 'Коровы переходят дорогу', n: 5 }, village: { kind: 'sheep', name: 'Отара идёт домой', n: 9 }, mountains: { kind: 'sheep', name: 'Горные овцы на дороге', n: 9 }, desert: { kind: 'camel', name: 'Караван верблюдов', n: 5 }, canyon: { kind: 'camel', name: 'Караван верблюдов', n: 4 },
  autumn: { kind: 'deer', name: 'Олени вышли из леса', n: 5 }, snow: { kind: 'deer', name: 'Северные олени', n: 6 }, jungle: { kind: 'boar', name: 'Семья тапиров', n: 6 }, coast: { kind: 'duck', name: 'Утки идут к морю', n: 9 }, megacity: { kind: 'duck', name: 'Утка ведёт утят через проспект', n: 8 }, industrial: { kind: 'fox', name: 'Лисы перебегают дорогу', n: 5 }, future: { kind: 'duck', name: 'Утки не изменились и в 2199', n: 8 },
};
/** Тело отдельно, ноги отдельно — чтобы животное действительно шагало */
class Animal {
  readonly root = new THREE.Group(); private legs: THREE.Mesh[] = []; private body: THREE.Mesh; private head: THREE.Mesh; private pace: number;
  constructor(kind: Species, i: number) {
    const b = new GeoBuilder(), h = new GeoBuilder(), leg = new GeoBuilder(); let lx = 0.2, lz = 0.5, hip = 0.7, hy = 1.2, hz = 0.8, scale = 1;
    if (kind === 'cow') { const w = i % 3 === 1 ? '#8a4f2e' : '#f5f0e6', d = i % 3 === 1 ? '#6f3d22' : '#332a25'; hip = 0.78; lx = 0.24; lz = 0.6; hy = 1.32; hz = 0.95; b.box(0.72, 0.78, 1.75, 0, 0.7, 0, w); b.box(0.745, 0.44, 0.6, 0, 1.05, 0.3, d); b.box(0.745, 0.36, 0.42, 0, 0.82, -0.5, d); b.box(0.05, 0.72, 0.05, 0, 0.72, -0.9, d); b.box(0.3, 0.16, 0.32, 0, 0.6, -0.35, '#e3a79b'); h.box(0.4, 0.42, 0.62, 0, -0.18, 0.28, d); h.box(0.35, 0.2, 0.14, 0, -0.18, 0.6, '#e3a79b'); for (const s of [-1, 1]) { h.box(0.26, 0.1, 0.06, s * 0.3, 0.1, 0.08, d); h.cyl(0.02, 0.045, 0.2, 5, s * 0.15, 0.22, 0.1, '#e8dcc0', { r: [0, 0, -s * 0.5] }); } leg.box(0.17, 0.8, 0.17, 0, -0.78, 0, w); }
    else if (kind === 'sheep') { const dark = i % 5 === 2, w = dark ? '#4a4038' : '#f3ecdd'; hip = 0.5; lx = 0.15; lz = 0.3; hy = 0.86; hz = 0.5; b.ball(0.46, 0, 0.78, -0.08, w, { s: [0.85, 0.82, 1.25], jitter: 0.35, d: 2 }); h.box(0.22, 0.26, 0.34, 0, -0.1, 0.14, '#2f2925'); h.ball(0.16, 0, 0.12, 0.05, w, { jitter: 0.3 }); for (const s of [-1, 1]) h.box(0.16, 0.06, 0.05, s * 0.18, 0.04, 0.06, '#2f2925'); leg.box(0.09, 0.5, 0.09, 0, -0.5, 0, '#2f2925'); }
    else if (kind === 'deer') { const w = '#9a6238', l = '#e8d3b4'; hip = 0.86; lx = 0.15; lz = 0.48; hy = 1.72; hz = 0.72; b.box(0.42, 0.5, 1.3, 0, 0.84, 0, w); b.box(0.3, 0.12, 0.9, 0, 0.8, 0, l); b.box(0.2, 0.72, 0.24, 0, 1.12, 0.66, w, { r: [0.42, 0, 0] }); b.box(0.12, 0.2, 0.08, 0, 1.2, -0.68, '#f7efe0'); h.box(0.2, 0.2, 0.42, 0, 0, 0.18, w); h.box(0.12, 0.1, 0.08, 0, 0.02, 0.42, '#2b211a'); if (i % 2 === 0) for (const s of [-1, 1]) { h.cyl(0.018, 0.028, 0.5, 5, s * 0.08, 0.18, 0.02, '#cdb48a', { r: [-0.3, 0, -s * 0.5] }); h.cyl(0.012, 0.02, 0.28, 5, s * 0.26, 0.5, -0.02, '#cdb48a', { r: [0.6, 0, -s * 0.1] }); h.cyl(0.012, 0.02, 0.26, 5, s * 0.2, 0.42, -0.06, '#cdb48a', { r: [-0.9, 0, -s * 0.3] }); } for (const s of [-1, 1]) h.box(0.14, 0.05, 0.05, s * 0.15, 0.17, 0.02, w); leg.box(0.09, 0.88, 0.09, 0, -0.86, 0, '#7d4e2b'); }
    else if (kind === 'camel') { const w = '#c79a5c'; hip = 1.15; lx = 0.2; lz = 0.62; hy = 2.25; hz = 1.3; b.box(0.62, 0.66, 1.7, 0, 1.1, 0, w); b.ball(0.42, 0, 1.86, -0.3, w, { s: [0.7, 0.95, 0.85], d: 2 }); b.ball(0.38, 0, 1.82, 0.42, w, { s: [0.7, 0.95, 0.8], d: 2 }); b.box(0.24, 0.34, 0.8, 0, 1.3, 1.0, w, { r: [-0.25, 0, 0] }); b.box(0.22, 0.95, 0.24, 0, 1.38, 1.26, w, { r: [0.12, 0, 0] }); b.box(0.86, 0.5, 0.52, 0, 1.3, 0.06, ['#b8322a', '#2f6f7a', '#d39a28'][i % 3]); h.box(0.22, 0.24, 0.5, 0, 0, 0.16, w); h.box(0.2, 0.14, 0.12, 0, -0.02, 0.42, '#a87d45'); leg.box(0.14, 1.18, 0.14, 0, -1.15, 0, '#b38649'); }
    else if (kind === 'duck') { const ma = i === 0; scale = ma ? 1.25 : 0.62; hip = 0.2; lx = 0.09; lz = 0; hy = 0.62; hz = 0.26; const w = ma ? '#fbf8f0' : '#f7d34a'; b.ball(0.26, 0, 0.36, 0, w, { s: [0.85, 0.75, 1.3], d: 2 }); b.box(0.2, 0.05, 0.2, 0, 0.42, -0.36, w, { r: [0.5, 0, 0] }); b.cyl(0.07, 0.1, 0.24, 8, 0, 0.42, 0.24, w); h.ball(0.14, 0, 0.03, 0.02, w, { d: 2 }); h.box(0.12, 0.045, 0.16, 0, -0.02, 0.16, '#f08a24'); for (const s of [-1, 1]) h.box(0.02, 0.04, 0.04, s * 0.125, 0.04, 0.06, '#1b1b1b'); leg.box(0.045, 0.2, 0.045, 0, -0.2, 0, '#f08a24').box(0.12, 0.02, 0.16, 0, -0.2, 0.05, '#f08a24'); }
    else if (kind === 'boar') { const w = i < 2 ? '#4a443f' : '#7d6a55'; scale = i < 2 ? 1 : 0.6; hip = 0.5; lx = 0.2; lz = 0.44; hy = 0.95; hz = 0.75; b.ball(0.6, 0, 0.86, 0, w, { s: [0.72, 0.7, 1.35], d: 2 }); b.ball(0.5, 0, 0.88, -0.22, '#e6ded0', { s: [0.8, 0.74, 0.8], d: 2 }); h.box(0.3, 0.32, 0.5, 0, -0.14, 0.14, w); h.box(0.16, 0.14, 0.3, 0, -0.16, 0.42, w, { r: [0.35, 0, 0] }); for (const s of [-1, 1]) h.box(0.1, 0.14, 0.05, s * 0.13, 0.16, 0, w); leg.box(0.16, 0.52, 0.16, 0, -0.5, 0, '#36312d'); }
    else { const w = '#d8672a'; hip = 0.36; lx = 0.09; lz = 0.26; hy = 0.62; hz = 0.42; b.box(0.24, 0.26, 0.74, 0, 0.34, 0, w); b.box(0.18, 0.1, 0.5, 0, 0.32, 0.1, '#f6efe4'); b.ball(0.15, 0, 0.44, -0.62, w, { s: [0.9, 0.9, 2.2], d: 2 }); b.ball(0.1, 0, 0.46, -0.9, '#f8f3ea', { d: 1 }); h.box(0.2, 0.17, 0.2, 0, -0.02, 0.04, w); h.box(0.09, 0.08, 0.18, 0, -0.02, 0.2, '#f6efe4'); for (const s of [-1, 1]) h.cyl(0.001, 0.05, 0.14, 4, s * 0.07, 0.14, 0, w); leg.box(0.07, 0.37, 0.07, 0, -0.36, 0, '#2b211c'); }
    this.body = mesh(b); this.head = mesh(h); this.head.position.set(0, hy, hz); this.root.add(this.body, this.head); const lg = leg.build();
    const spots: Array<[number, number]> = lz === 0 ? [[-lx, 0], [lx, 0]] : [[-lx, lz], [lx, lz], [-lx, -lz], [lx, -lz]]; for (const [x, z] of spots) { const m = new THREE.Mesh(lg, solidMat); m.castShadow = true; m.position.set(x, hip, z); this.legs.push(m); this.root.add(m); }
    this.root.scale.setScalar(scale * (0.92 + ((i * 7) % 5) * 0.04)); this.pace = kind === 'duck' ? 15 : kind === 'camel' ? 4.4 : 7;
  }
  walk(t: number, moving: number) { const a = Math.sin(t * this.pace) * 0.55 * moving; this.legs.forEach((l, i) => (l.rotation.x = this.legs.length === 2 ? (i ? a : -a) : i === 0 || i === 3 ? a : -a)); this.body.position.y = Math.abs(Math.cos(t * this.pace)) * 0.03 * moving; this.head.rotation.x = Math.sin(t * this.pace * 0.5) * 0.08 + (1 - moving) * 0.35; }
}
/** Идут от зрителя через дорогу в поле и остаются там — исчезать на глазах никому не приходится */
export class Herd {
  private list: Array<{ a: Animal; s: number; delay: number; speed: number; u: number; to: number }> = []; private t = 0;
  constructor(private w: World, readonly at: number, kind: Species, n: number) {
    for (let i = 0; i < n; i++) { const a = new Animal(kind, i), small = kind === 'duck' || kind === 'fox'; this.list.push({ a, s: at + (small ? 1.2 + (i % 2) * 0.5 : 1.8 + ((i * 1.7) % 5.2)), delay: i * (small ? 0.75 : 0.95), speed: kind === 'duck' ? 1.45 : kind === 'fox' ? 3 : 1.9 + (i % 3) * 0.18, u: 11, to: -(9 + ((i * 3.3) % 9)) }); w.stage.add(a.root); }
  }
  /** Дорога свободна, когда последний сошёл на дальнюю обочину */
  get clear() { return this.list.every((x) => x.u < -6.2); }
  update(dt: number, go: boolean) {
    if (go) this.t += dt;
    for (const x of this.list) { const on = this.t > x.delay, mv = on && x.u > x.to ? 1 : 0; if (mv) x.u -= x.speed * dt; place(this.w, x.a.root, x.s, x.u, Math.PI / 2 * -1 + 0.12 * Math.sin(x.delay * 3)); x.a.walk(this.t + x.delay, mv); x.a.root.rotation.y += Math.PI; }
  }
  /** Поторопить: зрители прислали подарок вперёд */
  hurry() { for (const x of this.list) x.speed = Math.min(x.speed * 1.12, 5); }
  dispose() { for (const x of this.list) free(x.a.root); this.list = []; }
}

// ————————————————————————— Завал —————————————————————————
export class Rocks {
  private list: Array<{ m: THREE.Mesh; s: number; u: number; y: number; vy: number; vu: number; gone: number; fall: number }> = []; private sign: THREE.Mesh;
  constructor(private w: World, readonly at: number, n: number, color: string) {
    const half = w.road.path.frame(at).half;
    for (let i = 0; i < n; i++) { const g = new GeoBuilder(), r = 0.55 + ((i * 0.37) % 1) * 0.75; g.ball(r, 0, 0, 0, i % 3 ? color : '#8b8780', { jitter: 0.75, d: 1, s: [1, 0.8, 1.1] }); const m = mesh(g), top = i >= n * 0.7; m.rotation.set(i, i * 2, 0); this.list.push({ m, s: at + 2.6 + ((i * 1.31) % 4.4), u: -half + 0.4 + ((i * 2.17) % (half * 2 - 0.8)), y: top ? 1.35 : r * 0.45, vy: 0, vu: 0, gone: 0, fall: 8 + i * 1.6 }); w.stage.add(m); }
    const b = new GeoBuilder(); for (const x of [-1, 1]) b.box(0.08, 1.1, 0.08, x, 0, 0, '#e9e6dd'); for (let i = 0; i < 6; i++) b.box(0.42, 0.26, 0.05, -1.05 + i * 0.42, 0.7, 0, i % 2 ? '#f4f1e8' : '#d8392b'); b.ball(0.1, -1, 1.18, 0, '#ffb21e', { e: 3 }); b.ball(0.1, 1, 1.18, 0, '#ffb21e', { e: 3 }); this.sign = mesh(b); w.stage.add(this.sign);
  }
  get left() { return this.list.filter((x) => !x.gone).length; }
  /** Убирает n камней: они улетают в кювет, поднимая пыль */
  blast(n: number) { for (const x of [...this.list].reverse()) { if (n <= 0) break; if (x.gone) continue; n--; x.gone = 0.001; x.vy = 7 + Math.random() * 5; x.vu = -(7 + Math.random() * 7); this.w.fx.burst(x.m.position, 12, 5, { colors: ['#b9a78c', '#8f8371', '#d8ccb6'], size: 0.8, grow: 1.6, life: 1.1, alpha: 0.5, drag: 2, kind: SPRITE.smoke, up: 1.5, spin: 1 }); } }
  update(dt: number) {
    for (const x of this.list) {
      if (x.fall > 0) { x.fall = Math.max(0, x.fall - dt * 16); if (x.fall === 0) this.w.fx.burst(x.m.position, 5, 3, { colors: ['#b9a78c', '#d8ccb6'], size: 0.6, grow: 1.2, life: 0.8, alpha: 0.4, drag: 2, kind: SPRITE.smoke }); }
      if (x.gone) { x.gone += dt; x.vy -= 16 * dt; x.y += x.vy * dt; x.u += x.vu * dt; x.m.rotation.x += dt * 5; x.m.visible = x.gone < 3; }
      const rx = x.m.rotation.x, rz = x.m.rotation.z; place(this.w, x.m, x.s, x.u, 0, 0, false); x.m.position.y += x.y + x.fall; x.m.rotation.set(rx, x.s, rz);
    }
    place(this.w, this.sign, this.at + 1.4, 0, 0, 0, false); this.sign.visible = this.left > 0;
  }
  dispose() { for (const x of this.list) free(x.m); free(this.sign); this.list = []; }
}

// ————————————————————————— Соперник —————————————————————————
export class Rival {
  readonly car: CarModel; private spin = 0; gap = -26; private lane = -1.95;
  constructor(private w: World) { this.car = new CarModel(w.hero.id === 'sport' ? 'super' : 'sport', 'stock', '#20242b'); w.stage.add(this.car.root); }
  /** gap — на сколько метров он впереди нас */
  update(dt: number, s: number, v: number, want: number, night: number) {
    this.gap = damp(this.gap, want, 1.1, dt); const at = Math.max(0, s + this.gap), f = this.w.road.path.frame(at); this.lane = damp(this.lane, f.half > 6.6 ? 1.95 : -1.95, 2, dt); place(this.w, this.car.root, at, this.lane, 0, 0, false); this.car.root.rotateX(f.slope);
    this.spin += (v * dt) / this.car.spec.wheel.r; for (const h of this.car.wheels) (h.userData.spin as THREE.Group).rotation.x = -this.spin % 6.2832; this.car.body.position.y = Math.sin(s * 0.9) * 0.008; this.car.lights(night, dt, 0, 0);
    if (Math.random() < dt * 30) { V.set(0.3, 0.25, this.car.spec.L / 2).applyMatrix4(this.car.root.matrixWorld); this.w.fx.emit({ x: V.x, y: V.y, z: V.z, vy: 0.3, life: 0.2, size: 0.3, color: '#ff6a2a', hdr: 4, glow: true }); }
  }
  dispose() { this.car.root.removeFromParent(); this.car.dispose(); }
}

// ————————————————————————— НЛО —————————————————————————
export class Ufo {
  readonly root = new THREE.Group(); private beam: THREE.Mesh; private bm: THREE.ShaderMaterial; private ring: THREE.Mesh; y = 46; k = 0;
  constructor(private w: World) {
    const g = new GeoBuilder(); g.lathe([[0.01, -0.5], [1.2, -0.52], [3.6, -0.1], [4.1, 0.1], [3.4, 0.42], [1.7, 0.75], [0.01, 0.8]], 40, 0, 0, 0, '#aeb9c4'); g.sphere(1.5, 0, 0.6, 0, '#7fe9dc', { half: true, e: 0.9, seg: 24 }); g.torus(3.95, 0.09, 0, 0.12, 0, '#5af5e2', { r: [1.5708, 0, 0], e: 2.6, seg: 48 });
    const l = new GeoBuilder(); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; l.ball(0.17, Math.cos(a) * 3.1, -0.2, Math.sin(a) * 3.1, i % 3 ? '#ffd45a' : '#ff5a7a', { e: 3.2, d: 1 }); } l.cyl(0.9, 1.1, 0.16, 24, 0, -0.66, 0, '#d8fff6', { e: 3 });
    this.ring = mesh(l, glossMat, false); this.root.add(mesh(g, glossMat), this.ring);
    this.bm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 }, uT: { value: 0 } }, vertexShader: 'varying vec2 vUv; varying float vE; void main(){ vUv = uv; vec4 m = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); vE = abs(dot(n, normalize(m.xyz))); gl_Position = projectionMatrix * m; }', fragmentShader: 'uniform float uK, uT; varying vec2 vUv; varying float vE; void main(){ float b = 0.6 + 0.4 * sin(vUv.y * 60.0 + uT * 9.0); float a = pow(vE, 1.3) * (0.25 + 0.75 * vUv.y) * b * uK; gl_FragColor = vec4(vec3(0.45, 1.0, 0.88) * a, a); }' });
    const cg = new THREE.CylinderGeometry(1, 3.3, 1, 36, 1, true); cg.translate(0, -0.5, 0); this.beam = new THREE.Mesh(cg, this.bm); this.beam.position.y = -0.55; this.beam.renderOrder = 5; this.root.add(this.beam); w.stage.add(this.root);
  }
  update(dt: number, t: number, beam: number) { const p = this.w.hero.pos; this.k = damp(this.k, beam, 3, dt); this.root.position.set(p.x + Math.sin(t * 0.9) * 0.5, p.y + this.y + Math.sin(t * 1.7) * 0.25, p.z + Math.cos(t * 0.8) * 0.4); this.root.rotation.set(Math.sin(t * 1.2) * 0.05, 0, Math.cos(t) * 0.05); this.ring.rotation.y = t * 1.6; this.beam.scale.set(1, this.y, 1); this.bm.uniforms.uK.value = this.k * 0.55; this.bm.uniforms.uT.value = t; this.beam.visible = this.k > 0.01; }
  dispose() { this.bm.dispose(); free(this.root); }
}

// ————————————————————————— Метеориты —————————————————————————
export class Meteors {
  private list: Array<{ m: THREE.Mesh; s: number; u: number; h: number; t: number; hit: boolean; r: number }> = []; onHit: ((near: number) => void) | null = null;
  constructor(private w: World) {}
  spawn(s: number, u: number) { const r = 0.7 + Math.random() * 1.5, g = new GeoBuilder(); g.ball(r, 0, 0, 0, '#3a2c28', { jitter: 0.6, d: 1 }); g.ball(r * 0.82, 0, 0, 0, '#ff7a2a', { e: 2.2, jitter: 0.9, d: 1, s: [1.12, 1.12, 1.12] }); const m = mesh(g); this.w.stage.add(m); this.list.push({ m, s, u, h: 130 + Math.random() * 50, t: 0, hit: false, r }); }
  update(dt: number, s: number) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const x = this.list[i]; x.t += dt; if (x.hit) { if (Math.random() < dt * 9) this.w.fx.emit({ x: x.m.position.x, y: x.m.position.y + x.r * 0.6, z: x.m.position.z, vy: 1.6, life: 2.4, size: 0.9, grow: 2.6, color: '#57504c', alpha: 0.4, drag: 0.4, kind: SPRITE.smoke, spin: 0.6 }); if (x.s < s - 220 || x.t > 60) { free(x.m); this.list.splice(i, 1); } else place(this.w, x.m, x.s, x.u, x.s, x.r * 0.15); continue; }
      x.h -= dt * 88; const k = x.h; place(this.w, x.m, x.s, x.u, x.s); const f = this.w.road.path.frame(Math.max(0, x.s)); x.m.position.x += (-Math.sin(f.heading) * 0.55 - Math.cos(f.heading) * 0.35) * k; x.m.position.z += (Math.cos(f.heading) * 0.55 - Math.sin(f.heading) * 0.35) * k; x.m.position.y += k; x.m.rotation.x += x.t * 6;
      for (let q = 0; q < 3; q++) this.w.fx.emit({ x: x.m.position.x + (Math.random() - 0.5) * x.r, y: x.m.position.y + (Math.random() - 0.5) * x.r, z: x.m.position.z + (Math.random() - 0.5) * x.r, life: 0.7 + Math.random() * 0.5, size: x.r * 1.9, grow: -x.r, color: q ? '#ff8a2a' : '#ffe08a', hdr: q ? 2.4 : 4, drag: 0.5, glow: true });
      if (x.h <= 0.2) { x.hit = true; x.t = 0; V.copy(x.m.position); V.y += 0.5; this.w.fx.burst(V, 46, 15, { colors: ['#ffb14a', '#ff6a2a', '#fff0c0'], hdr: 3, life: 0.9, size: 0.8, gravity: 12, drag: 0.8, glow: true, kind: SPRITE.spark, up: 7 }); this.w.fx.burst(V, 16, 6, { colors: ['#6b625a', '#8b8176'], life: 2.2, size: 2, grow: 5, alpha: 0.55, drag: 1.4, kind: SPRITE.smoke, up: 3 }); this.w.fx.ring(V, 13, 0.8, '#ff9a4a', 3); this.onHit?.(clamp(1 - Math.abs(x.u) / 70, 0.15, 1)); }
    }
  }
  dispose() { for (const x of this.list) free(x.m); this.list = []; }
}

// ————————————————————————— Воздушные шары —————————————————————————
const BALLOON: Array<[string, string]> = [['#e2492f', '#f7d35a'], ['#2f7fc4', '#f4f1e6'], ['#f0a51e', '#d8392b'], ['#2f9d72', '#f7e9b0'], ['#8a4fb5', '#ffd1e0'], ['#17a3a3', '#ffe27a']];
export class Balloons {
  private list: Array<{ m: THREE.Mesh; s: number; u: number; h: number; ph: number; sc: number }> = []; private t = 0; private k = 0; leaving = false;
  constructor(private w: World, s: number, n = 11) {
    const geos = BALLOON.map(([a, b]) => { const g = new GeoBuilder(); for (let i = 0; i < 12; i++) { const c = new THREE.LatheGeometry([[0.5, 0], [1.6, 1.5], [2.9, 3.4], [3.3, 5.2], [2.9, 6.8], [1.6, 8], [0.01, 8.4]].map(([x, y]) => new THREE.Vector2(x, y)), 3, (i / 12) * 6.283, 6.283 / 12); g.geo(c, 0, 0, 0, i % 2 ? a : b, { smooth: true }); } g.cyl(0.5, 0.42, 0.7, 10, 0, -2.4, 0, '#8a5a32'); for (const [x, z] of [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]]) g.cyl(0.02, 0.02, 1.9, 4, x, -1.8, z, '#4a3a2a'); g.ball(0.26, 0, -0.9, 0, '#ffb14a', { e: 3, d: 1 }); return g.build(); });
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geos[i % geos.length], solidMat); m.castShadow = i < 3; w.stage.add(m); this.list.push({ m, s: s - 60 + ((i * 47.3) % 190), u: -(34 + ((i * 29.7) % 120)), h: 9 + ((i * 7.9) % 26), ph: i * 1.7, sc: 0.9 + ((i * 0.31) % 0.6) }); }
  }
  /** Держатся рядом с машиной, но плывут чуть медленнее неё */
  update(dt: number, s: number, v: number) {
    this.t += dt; this.k = damp(this.k, this.leaving ? 3.4 : 1, this.leaving ? 0.5 : 0.8, dt);
    for (const x of this.list) { x.s += v * dt * (0.9 - x.u * -0.0004); const rel = x.s - s; if (rel < -100) x.s += 210; else if (rel > 130) x.s -= 210; place(this.w, x.m, x.s, x.u, this.t * 0.12 + x.ph); x.m.position.y = this.w.hero.pos.y + x.h * this.k - 30 * (1 - Math.min(1, this.k)) + Math.sin(this.t * 0.5 + x.ph) * 1.2; x.m.scale.setScalar(x.sc); x.m.rotation.x = Math.sin(this.t * 0.6 + x.ph) * 0.03; }
  }
  get gone() { return this.leaving && this.k > 3.1; }
  dispose() { for (const x of this.list) free(x.m); this.list = []; }
}

// ————————————————————————— Посылка от зрителя —————————————————————————
/** Крупный подарок сбрасывают на парашюте прямо на крышу, где он лопается */
export class GiftDrop {
  private root = new THREE.Group(); private chute: THREE.Mesh; private t = 0; done = false;
  constructor(private w: World, private colors: [string, string], private onOpen: (p: THREE.Vector3) => void, private size = 1) {
    const g = new GeoBuilder(); g.box(1.1, 0.95, 1.1, 0, 0, 0, colors[0]); g.box(1.16, 0.2, 1.16, 0, 0.86, 0, colors[0]); g.box(0.2, 1.1, 1.18, 0, 0, 0, colors[1]); g.box(1.18, 1.1, 0.2, 0, 0, 0, colors[1]); for (const s of [-1, 1]) g.torus(0.2, 0.06, s * 0.2, 1.24, 0, colors[1], { s: [1.2, 0.9, 1], seg: 14 });
    const c = new GeoBuilder(); for (let i = 0; i < 10; i++) { const l = new THREE.LatheGeometry([[1.75, 0], [1.5, 0.75], [0.9, 1.2], [0.01, 1.4]].map(([x, y]) => new THREE.Vector2(x, y)), 2, (i / 10) * 6.283, 0.6283); c.geo(l, 0, 3, 0, i % 2 ? '#f7f2e4' : colors[0], { smooth: true }); } for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; c.cyl(0.012, 0.012, 2.3, 3, Math.cos(a) * 0.95, 1, Math.sin(a) * 0.95, '#3b3b3b', { r: [Math.sin(a) * 0.36, 0, -Math.cos(a) * 0.36] }); }
    this.chute = mesh(c); this.root.add(mesh(g, glossMat), this.chute); this.root.scale.setScalar(size); w.stage.add(this.root);
  }
  update(dt: number) {
    if (this.done) return; this.t += dt / 1.55; const p = this.w.hero.worldPoint(0, this.w.hero.car.spec.H + 0.05, 0.1, V), k = clamp(this.t, 0, 1), h = lerp(13, 0, 1 - Math.pow(1 - k, 1.6)); this.root.position.set(p.x + Math.sin(this.t * 5) * h * 0.05, p.y + h, p.z); this.root.rotation.set(Math.sin(this.t * 5) * 0.12 * (1 - k), this.t * 1.4, Math.cos(this.t * 4) * 0.12 * (1 - k)); const op = smoothstep(0.82, 1, k); this.chute.scale.set(1 + op * 0.4, 1 - op * 0.75, 1 + op * 0.4);
    if (this.t >= 1) { this.done = true; this.onOpen(this.root.position.clone()); free(this.root); }
  }
  dispose() { this.done = true; free(this.root); }
}
