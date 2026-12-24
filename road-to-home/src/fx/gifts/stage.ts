import * as THREE from 'three';
import { clamp, damp, lerp, smoothstep } from '../../core/math';
import { U } from '../../engine/uniforms';
import { toyMat } from '../../engine/materials';
import { GiftDrop } from '../../events/actors';
import { SPRITE } from '../EffectsSystem';
import { Act, inCubic, inQuad, outBack, outCubic, seg, type Hub, type Order } from './kit';
import { bill, bottle, bulb, cap, cone, craneBody, craneWing, crown, lionHead, lionJaw, lionMane, moneyGun, orbit, planet, popper, scoop, splat } from './models';

const PARTY = ['#ff5a5a', '#ffd24a', '#5ae08a', '#5ab8ff', '#d07aff', '#ffffff'], GOLD = ['#ffcf4a', '#ffe9a8', '#ff9a2a'];

/** Короны падают на крышу одна за другой, машина разгоняется уже по-королевски */
export class Crown extends Act {
  private on: THREE.Group; private list: THREE.Mesh[] = []; private landed = 0; private n: number; private off = 0; private spark = 0;
  constructor(h: Hub, o: Order, apply: () => void) { super(h, o, 'top', apply, false); this.on = this.seat(); this.n = clamp(o.count, 1, 3); this.shot('act', 2.4); h.sfx('whoosh', 0.5); }
  protected step(dt: number) {
    const H = this.car.H, z = 0.15; while (this.list.length < this.n) { const c = crown(); this.list.push(c); this.on.add(c); }
    this.list.forEach((c, i) => { const k = seg(this.t, i * 0.24, 0.55 + i * 0.24), y = H - 0.1 + i * 0.52; c.visible = k > 0; c.position.set(0, y + (1 - inQuad(k)) * 13, z); c.rotation.set((1 - k) * 0.5 + (k >= 1 ? -0.04 : 0), k * 5 + i * 0.5 + (this.off ? this.off * 9 : 0), 0); c.scale.setScalar(lerp(1.75, 1.06 - i * 0.12, k) * (1 - inQuad(seg(this.off, 0.1, 0.45)))); if (k >= 1 && this.landed <= i) { this.landed++; if (!i) this.fire(); this.hero.kick({ press: 1.05, hop: 0 }); this.h.sfx('thud'); this.h.sfx(i ? 'coin' : 'giftBig', 0.9); this.shake(0.45); this.ring(11 + i * 4, '#ffc23a'); const p = this.hero.worldPoint(0, H, 0, new THREE.Vector3()); this.burst(p, 60, 8, { colors: GOLD, kind: SPRITE.coin, life: 1.8, size: 0.34, gravity: 9, drag: 0.8, up: 6, spin: 8, hdr: 1.4 }); this.burst(p, 30, 11, { colors: ['#ffe9a8', '#ffffff'], kind: SPRITE.spark, life: 0.7, size: 0.4, glow: true, hdr: 4, drag: 2 }); if (!i) this.celebrate(); } });
    this.spark += dt * 26; while (this.spark > 1 && this.landed) { this.spark--; const p = this.hero.worldPoint((Math.random() - 0.5) * 2.4, H + Math.random() * 1.3, (Math.random() - 0.5) * 2.4, new THREE.Vector3()); this.puff(p, 0, 1, 1, { life: 0.6, size: 0.32, color: '#ffe08a', hdr: 4, kind: SPRITE.star, glow: true, spin: 3, drag: 1 }); }
    if (!this.off && this.landed >= this.n && this.t > 3 + this.n * 0.24 && (this.h.w.fx.warp.visible ? this.t > 14 : Math.abs(this.h.pending) < 150 || this.t > 9)) { this.off = 0.001; this.h.sfx('coin', 0.7); const p = this.hero.worldPoint(0, H + 0.8, 0, new THREE.Vector3()); this.burst(p, 40, 6, { colors: GOLD, kind: SPRITE.coin, life: 1.5, size: 0.3, gravity: 9, drag: 0.8, up: 5, spin: 8, hdr: 1.4 }); } if (this.off) { this.off += dt; if (this.off > 0.46) this.end(); }
  }
  join(o: Order, apply: () => void) { if (this.off || this.n >= 3) return false; this.n = Math.min(3, this.n + o.count); if (this.fired) apply(); else this.later(apply); return true; }
}

