import * as THREE from 'three';
import { clamp, damp, lerp, smoothstep } from '../../core/math';
import { SPRITE } from '../EffectsSystem';
import { Act, inCubic, inQuad, outBack, outCubic, seg, type Hub, type Order } from './kit';
import { bearArm, bearBody, bearHead, bearLeg, boxing, crate, DONUT, donutCenter, donutPart, flap, hand, note, spring, type Glove } from './models';

const side = (o: Order) => (o.dir > 0 ? 'back' : 'front') as 'back' | 'front';

/** Огромный кулак: замах, удар, машину сносит. Серия одинаковых подарков — серия ударов */
export class Fist extends Act {
  private fist: THREE.Mesh; private look: Glove; private punches: number; private u = 0; private mode: 'in' | 'slam' | 'push' | 'back' | 'out' = 'in'; private z = 17; private from = 17; private total = 0; private big: number; private skew = 0;
  constructor(h: Hub, o: Order, apply: () => void) {
    super(h, o, side(o), apply); this.look = o.icon === 'rose' ? 'rose' : o.icon === 'gg' ? 'gg' : o.dir > 0 ? 'plain' : 'dark'; this.punches = clamp(o.count, 1, 5); this.big = o.tier === 'small' ? 1 : o.tier === 'medium' ? 1.12 : 1.28;
    this.fist = hand(this.look); this.fist.scale.setScalar(this.big); this.add(this.fist); this.shot('act', 1.9); h.sfx('whoosh', 0.7);
  }
  private get touch() { return this.bumper() + 0.02; }
  protected step(dt: number) {
    this.u += dt; const cock = this.touch + 3.1; let roll = 0;
    if (this.mode === 'in') { const k = seg(this.u, 0, 0.4); this.z = lerp(this.from, cock, outCubic(k)); roll = (1 - k) * 0.5; if (k >= 1) this.go('slam'); }
    else if (this.mode === 'slam') { const k = seg(this.u, 0, 0.15); this.z = k < 0.45 ? this.from + Math.sin((k / 0.45) * Math.PI * 0.5) * 0.7 : lerp(this.from + 0.7, this.touch - 0.25, inQuad((k - 0.45) / 0.55)); this.trail(); if (k >= 1) this.punch(); }
    else if (this.mode === 'push') { this.z = this.touch - 0.25 * (1 - this.u / 0.2); if (this.u > 0.2) { this.punches--; this.go(this.punches > 0 ? 'back' : 'out'); } }
    else if (this.mode === 'back') { const k = seg(this.u, 0, 0.17); this.z = lerp(this.from, this.touch + 2.5, outCubic(k)); if (k >= 1) this.go('slam'); }
    else { const k = seg(this.u, 0, 0.5); this.z = lerp(this.from, 19, inCubic(k)); roll = -k * 0.4; if (k >= 1) { this.end(); return; } }
    const live = this.mode === 'push' ? 1 : 0; this.fist.position.set(-0.05, 1.5 * this.big + this.skew * 0.35 + Math.sin(this.t * 9) * 0.05, this.z); this.fist.rotation.set(this.skew * 0.08, 0, roll + this.skew * 0.12); this.fist.scale.set(this.big * (1 + live * 0.05), this.big * (1 + live * 0.05), this.big * (1 - live * 0.1));
  }
  private go(m: Fist['mode']) { this.mode = m; this.u = 0; this.from = this.z; if (m === 'slam') this.h.sfx('whoosh', 0.9); }
  private trail() { for (let i = 0; i < 2; i++) { const a = Math.random() * 6.28, r = 1.1 * this.big; this.puff(this.at(Math.cos(a) * r, 1.5 * this.big + Math.sin(a) * r, this.z + 0.8), 0, 0, 2, { life: 0.28, size: 0.5, color: '#ffffff', alpha: 0.5, kind: SPRITE.soft, drag: 1 }); } }
  private punch() {
    this.z = this.touch - 0.25; const n = this.total++, k = n ? 0.7 : 1, rose = this.look === 'rose', gg = this.look === 'gg'; this.fire(); this.go('push'); this.skew = (n % 2 ? 1 : -1) * (n ? 0.6 : 0); this.shot('act', 1.7);
    this.hit({ shove: 15 * k * this.big, squash: 0.62, tilt: 0.36, hop: 3.4 * k }); this.shake(0.5 * k); this.h.sfx('punch', n ? 0.8 : 1);
    const p = this.at(0.9, 1.05, this.bumper()).clone(); this.h.pow(p, 3.1 * this.big, rose ? '#ff3d5a' : gg ? '#35e6f2' : this.o.dir > 0 ? '#ffb52a' : '#ff4a3a');
    this.burst(p, 14, 9, { colors: ['#ffffff', '#ffe08a'], kind: SPRITE.spark, life: 0.45, size: 0.34, glow: true, hdr: 4, drag: 2.5 });
    if (rose) this.burst(p, n ? 26 : 46, 7, { colors: ['#e2263c', '#ff5a72', '#a8122a'], kind: SPRITE.petal, life: 1.9, size: 0.34, gravity: 2.4, drag: 1.3, up: 3, spin: 6 }); else this.burst(p, n ? 12 : 22, 8, { colors: gg ? ['#35e6f2', '#ff3d7f', '#ffffff'] : ['#ffc23a', '#ffffff'], kind: SPRITE.star, life: 1, size: 0.42, gravity: 7, drag: 1.2, up: 4, spin: 7, hdr: 1.3 });
    this.burst(this.at(0, 0.2, this.bumper()), 8, 4, { colors: ['#d9d2c4'], kind: SPRITE.smoke, life: 0.8, size: 0.7, grow: 2.4, alpha: 0.35, drag: 2, up: 1 });
  }
  /** Новые розы продлевают серию ударов, но не бесконечно: остальным подаркам тоже нужно место */
  join(o: Order, apply: () => void) {
    if (o.icon !== this.o.icon || o.dir !== this.o.dir || this.total >= 9) return false; const more = clamp(o.count, 1, 4);
    if (this.mode === 'out') { if (this.u > 0.22) return false; this.punches = more; this.mode = 'back'; this.u = 0; this.from = this.z; } else this.punches = Math.min(this.punches + more, 5); this.later(apply); return true;
  }
}

