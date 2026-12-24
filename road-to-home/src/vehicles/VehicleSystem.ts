import * as THREE from 'three';
import gsap from 'gsap';
import { clamp, damp, noise2, smoothstep } from '../core/math';
import type { SkinId, VehicleId } from '../core/types';
import { VEHICLES } from '../config/vehicles';
import type { RoadSystem } from '../road/RoadSystem';
import type { EffectsSystem } from '../fx/EffectsSystem';
import { SPRITE } from '../fx/EffectsSystem';
import type { Frame } from '../road/RoadPath';
import { CarModel } from './CarModel';

const LANE = 1.95, GRAV = 24;
const V = new THREE.Vector3(), V2 = new THREE.Vector3(), UP = new THREE.Vector3(), Q = new THREE.Quaternion();

/** Пружина с затуханием — на ней держится кузов */
class Spring { v = 0; x = 0; constructor(private k: number, private c: number) {} step(target: number, dt: number) { const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; for (let i = 0; i < n; i++) { this.v += ((target - this.x) * this.k - this.v * this.c) * h; this.x += this.v * h; } return this.x; } }

/** Автомобиль героя: подвеска, рулёжка, свет, превращения в другие машины */
export class VehicleSystem {
  readonly group = new THREE.Group();
  car: CarModel; private next: CarModel | null = null; private morph: gsap.core.Timeline | null = null; private queue: { id: VehicleId; skin: SkinId } | null = null;
  private heave = new Spring(190, 15); private pitch = new Spring(150, 13); private roll = new Spring(130, 12);
  private lastV = 0; private vy = 0; private wheelAngle = 0; private steer = 0; laneOffset = 0; private lane = 0; lift = 0; spinY = 0; hopY = 0; braking = 0; /** 1 — спущено переднее колесо */ flat = 0; private flatV = 0;
  private spot = new THREE.SpotLight(0xfff0d0, 0, 90, 0.5, 0.7, 1.3); private cones: THREE.Mesh; private coneMat: THREE.ShaderMaterial; private blob: THREE.Mesh; private flame = 0; private dust = 0;
  readonly frame = {} as Frame; readonly pos = new THREE.Vector3(); rough = 0;
  onMorphMid: ((id: VehicleId) => void) | null = null;
  // удары от подарков: машину толкают, мнут, подбрасывают и переворачивают, а пружины и тяжесть сами возвращают её на место
  private shoveS = new Spring(22, 6.6); private squashS = new Spring(430, 15); private pressS = new Spring(330, 14); private tiltS = new Spring(120, 9); private airV = 0; private flipT = 1; private flipN = 0; private flipLen = 1; /** Высота подскока, м */ air = 0; /** Насколько машину сейчас снесло вперёд по экрану, м */ shove = 0; private pink = 0;
  /** Поза, которую держит сцена подарка: машина в пончике, под куполом, в воронке. Сцена задаёт её заново каждый кадр */
  readonly ride = { y: 0, z: 0, pitch: 0, yaw: 0, roll: 0, scale: 1 };