/** Рожок шлёпается на крышу вверх тормашками и растекается: с такой ношей не разгонишься */
export class IceCream extends Act {
  private on: THREE.Group; private fall: THREE.Group; private cone = cone(); private ball = scoop(); private blob = splat(); private wet = 0; private slide = 0; private stay = 6.5;
  constructor(h: Hub, o: Order, apply: () => void) { super(h, o, 'top', apply, false); this.on = this.seat(); this.fall = new THREE.Group(); this.cone.rotation.x = Math.PI; this.cone.position.y = 3; this.ball.rotation.x = Math.PI; this.ball.position.y = 0.1; this.fall.add(this.cone, this.ball); this.blob.visible = false; this.on.add(this.fall, this.blob); this.shot('act', 2.6); h.sfx('whoosh', 0.5); }
  protected step(dt: number) {
    const H = this.car.H, k = seg(this.t, 0, 0.6); if (k < 1) { this.fall.position.set(0, H + 0.9 + (1 - inQuad(k)) * 13, 0.2); this.fall.rotation.set((1 - k) * 0.7, k * 3, 0); this.fall.scale.setScalar(lerp(1.5, 1.05, k)); return; }
    if (!this.wet) { this.wet = 0.001; this.ball.visible = false; this.blob.visible = true; this.fire(); this.hero.kick({ press: 1.25, tilt: -0.2 }); this.h.sfx('splat'); this.shake(0.4); const p = this.hero.worldPoint(0, H + 0.3, 0, new THREE.Vector3()); this.burst(p, 46, 7.5, { colors: ['#ff9ec6', '#ffd0e4', '#fff0d6'], kind: SPRITE.soft, life: 1.1, size: 0.42, gravity: 12, drag: 0.7, up: 5 }); this.burst(p, 26, 6, { colors: ['#5ad8ff', '#ffe04a', '#7af0a0', '#ff5a5a'], kind: SPRITE.confetti, life: 1.4, size: 0.22, gravity: 9, drag: 0.8, up: 5, spin: 8 }); }
    this.wet += dt; const w = this.wet, grow = outBack(seg(w, 0, 0.28), 2.6), melt = seg(w, 0.4, this.stay), wob = Math.sin(w * 13) * Math.exp(-w * 3) * 0.16; if (w > this.stay) this.slide += dt; const s = this.slide, z = 0.1 + s * s * 7; this.blob.position.set(0, H - 0.06 - s * s * 1.2, z); this.blob.scale.set(1.02 * (0.5 + grow * 0.5), (0.4 + grow * 0.6) * (1 - melt * 0.25), 1.1 * (0.5 + grow * 0.5) * (1 + melt * 0.12)); this.fall.position.set(0, H + 0.42 - melt * 0.25 - s * s * 1.2, z); this.fall.rotation.set(0.1 + wob + melt * 0.14 + s * 1.3, 0, -0.1 + wob * 0.6); this.fall.scale.setScalar(1.05);
    if (Math.random() < dt * 5) this.puff(this.hero.worldPoint((Math.random() < 0.5 ? -1 : 1) * 0.95, H * 0.75, (Math.random() - 0.5) * 2.4, new THREE.Vector3()), 0, 0, 1.5, { life: 0.7, size: 0.2, color: '#ffb8d6', gravity: 9, kind: SPRITE.soft }); if (s > 0.75) { this.h.sfx('splat', 0.4); this.burst(this.hero.worldPoint(0, 0.6, this.car.L / 2 + 2, new THREE.Vector3()), 18, 4, { colors: ['#ff9ec6', '#fff0d6'], kind: SPRITE.soft, life: 0.8, size: 0.4, gravity: 10, up: 2 }, 0.4); this.end(); }
  }
  join(_o: Order, apply: () => void) { if (this.slide) return false; if (this.fired) { apply(); this.stay = Math.min(12, this.stay + 2); this.hero.kick({ press: 0.6 }); this.h.sfx('splat', 0.7); this.burst(this.hero.worldPoint(0, this.car.H + 0.4, 0, new THREE.Vector3()), 24, 6, { colors: ['#ff9ec6', '#fff0d6'], kind: SPRITE.soft, life: 1, size: 0.4, gravity: 12, up: 4 }); } else this.later(apply); return true; }
}