/** Рука с поднятым пальцем: не бьёт, а дружелюбно подталкивает и ставит «класс» */
export class Thumb extends Act {
  private arm: THREE.Mesh; private like = false; private down: boolean;
  constructor(h: Hub, o: Order, apply: () => void) { super(h, o, side(o), apply); this.down = o.dir < 0; this.arm = hand('like', true); this.arm.scale.setScalar(0.92); this.add(this.arm); this.shot('act', 2.6); h.sfx('whoosh', 0.45); }
  protected step() {
    const t = this.t, b = this.bumper(); let z: number, y = 1.36, tilt = 0, roll = 0;
    if (t < 0.45) z = lerp(16, b + 0.05, outCubic(t / 0.45)); else if (t < 1.05) { if (!this.fired) { this.fire(); this.hit({ shove: 8, squash: 0.35, tilt: 0.25 }); this.h.sfx('squeak', 0.8); this.shake(0.15); this.burst(this.at(0, 0.3, b), 10, 3, { colors: ['#d9d2c4'], kind: SPRITE.smoke, life: 0.8, size: 0.6, grow: 2, alpha: 0.32, drag: 2 }); } else if (t > 0.72 && t < 0.72 + 0.02) this.hit({ shove: 5 }); z = b + Math.max(0, Math.sin((t - 0.45) * 11)) * 0.3; tilt = Math.sin((t - 0.45) * 11) * 0.06; }
    else if (t < 1.95) { const k = seg(t, 1.05, 1.35); z = lerp(b, b + 0.6, outCubic(k)); y = 1.36 + outBack(k) * 1.15; roll = Math.sin((t - 1.3) * 17) * 0.13 * seg(t, 1.25, 1.35) * (1 - seg(t, 1.7, 1.95)); tilt = -0.1 * k; if (k >= 1 && !this.like) { this.like = true; this.h.sfx('coin', 0.9); this.burst(this.at(0.4, this.down ? 1.4 : 5, b + 1.8), 18, 5, { colors: ['#ffc23a', '#fff0b0', '#ffffff'], kind: SPRITE.star, life: 1.1, size: 0.5, gravity: 5, drag: 1.4, up: 3, spin: 6, hdr: 1.4 }); } }
    else { const k = inCubic(seg(t, 1.95, 2.45)); z = lerp(b + 0.6, 19, k); y = lerp(2.5, 1.6, k); if (k >= 1) { this.end(); return; } }
    this.arm.position.set(0, this.down ? y + 0.9 : y, z); this.arm.rotation.set(tilt, 0, (this.down ? Math.PI : 0) + roll);
  }
}

