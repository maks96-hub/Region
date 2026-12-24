import * as THREE from 'three';
import type { AnimId, GiftTier } from '../core/types';
import type { World } from '../engine/World';
import type { Sfx } from '../audio/AudioManager';
import { toyMat } from '../engine/materials';
import { SPRITE } from './EffectsSystem';
import { seg, type Act, type Hub, type Order, type Slot } from './gifts/kit';
import { WARM } from './gifts/models';
import { Bear, Donut, Fist, Note, SpringBox, Thumb } from './gifts/push';
import { Cap, Crane, Crown, Galaxy, IceCream, Lion, Money, Parcel, Perfume, Planets, Poppers, swirlMat } from './gifts/stage';

interface Look { colors: string[]; kind: number }
/** Чем осыпает машину подарок, когда сцену показать негде: идёт прыжок или занята очередь */
const LOOKS: Record<string, Look> = {
  rose: { colors: ['#e2263c', '#ff5a72', '#a8122a'], kind: SPRITE.petal }, gg: { colors: ['#35e6f2', '#ff3d7f', '#ffffff'], kind: SPRITE.star }, thumb: { colors: ['#ffc23a', '#ffe08a'], kind: SPRITE.star }, donut: { colors: ['#ff8ac0', '#ffe27a', '#8ae0ff', '#ffffff'], kind: SPRITE.confetti },
  tiktok: { colors: ['#25f4ee', '#fe2c55', '#ffffff'], kind: SPRITE.confetti }, toy: { colors: ['#ff9a3a', '#5ac8ff', '#ffe04a'], kind: SPRITE.confetti }, crown: { colors: ['#ffcf4a', '#ffe9a8', '#ff9a2a'], kind: SPRITE.coin }, lion: { colors: ['#ffb52a', '#ff7a1a', '#fff0b0'], kind: SPRITE.star },
  universe: { colors: ['#8a7aff', '#5af0ff', '#ff8af0', '#ffffff'], kind: SPRITE.star }, galaxy: { colors: ['#b07aff', '#5ad8ff', '#ffffff'], kind: SPRITE.star }, confetti: { colors: ['#ff5a5a', '#ffd24a', '#5ae08a', '#5ab8ff', '#d07aff'], kind: SPRITE.confetti }, moneygun: { colors: ['#5ab06a', '#a8e0a0', '#ffcf4a'], kind: SPRITE.confetti },
  icecream: { colors: ['#ff9ec6', '#ffd0e4', '#fff0d6'], kind: SPRITE.soft }, perfume: { colors: ['#ff8ac6', '#ffd3ea'], kind: SPRITE.star },
};
const PLAIN: Look = { colors: ['#ffc23a', '#ffe9a8', '#ffffff'], kind: SPRITE.coin };

type Scene = Exclude<AnimId, 'sparkles'>;
const SCENES: Record<Scene, new (h: Hub, o: Order, apply: () => void) => Act> = { fist: Fist, thumb: Thumb, donut: Donut, note: Note, bear: Bear, crown: Crown, lion: Lion, planets: Planets, perfume: Perfume, icecream: IceCream, crane: Crane, cap: Cap, poppers: Poppers, moneygun: Money, galaxy: Galaxy, spring: SpringBox, parcel: Parcel };
/** Какое место возле машины занимает сцена. Удары сзади и спереди друг другу не мешают, а пончику нужна вся машина */
const PLACE: Record<Scene, Slot | 'side'> = { fist: 'side', thumb: 'side', note: 'side', bear: 'side', spring: 'side', donut: 'body', lion: 'body', planets: 'body', cap: 'body', galaxy: 'body', crown: 'top', icecream: 'top', parcel: 'top', perfume: 'air', crane: 'air', poppers: 'air', moneygun: 'air' };
const clash = (a: Slot, b: Slot) => a === b || (a === 'body' && b !== 'air') || (b === 'body' && a !== 'air');

export interface GiftView { anim: AnimId; icon: string; tier: GiftTier; meters: number; count: number }
interface Wait { anim: Scene; slot: Slot; o: Order; run: Array<() => void>; age: number; big: boolean }
const V = new THREE.Vector3();