/** Кепка накрывает машину, как цилиндр фокусника: под ней машина успевает подмениться */
export class Cap extends Act {
  private hat = cap(); private down = false;
  constructor(h: Hub, o: Order, apply: () => void) { super(h, o, 'body', apply, false); this.add(this.hat); this.shot('act', 3.2); h.sfx('whoosh', 0.6); }
  protected step() {
    const t = this.t, k = seg(t, 0, 0.5), up = seg(t, 1.45, 2.15), s = Math.max(1.02, this.car.L / 4.7) * 1.02; let y = (1 - inQuad(k)) * 13, rz = 0, sq = 0; if (k >= 1 && !this.down) { this.down = true; this.h.sfx('thud'); this.shake(0.4); this.ring(10, '#ffc23a', 0.7); this.burst(this.at(0, 0.3, 0), 22, 6, { colors: ['#d9d2c4', '#ffffff'], kind: SPRITE.smoke, life: 0.8, size: 0.9, grow: 2.6, alpha: 0.34, drag: 2 }); }
    if (this.down) { const w = seg(t, 0.6, 1.35); sq = Math.sin(seg(t, 0.5, 0.75) * Math.PI) * 0.14; rz = Math.sin(w * Math.PI * 8) * 0.09 * Math.sin(w * Math.PI); y = Math.abs(Math.sin(w * Math.PI * 4)) * 0.22 * (w < 1 ? 1 : 0); if (Math.random() < 0.3 && t < 1.4) this.burst(this.at((Math.random() - 0.5) * 4, 0.3, (Math.random() - 0.5) * 6), 1, 2, { colors: ['#ffe08a', '#5af0ff'], kind: SPRITE.star, life: 0.6, size: 0.4, glow: true, hdr: 3, up: 2 }); }
    if (t > 1.3 && !this.fired) { this.covered = true; this.fire(); this.covered = false; this.h.sfx('magic'); }
    if (up > 0) { y = inQuad(up) * 12 + outBack(seg(up, 0, 0.3)) * 0.9; rz = up * 0.9; if (up > 0.02 && this.hat.userData.boom !== 1) { this.hat.userData.boom = 1; const p = this.at(0, 1.2, 0); this.burst(p, 60, 9, { colors: ['#ffc23a', '#5af0ff', '#ff8af0', '#ffffff'], kind: SPRITE.star, life: 1.4, size: 0.42, gravity: 4, drag: 1.4, up: 4, spin: 6, hdr: 1.6 }); this.burst(p, 40, 12, { colors: ['#fff0c0', '#ffffff'], kind: SPRITE.spark, life: 0.7, size: 0.4, glow: true, hdr: 4, drag: 2 }); this.hero.kick({ hop: 5, press: -0.5 }); this.ring(13, '#5af0ff'); } }
    this.hat.position.set(0, y, up * -1.5); this.hat.rotation.set((1 - k) * 0.35 - up * 0.5, up * 2, rz); this.hat.scale.set(s * (1 + sq * 0.5), s * (1 - sq), s * (1 + sq * 0.5)); if (up >= 1) this.end();
  }
}

/** Голова льва поднимается позади, набирает воздух и рычит так, что машину уносит в тоннель скорости */
export class Lion extends Act {
  private head: THREE.Group; private jaw = lionJaw(); private mane = [lionMane(0), lionMane(1)]; private roar = 0; private waveT = 0; private bye = 0;
  constructor(h: Hub, o: Order, apply: () => void) { super(h, o, 'body', apply); this.head = this.group(lionHead(), this.jaw, ...this.mane) as THREE.Group; this.shot('stage', 4); h.sfx('whoosh', 0.6); }
  protected step(dt: number) {
    const t = this.t, up = outBack(seg(t, 0, 0.65), 1.4), air = smoothstep(0.7, 1.05, t) * (1 - smoothstep(1.05, 1.15, t)), on = t > 1.1 && !this.bye, z = this.car.L / 2 + 3.7; if (on && !this.roar) { this.roar = 0.001; this.fire(); this.h.sfx('roar'); this.shake(0.95); this.hit({ shove: 17, squash: 0.8, tilt: 0.5, hop: 4.5 }); this.celebrate(); }
    if (on) { this.roar += dt; this.waveT -= dt; if (this.roar < 1.5) { this.shake(dt * 1.5); if (this.waveT <= 0) { this.waveT = 0.13; this.h.wave(this.at(0.6, 2.7, z - 2.4).clone(), this.o.dir, 1.7, this.roar % 0.26 < 0.13 ? '#ffcf4a' : '#ff8a2a'); } const p = this.at((Math.random() - 0.5) * 2, 2.4 + (Math.random() - 0.5) * 1.6, z - 2.4); this.puff(p, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, -26, { life: 0.55, size: 0.5, color: Math.random() < 0.5 ? '#ffd98a' : '#ffffff', hdr: 2.4, glow: true, kind: SPRITE.spark, drag: 0.8 }); } }
    const open = on ? outBack(seg(this.roar, 0, 0.14)) * (1 - smoothstep(1.35, 1.7, this.roar)) : 0; if (this.roar > 1.9 && !this.bye) { this.bye = 0.001; this.burst(this.at(0, 3.2, z), 90, 9, { colors: ['#ffb52a', '#ff7a1a', '#fff0b0'], kind: SPRITE.star, life: 1.6, size: 0.5, gravity: 2, drag: 1.4, up: 3, spin: 5, hdr: 1.6 }); } if (this.bye) this.bye += dt;
    const shake = open * 0.07; this.head.position.set(-0.3 + (Math.random() - 0.5) * shake * 2, lerp(-4.5, 3.05, up) + air * 0.35, z + 2.5 * (1 - up) + air * 0.9 - open * 0.7 + (Math.random() - 0.5) * shake); this.head.rotation.set(air * 0.22 - open * 0.06, -0.72 * this.o.dir, (Math.random() - 0.5) * shake * 0.6); this.head.scale.setScalar(Math.max(0.001, 1.16 * (1 + air * 0.07 + open * 0.06) * (1 - inCubic(seg(this.bye, 0, 0.4)))));
    this.jaw.position.set(0, -0.62 - open * 0.42, 0.1); this.jaw.rotation.x = 0.62 * open; this.mane.forEach((m, i) => { m.rotation.z = Math.sin(t * 3 + i) * 0.04 + (Math.random() - 0.5) * shake; m.scale.setScalar(1 + open * (0.12 + i * 0.06) + Math.sin(t * (on ? 34 : 4) + i * 2) * 0.012); }); if (this.bye > 0.42) this.end();
  }
}