/** Незнакомый подарок: коробка на колёсах догоняет машину, из неё вылетает боксёрская перчатка на пружине */
export class SpringBox extends Act {
  private box = new THREE.Group(); private door: THREE.Mesh; private glove: THREE.Mesh; private coil: THREE.Mesh; private bump = false;
  constructor(h: Hub, o: Order, apply: () => void) { super(h, o, side(o), apply); this.door = flap(); this.door.position.set(0, 2.38, -1.12); this.glove = boxing(); this.coil = spring(); this.box.add(crate(), this.door, this.glove, this.coil); this.add(this.box); this.shot('act', 2.2); h.sfx('whoosh', 0.4); }
  protected step() {
    const t = this.t, b = this.bumper(), z0 = this.car.L / 2 + 5.6, leave = inCubic(seg(t, 1.5, 2)); this.box.position.set(0, Math.abs(Math.sin(t * 16)) * 0.05, lerp(lerp(17, z0, outCubic(seg(t, 0, 0.45))), 20, leave)); this.door.rotation.x = outBack(seg(t, 0.45, 0.58)) * 2.5 * (1 - seg(t, 1.35, 1.5));
    const reach = this.box.position.z - b - 1.62, k = t < 0.55 ? 0 : t < 0.66 ? inQuad(seg(t, 0.55, 0.66)) : t < 0.95 ? 1 : 1 - outCubic(seg(t, 0.95, 1.3)), ext = Math.max(0.05, 0.05 + reach * k), wob = t > 0.66 ? Math.sin((t - 0.66) * 40) * Math.exp(-(t - 0.66) * 6) * 0.14 : 0;
    this.glove.position.set(0, 1.4 + wob, 0.1 - ext); this.glove.visible = this.coil.visible = t > 0.44; this.glove.scale.setScalar(lerp(0.75, 1.15, k)); this.coil.position.set(0, 1.4 + wob * 0.5, 0.7); this.coil.scale.set(1, 1, Math.max(0.2, ext - 0.35)); this.coil.rotation.x = wob * 0.2;
    if (t >= 0.66 && !this.bump) { this.bump = true; this.fire(); this.hit({ shove: 15, squash: 0.9, tilt: 0.45, hop: 3 }); this.h.sfx('boing'); this.h.sfx('punch', 0.7); this.shake(0.4); const p = this.at(0.9, 1.2, b).clone(); this.h.pow(p, 2.8, this.o.dir > 0 ? '#ffc21a' : '#ff4a3a'); this.burst(p, 24, 8, { colors: ['#ffc23a', '#2f8fd0', '#ffffff'], kind: SPRITE.star, life: 1, size: 0.4, gravity: 7, drag: 1.2, up: 4, spin: 7, hdr: 1.3 }); }
    if (t > 2) this.end();
  }
}