/** Режиссёр подарков: ставит сцены в очередь, чтобы они не мешали друг другу, и не заставляет метры долго ждать */
export class GiftShow implements Hub {
  readonly group = new THREE.Group(); /** Скорость и остаток пути по подаркам: движок обновляет их каждый кадр */ speed = 0; pending = 0;
  private acts: Array<{ a: Act; anim: Scene; icon: string }> = []; private queue: Wait[] = []; private pows: Array<{ m: THREE.Group; off: THREE.Vector3; t: number; size: number }> = []; private waves: Array<{ m: THREE.Mesh; off: THREE.Vector3; t: number; size: number; dir: number }> = []; private warm = 0; private warmT = 1.5; private prime: THREE.Group | null = new THREE.Group(); private frames = 0;
  constructor(readonly w: World, private o: { sfx: (n: Sfx, v?: number) => void; fireworks: (sec: number) => void; sky: (tier: GiftTier) => void }) {
    w.scene.add(this.group); const star = (k: number) => { const s = new THREE.Shape(), n = 11; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, r = (i % 2 ? 0.56 : 0.86 + ((i * 7) % 5) * 0.05) * k; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(s); }, outer = star(1), inner = star(0.62), basic = (c: number, hdr: number) => { const m = new THREE.MeshBasicMaterial({ color: c, fog: false, side: THREE.DoubleSide }); m.color.multiplyScalar(hdr); return m; };
    for (let i = 0; i < 4; i++) { const g = new THREE.Group(), a = new THREE.Mesh(outer, basic(0xffffff, 1)), b = new THREE.Mesh(inner, basic(0xffffff, 2.2)); b.position.z = 0.04; b.rotation.z = 0.2; g.add(a, b); g.visible = false; this.group.add(g); this.pows.push({ m: g, off: new THREE.Vector3(), t: 1, size: 1 }); }
    const arc = new THREE.RingGeometry(0.9, 1, 40, 1, -0.8, 1.6); for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(arc, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })); m.visible = false; m.renderOrder = 6; this.group.add(m); this.waves.push({ m, off: new THREE.Vector3(), t: 1, size: 1, dir: 1 }); }
    // крошечные образцы новых материалов: видеокарта собирает их при запуске, а не на первом подарке
    const cube = new THREE.BoxGeometry(1, 1, 1); for (const [n, k] of [['color', 3], ['aFx', 2]] as const) cube.setAttribute(n, new THREE.Float32BufferAttribute(new Float32Array(24 * k), k)); for (const m of [toyMat, swirlMat]) { const x = new THREE.Mesh(cube, m); x.castShadow = true; x.frustumCulled = false; x.scale.setScalar(0.001); this.prime!.add(x); } this.group.add(this.prime!);
  }
  sfx(n: Sfx, v?: number) { this.o.sfx(n, v); }
  fireworks(sec: number) { this.o.fireworks(sec); }
  sky(t: GiftTier) { this.o.sky(t); }
  /** Машину сейчас не видно — менять её можно мгновенно */
  get covered() { return this.acts.some((x) => x.a.covered); }

  /** apply выполняется в тот миг, когда подарок «сработал»: кулак коснулся бампера, корона упала на крышу. stage = false — показывать сцену негде */
  show(g: GiftView, apply: () => void, stage = true) {
    const o: Order = { icon: g.icon, tier: g.tier, dir: g.meters < 0 ? -1 : 1, count: g.count, meters: g.meters }; if (!stage || g.anim === 'sparkles') { this.quick(o, apply); return; }
    const anim = g.anim, p = PLACE[anim], slot: Slot = p === 'side' ? (o.dir > 0 ? 'back' : 'front') : p, big = g.tier !== 'small' && g.tier !== 'medium', ahead = this.queue.some((q) => clash(q.slot, slot));
    const same = this.queue.find((q) => q.anim === anim && q.o.icon === o.icon && q.o.dir === o.dir); if (same) { same.o.count += o.count; same.o.meters += o.meters; same.run.push(apply); return; }
    if (!ahead) for (const x of this.acts) if (x.anim === anim && x.icon === o.icon && x.a.join(o, apply)) return;
    const busy = this.acts.filter((x) => clash(x.a.slot, slot)); if (!busy.length && !ahead) { this.start(anim, o, apply); return; }
    if (!big && busy.some((x) => x.a.long)) { this.quick(o, apply); return; }
    if (this.queue.length >= 4) { const i = this.queue.findLastIndex((q) => !q.big); if (!big || i < 0) { this.quick(o, apply); return; } const [q] = this.queue.splice(i, 1); this.quick(q.o, () => q.run.forEach((f) => f())); }
    const item: Wait = { anim, slot, o, run: [apply], age: 0, big }, i = big ? this.queue.findIndex((q) => !q.big) : -1; if (i >= 0) this.queue.splice(i, 0, item); else this.queue.push(item);
  }
  private start(anim: Scene, o: Order, apply: () => void) { this.acts.push({ a: new SCENES[anim](this, o, apply), anim, icon: o.icon }); }

  /** Короткий ответ на подарок: искры, лёгкий толчок и метры без ожидания */
  private quick(o: Order, apply: () => void) {
    const l = LOOKS[o.icon] ?? PLAIN, p = this.w.hero.worldPoint(0, 1.1, 0, V), m = o.tier === 'small' ? 1 : o.tier === 'medium' ? 2 : 4, k = Math.min(4, o.count), f = this.w.hero.frame, vx = Math.sin(f.heading) * this.speed, vz = -Math.cos(f.heading) * this.speed;
    this.w.fx.burst(p, 16 * m * k, 4.5 + m, { colors: l.colors, kind: l.kind, life: 1.5, size: 0.3, gravity: l.kind === SPRITE.petal ? 2.2 : 6.5, drag: 1.1, up: 4.2, spin: 7, hdr: 1.15, vx, vz }); this.w.fx.burst(p, 8 * m, 6, { colors: l.colors, kind: SPRITE.spark, life: 0.6, size: 0.2, glow: true, hdr: 3, drag: 2, vx, vz });
    if (o.meters) this.w.hero.kick({ shove: 7 * o.dir, squash: 0.35, tilt: 0.2 * o.dir }); this.sfx(o.tier === 'small' ? 'coin' : 'gift', 0.8); if (m === 4 && (o.tier === 'epic' || o.tier === 'legendary')) { this.fireworks(o.tier === 'epic' ? 5 : 14); this.sky(o.tier); } apply();
  }

  pow(p: THREE.Vector3, size: number, color: string) { const x = this.pows.reduce((a, b) => (b.t > a.t ? b : a)); x.t = 0; x.size = size; x.off.copy(p).sub(this.w.hero.pos); (x.m.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>).material.color.set(color).multiplyScalar(1.5); }
  wave(p: THREE.Vector3, dir: 1 | -1, size: number, color: string) { const x = this.waves.reduce((a, b) => (b.t > a.t ? b : a)); x.t = 0; x.size = size; x.dir = dir; x.off.copy(p).sub(this.w.hero.pos); (x.m.material as THREE.MeshBasicMaterial).color.set(color).multiplyScalar(2.2); }

  update(dt: number) {
    if (this.prime && ++this.frames > 4) { this.prime.removeFromParent(); (this.prime.children[0] as THREE.Mesh).geometry.dispose(); this.prime = null; } if (this.warm < WARM.length && (this.warmT -= dt) <= 0) { this.warmT = 0.12; WARM[this.warm++](); }
    for (const x of this.acts) x.a.tick(dt); if (this.acts.some((x) => x.a.done)) this.acts = this.acts.filter((x) => !x.a.done);
    // очередь: кто может встать на свободное место, не обгоняя соседа, тот и выходит
    for (let i = 0; i < this.queue.length; i++) { const q = this.queue[i], run = () => q.run.forEach((f) => f()); q.age += dt; const free = !this.acts.some((x) => clash(x.a.slot, q.slot)) && !this.queue.slice(0, i).some((p) => clash(p.slot, q.slot)); if (free) { this.queue.splice(i--, 1); this.start(q.anim, q.o, run); } else if (q.age > (q.big ? 14 : 3.5)) { this.queue.splice(i--, 1); this.quick(q.o, run); } }
    const h = this.w.hero; for (const x of this.pows) { x.m.visible = x.t < 1; if (x.t >= 1) continue; x.t += dt / 0.3; const k = x.t < 0.35 ? 1 - Math.pow(1 - x.t / 0.35, 3) : 1 - Math.pow(seg(x.t, 0.45, 1), 2); x.m.position.copy(h.pos).add(x.off); x.m.quaternion.copy(this.w.camera.quaternion).multiply(Q.setFromAxisAngle(Z, x.off.x * 9 + x.size)); x.m.scale.setScalar(Math.max(0.001, x.size * 0.5 * k)); }
    const f = h.frame; for (const x of this.waves) { x.m.visible = x.t < 1; if (x.t >= 1) continue; x.t += dt / 0.75; const q = x.t * 11 * x.dir; x.m.position.set(h.pos.x + x.off.x + Math.sin(f.heading) * q, h.pos.y + x.off.y, h.pos.z + x.off.z - Math.cos(f.heading) * q); x.m.rotation.set(0, -f.heading + (x.dir * Math.PI) / 2, 0); x.m.scale.setScalar(x.size * (0.5 + x.t * 1.5)); (x.m.material as THREE.MeshBasicMaterial).opacity = Math.min(1, x.t * 8) * (1 - x.t) * 0.9; }
  }
  /** Закрываем вкладку или начинаем путь заново: всё, что не успело сыграть, засчитывается немедленно */
  flush() { const a = this.acts, q = this.queue; this.acts = []; this.queue = []; for (const x of a) x.a.end(); for (const x of q) x.run.forEach((f) => f()); }
}
const Q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