/** Вокруг машины складывается солнечная система, раскручивается и выстреливает ею в тоннель */
export class Planets extends Act {
  private list: Array<{ m: THREE.Mesh; o: THREE.Mesh; r: number; a: number; sp: number; tilt: number }> = []; private sys: THREE.Group; private fast = 0; private bye = 0; private a = 0;
  constructor(h: Hub, o: Order, apply: () => void) { super(h, o, 'body', apply, false); this.sys = this.group() as THREE.Group; [3.5, 4.4, 5.3, 2.9, 6.2].forEach((r, i) => { const g = new THREE.Group(), m = planet(i), q = orbit(); g.rotation.set(0.34 + (i % 3) * 0.16 - 0.1, 0, (i - 2) * 0.13); g.add(m, q); q.castShadow = false; this.sys.add(g); this.list.push({ m, o: q, r, a: i * 1.36, sp: 2.1 - r * 0.2, tilt: i }); }); this.shot('stage', 4); h.sfx('magic', 0.8); }
  protected step(dt: number) {
    const t = this.t, come = outCubic(seg(t, 0, 1)), squeeze = smoothstep(1.35, 1.72, t) * (1 - outBack(seg(t, 1.75, 2.15))), r = this.hero.ride; if (t > 1.75 && !this.fired) { this.fire(); this.h.sfx('giftBig'); this.shake(0.8); this.hero.kick({ shove: 14, squash: 0.8 }); const p = this.at(0, 1.4, 0).clone(); this.h.pow(p, 6, '#5af0ff'); this.ring(16, '#8a7aff', 1.1); this.burst(p, 130, 15, { colors: ['#8a7aff', '#5af0ff', '#ff8af0', '#ffffff'], kind: SPRITE.star, life: 2, size: 0.5, drag: 1.3, up: 3, spin: 5, hdr: 2, glow: true }); this.celebrate(); }
    this.fast = damp(this.fast, t < 1.1 ? 1 : t < 1.75 ? 4.2 : 1.7, 5, dt); this.a += dt * this.fast; const warping = this.h.w.fx.warp.visible; if (!this.bye && t > 3 && (!warping && Math.abs(this.h.pending) < 200 || t > 13)) this.bye = 0.001; if (this.bye) this.bye += dt; const out = inQuad(seg(this.bye, 0, 0.8)); r.y = (t < 1.75 ? smoothstep(0.3, 1.1, t) : 1 - smoothstep(1.75, 2.4, t)) * 0.9; r.pitch = Math.sin(t * 2.4) * 0.05 * (t < 1.75 ? 1 : 0);
    this.sys.position.y = 1.5; for (const p of this.list) { const q = p.r * (1 + (1 - come) * 2.6) * (1 - squeeze * 0.62) + out * 14, a = p.a + this.a * p.sp; p.m.position.set(Math.cos(a) * q * 0.8, 0, Math.sin(a) * q); p.m.rotation.y = this.a * 1.4 + p.tilt; p.m.scale.setScalar(Math.max(0.001, come * (1 - out))); p.o.scale.set(q * 0.8, 1, q); p.o.visible = come > 0.75 && out < 0.1; if (Math.random() < dt * 14) { p.m.getWorldPosition(P); this.puff(P, 0, 0, 0, { life: 0.7, size: 0.3, color: ['#ffd09a', '#6ac0ff', '#ff8a3a', '#dfe6f2', '#8affea'][p.tilt], hdr: 2.6, glow: true, kind: SPRITE.spark }); } } if (this.bye > 0.82) this.end();
  }
}
const P = new THREE.Vector3();