  constructor(private road: RoadSystem, private fx: EffectsSystem, id: VehicleId, skin: SkinId) {
    this.car = new CarModel(id, skin); this.group.add(this.car.root);
    this.spot.castShadow = false; this.group.add(this.spot, this.spot.target);
    this.coneMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 } }, vertexShader: 'varying float vL; varying float vE; void main(){ vL = uv.y; vec4 m = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); vE = pow(abs(dot(n, normalize(m.xyz))), 1.6); gl_Position = projectionMatrix * m; }', fragmentShader: 'uniform float uK; varying float vL; varying float vE; void main(){ float a = pow(vL, 2.4) * vE * uK; gl_FragColor = vec4(vec3(1.0, 0.92, 0.74) * a, a); }' });
    const cg = new THREE.ConeGeometry(2.3, 15, 20, 1, true); cg.rotateX(Math.PI / 2); cg.translate(0, 0, -7.5); this.cones = new THREE.Mesh(cg, this.coneMat); this.cones.renderOrder = 4; this.cones.visible = false; const c2 = new THREE.Mesh(cg, this.coneMat); this.cones.add(c2); this.group.add(this.cones);
    const bm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uA: { value: 0.62 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float uA; varying vec2 vUv; void main(){ vec2 q = abs(vUv - 0.5) * 2.0; float a = smoothstep(1.0, 0.45, q.x) * smoothstep(1.0, 0.62, q.y); gl_FragColor = vec4(0.0, 0.0, 0.0, a * uA); }' });
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), bm); this.blob.renderOrder = 1; this.group.add(this.blob);
  }
  get id() { return this.next?.id ?? this.car.id; }
  get skin() { return this.next?.skin ?? this.car.skin; }
  get morphing() { return !!this.morph; }

  /** Эффектная замена: золотой сканер проходит по кузову и на ходу пересобирает машину */
  transform(id: VehicleId, skin: SkinId = 'stock', instant = false) {
    if (instant) { this.morph?.kill(); this.morph = null; this.next?.dispose(); this.next?.root.removeFromParent(); this.next = null; this.queue = null; if (this.car.id === id && this.car.skin === skin) return; this.car.root.removeFromParent(); this.car.dispose(); this.car = new CarModel(id, skin); this.group.add(this.car.root); return; }
    if (this.morph) { this.queue = { id, skin }; return; }
    if (this.car.id === id && this.car.skin === skin) return;
    const nx = new CarModel(id, skin), far = Math.max(nx.length, this.car.length) / 2 + 0.4; this.next = nx; this.group.add(nx.root); this.car.reveal.value.set(-far, -1, 0, 0); nx.reveal.value.set(-far, 1, 0, 0);
    const st = { z: -far, hop: 0, spin: 0 };
    this.morph = gsap.timeline({ paused: true, onUpdate: () => { this.car.reveal.value.x = nx.reveal.value.x = st.z; this.hopY = st.hop; this.spinY = st.spin; }, onComplete: () => { nx.reveal.value.set(0, 0, 0, 0); this.car.root.removeFromParent(); this.car.dispose(); this.car = nx; this.next = null; /* стоящая на паузе линейка иначе навсегда держит старую машину в памяти */ this.morph?.kill(); this.morph = null; this.hopY = this.spinY = 0; this.fx.ring(V.copy(this.pos).setY(this.pos.y + 0.2), 9, 0.9, '#ffc23a', 3); const q = this.queue; this.queue = null; if (q) this.transform(q.id, q.skin); } })
      .to(st, { hop: 1.35, duration: 0.55, ease: 'power2.out' }, 0).to(st, { z: far, duration: 1.35, ease: 'power1.inOut' }, 0.25).to(st, { spin: Math.PI * 2, duration: 1.45, ease: 'power2.inOut' }, 0.15).to(st, { hop: 0, duration: 0.4, ease: 'bounce.out' }, 1.55).call(() => this.onMorphMid?.(id), [], 0.9);
  }
  skipMorph() { this.morph?.progress(1); }
  /** shove — толчок вдоль дороги, squash — сжать спереди и сзади, press — придавить сверху, tilt — задрать нос, hop — подбросить (м/с), flip — сколько раз перевернуть в воздухе */
  kick(o: { shove?: number; squash?: number; press?: number; tilt?: number; hop?: number; flip?: number }) {
    this.shoveS.v += o.shove ?? 0; this.squashS.v += (o.squash ?? 0) * 20; this.pressS.v += (o.press ?? 0) * 18; this.tiltS.v += (o.tilt ?? 0) * 11; if (o.hop) this.airV = Math.max(this.airV, 0) * 0.35 + o.hop;
    if (o.flip && this.flipT >= 1) { this.flipN = o.flip; this.flipT = 0; const v = this.airV; this.flipLen = Math.max(0.35, (v + Math.sqrt(v * v + 2 * GRAV * this.air)) / GRAV) * 0.94; }
  }
  /** Отпустить машину, которую держали на высоте: дальше она падает сама */
  drop(y: number, v = 0) { this.air += y; this.airV = v; }
  /** Розовое пламя из выхлопа после духов */
  perfume(sec: number) { this.pink = Math.max(this.pink, sec); }

  update(o: { dt: number; s: number; v: number; night: number; braking: boolean; boost: number; lane: number; weightless: number; wet: number; dusty: number }) {
    if (this.morph) this.morph.time(this.morph.time() + o.dt); const { dt, s, v } = o, f = this.road.path.frame(Math.max(0, s), this.frame), sp = this.car.spec;
    // полоса: лёгкое подруливание живого водителя
    this.lane = damp(this.lane, o.lane + (noise2(s / 140, 3) - 0.5) * 0.34, 1.5, dt); this.laneOffset = laneCenter(f.half) + this.lane; const u = this.laneOffset;
    this.pos.set(f.x + Math.cos(f.heading) * u, f.y, f.z + Math.sin(f.heading) * u);
    // подвеска
    const acc = clamp((v - this.lastV) / Math.max(dt, 0.004), -45, 45); this.lastV = v; const vy = v * Math.sin(f.slope), ay = clamp((vy - this.vy) / Math.max(dt, 0.004), -30, 30); this.vy = vy;
    const rough = this.rough, bump = (k: number, z: number) => (noise2((s - z) * 1.15, k * 17.3) - 0.5) * rough * clamp(Math.abs(v) / 20, 0, 1.3), soft = 1 + o.weightless * 5;
    const wh = this.car.wheels.map((w, i) => bump(i % 2 ? 1 : 2, w.position.z));
    const hv = clamp(this.heave.step(-ay * 0.0019 * soft + (wh[0] + wh[1] + wh[2] + wh[3]) * 0.3, dt), -0.09, 0.14 + o.weightless * 0.5), pt = this.pitch.step(clamp(acc * 0.0021, -0.05, 0.055) + (wh[2] + wh[3] - wh[0] - wh[1]) * 0.12, dt), rl = this.roll.step(clamp(v * v * f.curv * 0.0042, -0.075, 0.075) + (wh[0] + wh[2] - wh[1] - wh[3]) * 0.16, dt);
    this.flatV = damp(this.flatV, this.flat, 4, dt); if (this.flat && Math.abs(v) > 2 && Math.random() < dt * 45) { this.worldPoint(sp.wheel.track, 0.05, sp.wheel.f, V); this.fx.emit({ x: V.x, y: V.y, z: V.z, vx: (Math.random() - 0.5) * 3 + Math.cos(f.heading) * 1.5, vy: 1.5 + Math.random() * 2, vz: (Math.random() - 0.5) * 3 + Math.sin(f.heading) * 1.5, life: 0.35, size: 0.09, color: '#ffb14a', hdr: 4, gravity: 9, glow: true, kind: SPRITE.spark }); }
    this.steer = damp(this.steer, clamp(Math.atan(3 * f.curv) * 3.2 + (o.lane - this.lane) * 0.08, -0.4, 0.4), 5, dt); this.wheelAngle = (this.wheelAngle + (v * dt) / sp.wheel.r) % (Math.PI * 2000);
    // удары и подскоки
    const fx = Math.sin(f.heading), fz = -Math.cos(f.heading), ride = this.ride, sh = (this.shove = clamp(this.shoveS.step(0, dt), -3.4, 3.4)), off = sh - ride.z, sq = clamp(this.squashS.step(0, dt), -0.16, 0.4), pr = clamp(this.pressS.step(0, dt), -0.14, 0.45), tilt = clamp(this.tiltS.step(0, dt), -0.3, 0.3);
    if (this.air > 0 || this.airV > 0) { this.airV -= GRAV * dt; this.air += this.airV * dt; if (this.air <= 0) { const hit = -this.airV; this.air = 0; this.airV = hit > 5 ? hit * 0.26 : 0; this.heave.v -= hit * 0.16; if (hit > 3.5) { this.pressS.v += hit * 0.42; this.fx.burst(V.set(this.pos.x + fx * off, this.pos.y + 0.15, this.pos.z + fz * off), 12, 4, { colors: [this.dustHex, '#e9e4da'], kind: SPRITE.smoke, life: 0.8, size: 0.7, grow: 2.2, alpha: 0.34, drag: 2.4, up: 0.6, vx: fx * v * 0.8, vz: fz * v * 0.8 }); } } }
    let flip = 0; if (this.flipT < 1) { this.flipT = Math.min(1, this.flipT + dt / this.flipLen); const k = this.flipT; flip = this.flipN * Math.PI * 2 * (k * k * (3 - 2 * k) * 0.35 + k * 0.65); } this.pink = Math.max(0, this.pink - dt);
    for (const c of this.next ? [this.car, this.next] : [this.car]) {
      c.root.position.set(this.pos.x + fx * off, this.pos.y + this.lift + this.hopY + this.air + ride.y + Math.sin(f.slope) * off, this.pos.z + fz * off); c.root.scale.set((1 + sq * 0.2 + pr * 0.18) * ride.scale, (1 + sq * 0.5 - pr) * ride.scale, (1 - sq + pr * 0.14) * ride.scale); c.root.rotation.set(0, 0, 0); c.root.rotateY(-f.heading + this.spinY + ride.yaw + this.steer * -0.05); c.root.rotateX(f.slope * (this.lift > 1 ? 0.2 : 1) + (this.lift > 0.5 ? Math.sin(s * 0.1 + performance.now() / 700) * 0.05 : 0));
      { const p = flip + tilt + ride.pitch, hc = c.spec.H * 0.42 * ride.scale; if (p || ride.roll) { Q.copy(c.root.quaternion); c.root.rotateX(p); c.root.rotateZ(ride.roll); c.root.position.add(UP.set(0, hc, 0).applyQuaternion(Q)).sub(UP.set(0, hc, 0).applyQuaternion(c.root.quaternion)); } }
      c.body.position.y = hv - this.flatV * 0.03; c.body.rotation.set(pt - this.flatV * 0.035, 0, rl - this.flatV * 0.03);
      c.wheels.forEach((w, i) => { const d = w.userData as { front: number; side: number; spin: THREE.Group }; w.position.y = c.spec.wheel.r + wh[i] * 0.5 - (this.lift > 0.3 || this.hopY + this.air + ride.y > 0.3 ? 0.07 : 0); w.rotation.y = d.front ? -this.steer : 0; d.spin.rotation.x = -this.wheelAngle * (sp.wheel.r / c.spec.wheel.r); });
      c.root.updateMatrixWorld(true); c.syncReveal(); c.lights(o.night, dt, o.braking && v > -1 ? 1 : 0, v < -1 ? 1 : 0);
    }
    // фары
    const m = this.car.root.matrixWorld, [hx, hy, hz] = this.car.headlights, on = clamp(o.night * 1.4 - 0.25, 0, 1); this.spot.intensity = on * 260; this.spot.position.set(0, hy + 0.3, hz + 0.3).applyMatrix4(m); this.spot.target.position.set(0, hy - 1.7, hz - 22).applyMatrix4(m); this.spot.target.updateMatrixWorld();
    this.cones.visible = on > 0.02; this.coneMat.uniforms.uK.value = on * 0.15; if (this.cones.visible) { this.cones.position.set(-hx, hy, hz).applyMatrix4(m); this.cones.quaternion.setFromRotationMatrix(m); this.cones.children[0].position.set(hx * 2, 0, 0); }
    const hgt = this.lift + this.hopY + this.air + ride.y; this.blob.position.set(this.pos.x + fx * off, this.pos.y + 0.035 + Math.sin(f.slope) * off, this.pos.z + fz * off); this.blob.rotation.set(0, 0, 0); this.blob.rotateY(-f.heading + this.spinY); this.blob.rotateX(f.slope); this.blob.scale.set(sp.W * 1.32 * (1 + hgt * 0.2), 1, sp.L * 1.14 * (1 + hgt * 0.12)); (this.blob.material as THREE.ShaderMaterial).uniforms.uA.value = 0.62 / (1 + hgt * 1.6);
    this.exhaust(dt, v, o, m);
  }

  private exhaust(dt: number, v: number, o: { boost: number; wet: number; dusty: number }, m: THREE.Matrix4) {
    const sp = this.car.spec, back = V2.set(-Math.sin(this.frame.heading), 0, Math.cos(this.frame.heading)), sv = v * 0.88;
    this.flame += dt * (o.boost > 0.15 ? 90 : 0); while (this.flame > 1) { this.flame--; const e = sp.exhaust.length ? sp.exhaust[Math.floor(Math.random() * sp.exhaust.length)] : [(Math.random() - 0.5) * 1.4, 0.3]; V.set(e[0], e[1], sp.L / 2 + 0.15).applyMatrix4(m); const j = 7 + Math.random() * 9; this.fx.emit({ x: V.x, y: V.y, z: V.z, vx: back.x * (j - v), vy: 0.4, vz: back.z * (j - v), life: 0.16 + Math.random() * 0.14, size: 0.34, grow: -0.24, color: this.pink > 0 ? (Math.random() < 0.4 ? '#ffc4ea' : '#ff3d9e') : sp.exhaust.length ? (Math.random() < 0.4 ? '#59b8ff' : '#ff8a2a') : '#3ff0dc', hdr: 5, drag: 0.2, glow: true }); }
    // пыль, водяная взвесь, дым из-под колёс
    const amt = Math.abs(v) > 6 && this.lift < 0.4 ? Math.max(o.dusty * 34, o.wet * 46, v < -4 ? 50 : 0) : 0; this.dust += dt * amt;
    while (this.dust > 1) { this.dust--; const k = Math.random() < 0.5 ? -1 : 1, z = v < 0 ? sp.wheel.f : sp.wheel.b; V.set(k * sp.wheel.track, 0.12, z + 0.25).applyMatrix4(m); const wet = o.wet > o.dusty && v > 0; this.fx.emit({ x: V.x, y: V.y, z: V.z, vx: -back.x * sv * 0.35 + (Math.random() - 0.5) * 1.6, vy: 0.9 + Math.random() * 1.3, vz: -back.z * sv * 0.35 + (Math.random() - 0.5) * 1.6, life: wet ? 0.5 : 1.1, size: 0.35, grow: wet ? 1.5 : 2.6, color: wet ? '#cdd8df' : v < 0 ? '#d9d9d9' : this.dustColor, alpha: wet ? 0.16 : 0.26, drag: 1.4, gravity: wet ? 2 : -0.3, kind: SPRITE.smoke, spin: 1.2 }); }
  }
  dustColor: THREE.ColorRepresentation = '#cbb08a'; private get dustHex() { return typeof this.dustColor === 'string' ? this.dustColor : '#cbb08a'; }
  /** Точка на кузове в мире */
  worldPoint(x: number, y: number, z: number, out: THREE.Vector3) { return out.set(x, y, z).applyMatrix4(this.car.root.matrixWorld); }
  shift(dx: number, dz: number) { this.pos.x += dx; this.pos.z += dz; }
  teleported() { this.lastV = 0; this.vy = 0; }
  /** Сцена закончилась или прервана: поза снова обычная */
  relax() { Object.assign(this.ride, { y: 0, z: 0, pitch: 0, yaw: 0, roll: 0, scale: 1 }); }
}