/** Огромная нота замахивается, как клюшка для гольфа, и отправляет машину в сальто */
export class Note extends Act {
  private pivot: THREE.Group; private ghosts: THREE.Mesh[]; private struck = false; private n: number; private u = 0; private swings = 0;
  constructor(h: Hub, o: Order, apply: () => void) { super(h, o, side(o), apply); this.ghosts = [note('white'), note('cyan'), note('red')]; for (const g of this.ghosts.slice(1)) g.scale.setScalar(0.985); this.pivot = this.group(...this.ghosts) as THREE.Group; this.n = clamp(o.count, 1, 3); this.shot('act', 2.8); h.sfx('whoosh', 0.5); }
  protected step(dt: number) {
    this.u += dt; const u = this.u, first = this.swings === 0, t0 = first ? 0.32 : 0.1; let a: number;
    if (u < t0) a = lerp(first ? 0.9 : -1.5, 1.95, outCubic(u / t0)); else if (u < t0 + 0.22) a = 1.95 + Math.sin(seg(u, t0, t0 + 0.22) * Math.PI * 0.5) * 0.28; else if (u < t0 + 0.37) { a = lerp(2.23, 0, inQuad(seg(u, t0 + 0.22, t0 + 0.37))); if (u - dt < t0 + 0.22) this.h.sfx('whoosh', 1); } else { if (!this.struck) { this.struck = true; this.swing(); } a = -1.5 * outCubic(seg(u, t0 + 0.37, t0 + 0.75)); if (u > t0 + 0.72 && this.swings < this.n) { this.u = 0; this.struck = false; } }
    const grow = outBack(seg(this.t, 0, 0.3)), out = this.swings >= this.n ? seg(u, t0 + 0.85, t0 + 1.2) : 0; this.pivot.position.set(0, 7.35 + out * 6, this.bumper() + 1.35 + (first ? (1 - seg(this.t, 0, 0.3)) * 3 : 0)); this.pivot.rotation.x = -a; this.pivot.scale.setScalar(Math.max(0.001, grow * (1 - inQuad(out)))); const g = 0.09 + Math.min(0.3, Math.abs(a - 1) * 0.05) + (Math.random() < 0.12 ? 0.14 : 0); this.ghosts[1].position.set(-0.32, 0.05, g); this.ghosts[2].position.set(-0.36, -0.05, -g); if (out >= 1) this.end();
  }
  private swing() {
    const n = this.swings++; if (!n) this.fire(); const p = this.at(0.7, 1.1, this.bumper()).clone(); this.hit({ shove: 13, squash: 0.7, hop: n ? 7.5 : 9.5, flip: 1 }); this.h.sfx('note'); this.h.sfx('punch', 0.6); this.shake(0.45); this.h.pow(p, 3, '#25f4ee'); this.shot('act', 2.2); for (let i = 0; i < 3; i++) this.h.wave(this.at(0.4, 1.7, this.bumper() - i * 1.1).clone(), this.o.dir, 1.6 + i * 0.7, i % 2 ? '#fe2c55' : '#25f4ee');
    this.burst(p, 40, 9, { colors: ['#25f4ee', '#fe2c55', '#ffffff'], kind: SPRITE.confetti, life: 1.5, size: 0.3, gravity: 7, drag: 1.1, up: 5, spin: 8, hdr: 1.2 });
  }
  join(o: Order, apply: () => void) { if (o.dir !== this.o.dir || this.n >= 4) return false; const last = this.swings >= this.n; if (last && this.u > 0.95) return false; this.n++; if (last) this.u = Math.max(this.u, 0.73); if (this.fired) apply(); else this.later(apply); return true; }
}