/** Флакон подлетает сзади и трижды пшикает: машина мчится в розовом облаке */
export class Perfume extends Act {
  private b: THREE.Group; private ball = bulb(); private puffs = 0; private press = 0;
  constructor(h: Hub, o: Order, apply: () => void) { super(h, o, 'air', apply, false); this.ball.position.set(0, -0.55, 1.5); this.b = this.group(bottle(), this.ball) as THREE.Group; this.b.scale.setScalar(1.25); this.shot('act', 2.8); h.sfx('whoosh', 0.4); }
  protected step(dt: number) {
    const t = this.t, k = outBack(seg(t, 0, 0.5), 1.2), leave = inCubic(seg(t, 1.95, 2.5)), z = this.car.L / 2 + 2.5; if (this.puffs < 3 && t > 0.62 + this.puffs * 0.42) { this.puffs++; this.press = 1; this.h.sfx('spray'); if (this.puffs === 1) { this.fire(); this.hero.perfume(20); } this.hero.kick({ shove: 4, squash: 0.2 }); const n = this.at(0.1, 3.05, z - 1.05).clone(); for (let i = 0; i < 34; i++) { const s = 7 + Math.random() * 9; this.puff(n, (Math.random() - 0.5) * 5, -2.2 + (Math.random() - 0.5) * 5, -s, { life: 0.9 + Math.random() * 0.7, size: 0.7, grow: 2.8, color: Math.random() < 0.4 ? '#ffc4e2' : '#ff6ab8', alpha: 0.5, kind: SPRITE.smoke, drag: 0.22, spin: 1 }); } for (let i = 0; i < 16; i++) this.puff(n, (Math.random() - 0.5) * 6, (Math.random() - 0.7) * 5, -8 - Math.random() * 8, { life: 0.8, size: 0.36, color: '#ffb3de', hdr: 3, glow: true, kind: SPRITE.star, drag: 0.2, spin: 4 }); }
    this.press = damp(this.press, 0, 7, dt); this.ball.scale.set(1 + this.press * 0.12, 1 + this.press * 0.12, 1 - this.press * 0.4); this.b.position.set(0.2, 3 + (1 - k) * 9 + Math.sin(t * 3) * 0.12 + leave * 10, z + (1 - k) * 4 + this.press * 0.35 + leave * 3); this.b.rotation.set(0.34 + this.press * 0.12 - leave * 0.6, 0, Math.sin(t * 2.4) * 0.05); if (leave >= 1) this.end();
  }
}

/** Огромный бумажный журавлик пролетает над дорогой и приводит за собой бурю */
export class Crane extends Act {
  private g: THREE.Group; private wings: THREE.Group[] = []; private bolt = false;
  constructor(h: Hub, o: Order, apply: () => void) { super(h, o, 'air', apply, false); this.g = this.group(craneBody()) as THREE.Group; for (const s of [1, -1]) { const w = new THREE.Group(), m = craneWing(); w.add(m); w.scale.x = s; w.position.set(s * 0.3, 0.4, 0); this.wings.push(w); this.g.add(w); } this.g.scale.setScalar(1.3); this.shot('stage', 3); h.sfx('whoosh', 0.6); }
  protected step(dt: number) {
    const t = this.t, k = seg(t, 0, 2.8), z = lerp(17, -20, k < 0.5 ? outCubic(k * 2) * 0.46 : 0.46 + inQuad((k - 0.5) * 2) * 0.54), f = Math.sin(t * 9); this.g.position.set(-1.2, 6.3 + f * 0.28 + Math.sin(k * Math.PI) * -0.7, z); this.g.rotation.set(-0.06 + Math.cos(t * 9) * 0.05, -0.55, 0.1); this.wings.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * (0.28 + f * 0.62))); if (Math.abs(Math.cos(t * 9)) < 0.1 && f > 0) this.h.sfx('whoosh', 0.35);
    if (Math.random() < dt * 34) this.puff(this.at(-1.2 + (Math.random() - 0.5) * 6, 5.6 + Math.random() * 2, z + 3), 0, 0, 7, { life: 1.4, size: 1.5, grow: 3, color: Math.random() < 0.5 ? '#5a6672' : '#8a97a4', alpha: 0.3, kind: SPRITE.smoke, drag: 0.8 }); if (k > 0.45 && !this.bolt) { this.bolt = true; this.fire(); this.h.w.env.strike(this.hero.pos, true); this.shake(0.4); } if (k >= 1) this.end();
  }
}