interface Other { car: CarModel; s: number; v: number; dir: 1 | -1; u: number; active: boolean }
const TRAFFIC_COLORS = ['#c8452f', '#e9e6de', '#2c5fa3', '#3a4046', '#d9a52a', '#5f7f4a', '#8c97a0', '#7a2f3a', '#e07a3c'];
const TRAFFIC_IDS: VehicleId[] = ['hatch', 'sedan', 'suv', 'sport', 'retro', 'sedan', 'hatch', 'suv'];

/** Попутные и встречные машины. Кузова собраны один раз и ездят по кругу */
export class Traffic {
  readonly group = new THREE.Group(); private list: Other[] = []; private f = {} as Frame; density = 1; enabled = true; /** Освободить дорогу на время гонки */ quiet = false;
  constructor(private road: RoadSystem, private count: number) {}
  private spawn(i: number) { const c = new CarModel(TRAFFIC_IDS[i % TRAFFIC_IDS.length], 'stock', TRAFFIC_COLORS[(i * 5 + 2) % TRAFFIC_COLORS.length], 1); this.group.add(c.root); this.list.push({ car: c, s: 0, v: 24, dir: -1, u: -LANE, active: false }); }
  setCount(n: number) { this.count = n; while (this.list.length > n) { const o = this.list.pop()!; o.car.root.removeFromParent(); o.car.dispose(); } }
  /** Постепенно, по одной машине за кадр, чтобы не подвесить старт */
  update(dt: number, s: number, v: number, night: number, hide: boolean) {
    if (this.list.length < this.count) this.spawn(this.list.length);
    for (let i = 0; i < this.list.length; i++) {
      const o = this.list[i]; if (hide || !this.enabled || (this.quiet && !o.active)) { o.car.root.visible = false; o.active = false; continue; }
      if (!o.active) { if (Math.random() > dt * 0.6 * this.density) { o.car.root.visible = false; continue; } const wide = this.road.path.frame(s + 700, this.f).half > 6.5, same = wide && i % 3 === 0; o.dir = same ? 1 : -1; o.v = same ? 17 + Math.random() * 5 : 20 + Math.random() * 11; o.u = same ? LANE : wide && Math.random() < 0.5 ? -LANE - 3.85 : -LANE; o.s = s + 750 + Math.random() * 500; if (this.list.some((q) => q !== o && q.active && q.dir === o.dir && Math.abs(q.s - o.s) < 45)) continue; o.active = true; }
      o.s += o.v * o.dir * dt; const rel = o.s - s; if (rel < -90 || rel > 1500 || o.s > 999_700 || o.s < 0) { o.active = false; o.car.root.visible = false; continue; }
      const f = this.road.path.frame(o.s, this.f); if (o.dir > 0 && f.half < 7.6) { o.active = false; o.car.root.visible = false; continue; }
      const u = o.dir < 0 && f.half < 7 ? Math.max(o.u, -LANE) : o.u; o.car.root.visible = Math.abs(rel) < 1100; o.car.root.position.set(f.x + Math.cos(f.heading) * u, f.y + 0.01, f.z + Math.sin(f.heading) * u); o.car.root.rotation.set(0, 0, 0); o.car.root.rotateY(-f.heading + (o.dir < 0 ? Math.PI : 0)); o.car.root.rotateX(f.slope * o.dir);
      const spin = -(o.s * o.dir) / o.car.spec.wheel.r; for (const w of o.car.wheels) (w.userData.spin as THREE.Group).rotation.x = spin % 6.2832; o.car.lights(night, dt, 0, 0);
    }
    void v;
  }
  clear() { for (const o of this.list) { o.active = false; o.car.root.visible = false; } }
}
/** На широких дорогах герой держится крайней правой полосы — ближе к зрителю */
export const laneCenter = (half: number) => Math.min(LANE, half - 1.9) + 3.8 * smoothstep(6.6, 8.4, half);
export const vehicleName = (id: VehicleId) => VEHICLES[id].name;