/** Плюшевый мишка догоняет машину, упирается лапами и толкает */
export class Bear extends Act {
  private bear: THREE.Group; private head = bearHead(); private arms = [bearArm(), bearArm()]; private legs = [bearLeg(), bearLeg()]; private run = 0; private z = 17; private bye = 0; private pushT = 0;
  constructor(h: Hub, o: Order, apply: () => void) { super(h, o, side(o), apply); this.head.position.set(0, 3.35, -0.25); this.arms.forEach((a, i) => a.position.set(i ? 0.98 : -0.98, 2.75, -0.35)); this.legs.forEach((l, i) => l.position.set(i ? 0.55 : -0.55, 1.42, 0.25)); this.bear = this.group(bearBody(), this.head, ...this.arms, ...this.legs) as THREE.Group; this.bear.scale.setScalar(1.12); this.shot('act', 3); }
  protected step(dt: number) {
    const b = this.bumper() + 1.95, pushing = this.t > 0.6 && !this.bye; if (this.t < 0.6) this.z = lerp(17, b, outCubic(this.t / 0.6)); else if (!this.bye) { this.z = b; this.pushT += dt; } else this.z += (4 + this.bye * 22) * dt;
    if (pushing && !this.fired) { this.fire(); this.hit({ shove: 11, squash: 0.6, tilt: 0.35, hop: 1.6 }); this.h.sfx('squeak'); this.h.sfx('thud', 0.7); this.shake(0.3); this.h.pow(this.at(0.9, 1.3, this.bumper()).clone(), 2.2, '#ff9a3a'); }
    if (pushing) { if (Math.random() < dt * 26) this.puff(this.at((Math.random() - 0.5) * 1.4, 0.15, this.z + 0.8), (Math.random() - 0.5) * 2, 1.2, 5, { life: 0.8, size: 0.6, grow: 2, color: '#d9cdb8', alpha: 0.32, kind: SPRITE.smoke, drag: 1.5 }); if (this.pushT > 1.5 && (Math.abs(this.h.pending) < 60 || this.pushT > 4.5)) { this.bye = 0.001; this.h.sfx('squeak', 0.6); this.burst(this.at(0.6, 5.2, this.z), 10, 3, { colors: ['#ff5a72', '#ff9ab0'], kind: SPRITE.petal, life: 1.3, size: 0.5, gravity: -1, drag: 1.5, up: 2 }); } }
    if (this.bye) { this.bye += dt; if (this.bye > 0.95) { this.end(); return; } }
    this.run += dt * (this.bye ? 9 : 19); const r = this.run, lean = pushing ? 0.34 : this.bye ? -0.12 : 0.2; this.bear.position.set(0, Math.abs(Math.sin(r)) * 0.16, this.z); this.bear.rotation.set(-lean, 0, Math.sin(r) * 0.05); this.legs.forEach((l, i) => (l.rotation.x = Math.sin(r + i * Math.PI) * 0.95 + lean * 0.8)); this.head.rotation.set(lean * 0.6, (this.bye ? 0.9 : 0.55) * this.o.dir, Math.sin(r * 0.5) * 0.08);
    this.arms.forEach((a, i) => { if (this.bye && i === (this.o.dir > 0 ? 1 : 0)) a.rotation.set(1.9, 0, Math.sin(this.t * 14) * 0.4); else a.rotation.set(pushing ? lean * 0.9 - 0.12 : -0.3 + Math.sin(r + i * Math.PI) * 0.7, 0, 0); });
  }
  join(o: Order, apply: () => void) { if (o.dir !== this.o.dir || this.bye) return false; if (this.fired) { apply(); this.pushT = Math.min(this.pushT, 0.4); this.hit({ shove: 7, squash: 0.4 }); this.h.sfx('squeak', 0.7); } else this.later(apply); return true; }
}