/** Две хлопушки по бокам от машины: дрожат и залпом выстреливают */
export class Poppers extends Act {
  private list = [popper(), popper()]; private ribbons: Array<{ m: THREE.Mesh; v: THREE.Vector3; w: number }> = [];
  constructor(h: Hub, o: Order, apply: () => void) { super(h, o, 'air', apply, false); this.add(...this.list); this.shot('act', 2.6); h.sfx('whoosh', 0.35); }
  protected step(dt: number) {
    const t = this.t, k = outBack(seg(t, 0, 0.4)), hold = seg(t, 0.4, 0.8), leave = inCubic(seg(t, 1.7, 2.2)); this.list.forEach((p, i) => { const d = i ? -1 : 1, kick = this.fired ? Math.exp(-(t - 0.8) * 7) : 0, sh = hold < 1 ? hold * 0.09 : 0; p.position.set(1.5 + (Math.random() - 0.5) * sh, lerp(-3.8, 0.75, k) - kick * 0.8 - leave * 5, d * (this.car.L / 2 + 1.5) + (Math.random() - 0.5) * sh); p.rotation.set(-d * 0.3, 0, 0.12); p.scale.set(1.05 + kick * 0.2, 1.05 - kick * 0.3 + hold * (this.fired ? 0 : 0.06), 1.05 + kick * 0.2); });
    if (t > 0.8 && !this.fired) { this.fire(); this.h.sfx('pop'); this.h.sfx('gift'); this.shake(0.35); this.hero.kick({ hop: 3.5 }); for (const d of [1, -1]) { const p = this.at(1.2, 3.8, d * (this.car.L / 2 + 0.6)).clone(); this.burst(p, 90, 8, { colors: PARTY, kind: SPRITE.confetti, life: 3, size: 0.34, gravity: 4.5, drag: 1.1, up: 10, spin: 9, hdr: 1.2 }); this.burst(p, 26, 11, { colors: ['#fff0c0', '#ffffff'], kind: SPRITE.spark, life: 0.6, size: 0.4, glow: true, hdr: 4, drag: 2, up: 6 }); for (let i = 0; i < 7; i++) this.ribbon(d, i); } }
    for (const r of this.ribbons) { r.v.y -= 9 * dt; r.v.multiplyScalar(Math.exp(-1.1 * dt)); r.m.position.addScaledVector(r.v, dt); r.m.rotation.y += r.w * dt; r.m.rotation.x += r.w * 0.4 * dt; r.m.scale.setScalar(Math.max(0.001, 1 - inQuad(seg(t, 1.8, 2.5)))); } if (t > 2.5) this.end();
  }
  private ribbon(d: number, i: number) { const m = new THREE.Mesh(RIBBONS[i % RIBBONS.length], toyMat); m.position.set(1.2, 4, d * (this.car.L / 2 + 0.6)); m.rotation.set(Math.random() * 6, Math.random() * 6, 0); m.frustumCulled = false; this.add(m); this.ribbons.push({ m, v: new THREE.Vector3((Math.random() - 0.35) * 6, 9 + Math.random() * 7, -d * (1 + Math.random() * 6) * (Math.random() < 0.25 ? -1 : 1)), w: 4 + Math.random() * 6 }); }
}
/** Завитки серпантина */
const RIBBONS = PARTY.map((c) => { const n = 46, p: number[] = [], col: number[] = [], fx: number[] = [], id: number[] = [], k = new THREE.Color(c); for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 7, y = (i / n) * 1.7 - 0.85; for (const s of [0, 0.15]) { p.push(Math.cos(a) * 0.24, y + s, Math.sin(a) * 0.24); col.push(k.r, k.g, k.b); fx.push(0, 0); } } for (let i = 0; i < n; i++) { const a = i * 2; id.push(a, a + 1, a + 2, a + 2, a + 1, a + 3, a, a + 2, a + 1, a + 2, a + 3, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aFx', new THREE.Float32BufferAttribute(fx, 2)); g.setIndex(id); const nr = p.map((v, i) => (i % 3 === 1 ? 0 : v / 0.24)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); return g; });

/** Денежная пушка осыпает дорогу купюрами */
export class Money extends Act {
  private gun = moneyGun(); private bills: THREE.InstancedMesh; private fly: Array<{ p: THREE.Vector3; v: THREE.Vector3; a: number; w: number; life: number }> = []; private next = 0.6; private kick = 0; private d = new THREE.Object3D();
  constructor(h: Hub, o: Order, apply: () => void) { super(h, o, 'air', apply, false); this.bills = this.keep(new THREE.InstancedMesh(BILL, toyMat, 40)); this.bills.count = 0; this.bills.frustumCulled = false; this.bills.castShadow = true; this.gun.scale.setScalar(1.35); this.add(this.gun, this.bills); this.shot('stage', 3.2); h.sfx('whoosh', 0.4); }
  protected step(dt: number) {
    const t = this.t, k = outBack(seg(t, 0, 0.5), 1.3), leave = inCubic(seg(t, 2.35, 2.85)), z = this.car.L / 2 + 3; if (t > 0.6 && !this.fired) { this.fire(); this.shake(0.25); } while (t > this.next && this.next < 2.25) { this.next += 0.06; this.kick = 1; if (Math.round(this.next / 0.06) % 3 === 0) this.h.sfx('cash', 0.5); if (this.fly.length >= 40) this.fly.shift(); this.fly.push({ p: new THREE.Vector3(0.1, 3.3, z - 2.5), v: new THREE.Vector3((Math.random() - 0.4) * 5, 4 + Math.random() * 4, -15 - Math.random() * 11), a: Math.random() * 6, w: (Math.random() - 0.5) * 14, life: 2.2 }); if (Math.random() < 0.5) this.puff(this.at(0.1, 3.3, z - 2.5), (Math.random() - 0.5) * 3, 4, -12, { life: 1, size: 0.3, color: '#ffcf4a', kind: SPRITE.coin, gravity: 8, spin: 8, hdr: 1.4 }); }
    this.kick = damp(this.kick, 0, 16, dt); this.gun.position.set(0.1, 2.15 + Math.sin(t * 3) * 0.1 + leave * 8, z + (1 - k) * 12 + this.kick * 0.28); this.gun.rotation.set(0.4 + this.kick * 0.07 + leave * 0.6, Math.sin(t * 5) * 0.06, 0); this.gun.visible = leave < 1;
    let n = 0; for (const b of this.fly) { b.life -= dt; if (b.life <= 0) continue; b.v.x *= Math.exp(-1.5 * dt); b.v.z *= Math.exp(-1.9 * dt); b.v.y = Math.max(b.v.y - 9 * dt, -2.6); b.p.addScaledVector(b.v, dt); b.p.x += Math.sin(b.a * 1.4) * 1.6 * dt; b.a += dt * 7; if (b.p.y < 0.1) b.p.y = 0.1; this.d.position.copy(b.p); this.d.rotation.set(Math.sin(b.a) * 0.9, b.w * 0.3 + b.a * 0.3, Math.cos(b.a * 0.8) * 0.8); this.d.scale.setScalar(Math.min(1, b.life * 3)); this.d.updateMatrix(); this.bills.setMatrixAt(n++, this.d.matrix); } this.bills.count = n; this.bills.instanceMatrix.needsUpdate = true; if (t > 3.6 || (leave >= 1 && !n)) this.end();
  }
}
const BILL = bill();

/** Материал воронки один на весь эфир: видеокарта готовит его заранее, при запуске игры */
export const swirlMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uNoise: U.uNoise, uT: { value: 0 }, uK: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D uNoise; uniform float uT, uK; varying vec2 vUv;
        void main(){ float r = length(vUv), a = atan(vUv.y, vUv.x); if (r > 1.0) discard; float tw = a - log(r + 0.03) * 2.6 + uT * 2.4; float arm = pow(0.5 + 0.5 * cos(tw * 2.0), 2.2); vec2 q = vec2(tw * 0.32, r * 1.6 - uT * 0.25); float n = texture2D(uNoise, q).r, n2 = texture2D(uNoise, q * 3.1 + 0.3).g; float body = arm * (0.35 + n * 1.3) * smoothstep(1.0, 0.45, r);
          float star = smoothstep(0.78, 0.9, n2) * smoothstep(1.0, 0.3, r) * 1.6; float core = exp(-r * r * 26.0) * 3.2 + exp(-r * 5.5) * 0.9; vec3 c = mix(vec3(0.16, 0.62, 1.0), vec3(0.78, 0.26, 1.0), smoothstep(0.15, 0.85, r + n * 0.25)); c = c * body * 1.9 + vec3(1.0, 0.9, 1.0) * star * (0.3 + arm) + vec3(1.0, 0.86, 0.96) * core; gl_FragColor = vec4(c * uK, 1.0); }` });
const DISC = new THREE.CircleGeometry(1, 72);
/** Над дорогой раскрывается спиральная галактика и засасывает машину */
export class Galaxy extends Act {
  private disc = new THREE.Mesh(DISC, swirlMat); private mat = swirlMat; private gone = 0;
  constructor(h: Hub, o: Order, apply: () => void) { super(h, o, 'body', apply, false); this.disc.renderOrder = 5; this.disc.frustumCulled = false; this.add(this.disc); this.shot('stage', 3); h.sfx('swirl'); }
  protected step(dt: number) {
    const t = this.t, open = outCubic(seg(t, 0, 0.8)), pull = inQuad(seg(t, 0.55, 1.45)), r = this.hero.ride; this.mat.uniforms.uT.value = t * (1 + pull * 0.6); if (t > 1.45 && !this.fired) { this.fire(); this.h.pow(this.at(0.5, 5.6, 0).clone(), 5, '#b07aff'); this.shake(0.6); this.burst(this.at(0, 5.6, 0), 80, 12, { colors: ['#b07aff', '#5ad8ff', '#ffffff'], kind: SPRITE.star, life: 1.5, size: 0.45, glow: true, hdr: 2.4, drag: 1.4, spin: 5 }); }
    if (this.fired) this.gone += dt; const back = seg(this.gone, 0.75, 1.1), out = seg(this.gone, 0.1, 0.9); this.disc.position.set(-0.8, lerp(6.4, 5.7, pull), 0); this.disc.rotation.set(0, 1.1, 0); this.disc.rotateX(-0.75); this.disc.scale.setScalar(Math.max(0.001, open * 5.8 * (1 + out * 1.4))); this.mat.uniforms.uK.value = open * (1 - out);
    const k = pull * (1 - back); r.y = k * 4.4; r.yaw = pull * Math.PI * 4 * (1 - back); r.roll = k * 0.5; r.scale = lerp(1, 0.3, k * k); if (!this.fired && Math.random() < dt * 90) { const a = Math.random() * 6.28, q = 3 + Math.random() * 4; this.puff(this.at(-0.8 + Math.cos(a) * q * 0.5, 6 + Math.sin(a) * q * 0.8, Math.cos(a) * q), -Math.sin(a) * 5, Math.cos(a) * 3, -Math.sin(a) * 6, { life: 0.6, size: 0.3, color: Math.random() < 0.5 ? '#b07aff' : '#5ad8ff', hdr: 3, glow: true, kind: SPRITE.spark }); } if (this.gone > 1.15) this.end();
  }
}

/** Посылка на парашюте: для дорогих подарков, которых ещё нет в списке */
export class Parcel extends Act {
  private d: GiftDrop; private rings = 0; private u = 0; private open = false;
  constructor(h: Hub, o: Order, apply: () => void) { super(h, o, 'top', apply, false); this.d = new GiftDrop(h.w, ['#d8392b', '#ffe08a'], (p) => this.pop(p), o.tier === 'large' ? 1 : o.tier === 'epic' ? 1.35 : 1.75); this.shot('stage', 2.4); h.sfx('gift'); }
  protected step(dt: number) { this.d.update(dt); if (!this.open) return; this.u += dt; const n = this.o.tier === 'large' ? 1 : 3; while (this.rings < n && this.u > this.rings * 0.17) { this.ring(10 + this.rings * 6, this.rings % 2 ? '#ffffff' : '#ffc23a'); this.rings++; } if (this.rings >= n) this.end(); }
  private pop(p: THREE.Vector3) { this.open = true; this.fire(); const n = this.o.tier === 'large' ? 90 : this.o.tier === 'epic' ? 150 : 230; this.burst(p, n, 9, { colors: GOLD, kind: SPRITE.coin, life: 2.4, size: 0.36, gravity: 6, drag: 0.9, up: 7, spin: 8, hdr: 1.2 }); this.burst(p, n * 0.5, 13, { colors: ['#ffe9a8', '#ffffff'], kind: SPRITE.spark, life: 1, size: 0.36, glow: true, hdr: 4, drag: 1.6, up: 3 }); this.burst(p, 14, 4, { colors: GOLD, kind: SPRITE.smoke, life: 0.9, size: 1.2, grow: 2.6, alpha: 0.4, drag: 2 }); this.hero.kick({ press: 0.8 }); this.shake(0.5); this.h.sfx('giftBig'); this.celebrate(); }
  end() { this.d.dispose(); super.end(); }
}