/** Пончик накатывает, подхватывает машину в дырку и катит её, как белку в колесе, а потом лопается */
export class Donut extends Act {
  private wheel = new THREE.Group(); private parts: Array<{ m: THREE.Object3D; v: THREE.Vector3; w: THREE.Vector3 }> = []; private s: number; private inside = 0; private pop = 0; private rot = 0; private spin = 0; private floor = 0;
  constructor(h: Hub, o: Order, apply: () => void) {
    super(h, o, 'body', apply, false); const L = this.car.L; this.s = (L / 2 + 0.2) / DONUT.hole; for (let i = 0; i < DONUT.parts; i++) { const c = donutCenter(i), m = donutPart(i), g = new THREE.Group(); m.position.copy(c).negate(); g.position.copy(c); g.add(m); this.wheel.add(g); this.parts.push({ m: g, v: new THREE.Vector3(), w: new THREE.Vector3() }); }
    this.wheel.scale.setScalar(this.s); this.add(this.wheel); const r = DONUT.hole * this.s; this.floor = 2 * DONUT.r * this.s + (r - Math.sqrt(Math.max(0, r * r - (L / 2 - 0.25) ** 2))) * 0.6; this.shot('stage', 3); h.sfx('whoosh', 0.6);
  }
  protected step(dt: number) {
    const t = this.t, R = (DONUT.R + DONUT.r) * this.s, v = this.h.speed, d = this.o.dir, r = this.hero.ride;
    if (this.pop) { this.burstStep(dt); return; }
    const k = seg(t, 0, 0.75), slide = smoothstep(0.62, 0.98, t); this.wheel.position.set(lerp(-4.6, 0, slide) * this.s, R - 0.12 + (this.inside ? Math.abs(Math.sin(this.rot * 5)) * 0.05 : 0), lerp(19, 0, outCubic(k)) * d); this.spin = damp(this.spin, k < 1 ? 7 * d : clamp(v * 0.12, -9, 9) + d * 1.5, 5, dt); this.rot += this.spin * dt; this.wheel.rotation.set(-this.rot, 0, Math.sin(t * 6) * 0.025);
    // машина подпрыгивает, пропуская обод под собой, и приземляется уже в дырке
    const up = seg(t, 0.55, 1.0); if (!this.inside) { r.y = up < 1 ? Math.sin(Math.min(1, up * 1.15) * Math.PI * 0.62) * (this.floor + 1.15) : this.floor; r.pitch = Math.sin(up * Math.PI) * 0.2; if (up >= 1) { this.inside = 0.001; r.pitch = 0; this.fire(); this.hero.kick({ press: 0.5, tilt: 0.3 }); this.h.sfx('boing'); this.shake(0.35); this.sprinkle(46, 8); this.ring(9, '#ff8ac0'); } return; }
    this.inside += dt; const sw = Math.sin(this.inside * 5.2) * 0.075 * Math.exp(-this.inside * 0.12) + clamp(v / 1400, -0.12, 0.16); r.y = this.floor + Math.abs(sw) * 0.4; r.pitch = sw; r.z = -Math.sin(sw) * DONUT.hole * this.s * 0.5; this.shot('stage', 1.2);
    if (Math.random() < dt * 22) { const a = Math.random() * 6.28; this.puff(this.at(0.7, R + Math.cos(a) * R * 0.95, Math.sin(a) * R * 0.95), 1 + Math.random() * 2, 2 + Math.random() * 3, 3, { life: 1.2, size: 0.26, color: ['#ff8ac0', '#ffe27a', '#8ae0ff', '#ffffff'][Math.floor(Math.random() * 4)], kind: SPRITE.confetti, gravity: 8, drag: 0.8, spin: 8, hdr: 1.2 }); }
    if ((this.inside > 1.5 && Math.abs(this.h.pending) < 90) || this.inside > 9) this.explode();
  }
  private sprinkle(n: number, sp: number) { this.burst(this.at(0.8, DONUT.R * this.s, 0), n, sp, { colors: ['#ff8ac0', '#ffe27a', '#8ae0ff', '#ffffff', '#7af0a0'], kind: SPRITE.confetti, life: 1.6, size: 0.3, gravity: 7, drag: 1, up: 5, spin: 8, hdr: 1.2 }); }
  private explode() {
    this.pop = 0.001; const r = this.hero.ride, y = r.y; this.hero.relax(); this.hero.drop(y, 2.5); this.h.sfx('pop'); this.h.sfx('boom', 0.35); this.shake(0.5); this.sprinkle(110, 11); this.h.pow(this.at(1.2, DONUT.R * this.s, 0).clone(), 5, '#ff7ab8'); const q = this.wheel.quaternion; for (const p of this.parts) { p.v.copy(p.m.position).normalize().applyQuaternion(q).multiplyScalar(5 + Math.random() * 5); p.v.x = 1 + Math.random() * 4.5; p.v.y += 5; p.w.set((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9); }
    // куски дальше летят сами по себе
    const w = new THREE.Vector3(); for (const p of this.parts) { this.wheel.updateMatrix(); w.copy(p.m.position).applyMatrix4(this.wheel.matrix); this.root.add(p.m); p.m.position.copy(w); p.m.quaternion.premultiply(q); p.m.scale.setScalar(this.s); }
  }
  private burstStep(dt: number) { this.pop += dt; const k = 1 - inQuad(seg(this.pop, 0.75, 1.35)); for (const p of this.parts) { p.v.y -= 15 * dt; p.m.position.addScaledVector(p.v, dt); if (p.m.position.y < 0.7) { p.m.position.y = 0.7; p.v.y = Math.abs(p.v.y) * 0.45; } p.m.rotation.x += p.w.x * dt; p.m.rotation.y += p.w.y * dt; p.m.rotation.z += p.w.z * dt; p.m.scale.setScalar(Math.max(0.001, this.s * k)); } if (this.pop > 1.35) this.end(); }
  join(_o: Order, apply: () => void) { if (this.pop) return false; if (this.fired) { apply(); this.inside = Math.min(this.inside, 1); this.sprinkle(40, 8); this.hero.kick({ press: 0.35 }); this.h.sfx('boing', 0.7); } else this.later(apply); return true; }
  get long() { return !this.pop; }
}
