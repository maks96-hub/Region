import * as THREE from 'three';
import type { GiftTier } from '../../core/types';
import type { World } from '../../engine/World';
import type { Sfx } from '../../audio/AudioManager';
import { clamp01 } from '../../core/math';
import type { Emit } from '../EffectsSystem';

/** Доля пути между моментами a и b */
export const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const inQuad = (k: number) => k * k;
export const inCubic = (k: number) => k * k * k;
export const outCubic = (k: number) => 1 - Math.pow(1 - k, 3);
export const outBack = (k: number, s = 1.9) => 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2);

/** Что сцены могут просить у игры */
export interface Hub {
  readonly w: World; readonly group: THREE.Group; /** скорость машины, м/с */ speed: number; /** сколько метров ей ещё ехать по подаркам */ pending: number;
  sfx(n: Sfx, v?: number): void; fireworks(sec: number): void; sky(tier: GiftTier): void;
  /** Комиксная вспышка удара */
  pow(p: THREE.Vector3, size: number, color: string): void;
  /** Дуга звуковой волны, бегущая вдоль дороги */
  wave(p: THREE.Vector3, dir: 1 | -1, size: number, color: string): void;
}
export interface Order { icon: string; tier: GiftTier; dir: 1 | -1; count: number; meters: number }
export type Slot = 'back' | 'front' | 'top' | 'body' | 'air';

const V = new THREE.Vector3(), SEAT = new THREE.Matrix4();

/**
 * Сцена подарка. Живёт в координатах машины: x — к зрителю, y — вверх, z — назад (на экране влево).
 * Для ударов спереди всё пространство развёрнуто, поэтому «назад» всегда там, откуда бьют.
 */
export abstract class Act {
  readonly root = new THREE.Group(); t = 0; done = false; /** Машину сейчас не видно: под куполом её можно подменить мгновенно */ covered = false;
  protected fired = false; private waits: Array<() => void>; private seats: THREE.Object3D[] = []; private own: Array<{ dispose(): void }> = [];
  constructor(protected h: Hub, protected o: Order, readonly slot: Slot, apply: () => void, private turn = true) { this.waits = [apply]; h.group.add(this.root); this.follow(); }

  protected abstract step(dt: number): void;
  protected get hero() { return this.h.w.hero; }
  protected get car() { return this.hero.car.spec; }
  private follow() {
    const { pos, frame, lift } = this.hero, d = this.turn ? this.o.dir : 1; this.root.position.set(pos.x, pos.y + lift, pos.z); this.root.rotation.set(0, 0, 0); this.root.rotateY(-frame.heading + (d < 0 ? Math.PI : 0)); this.root.rotateX(d * frame.slope); this.root.updateMatrix(); this.root.matrixWorld.copy(this.root.matrix);
    for (const o of this.seats) { o.matrix.copy(this.root.matrix).invert().multiply(SEAT.copy(this.hero.car.root.matrixWorld)); o.matrixWorldNeedsUpdate = true; }
  }
  tick(dt: number) { if (this.done) return; this.t += dt; this.follow(); this.step(dt); }

  /** Подарок сработал: метры начисляются именно в этот миг */
  protected fire() { this.fired = true; const l = this.waits; this.waits = []; for (const f of l) f(); }
  /** Такой же подарок пришёл, пока сцена идёт. true — сцена взяла его на себя */
  join(o: Order, apply: () => void): boolean { if (this.fired || o.dir !== this.o.dir) return false; this.o.count += o.count; this.waits.push(apply); return true; }
  protected later(apply: () => void) { this.waits.push(apply); }
  protected get waiting() { return this.waits.length > 0; }
  /** Сцена надолго заняла машину: мелкие подарки её не ждут */
  get long() { return false; }

  protected add(...m: THREE.Object3D[]) { this.root.add(...m); return m[0]; }
  protected group(...m: THREE.Object3D[]) { const g = new THREE.Group(); if (m.length) g.add(...m); this.root.add(g); return g; }
  /** Группа, приклеенная к кузову: повторяет прыжки, наклоны и сальто */
  protected seat() { const g = new THREE.Group(); g.matrixAutoUpdate = false; this.root.add(g); this.seats.push(g); this.follow(); return g; }
  protected keep<T extends { dispose(): void }>(x: T) { this.own.push(x); return x; }

  /** Где сейчас бампер, в который бьют */
  protected bumper() { return this.car.L / 2 - this.o.dir * this.hero.shove; }
  /** Точка сцены в мире */
  protected at(x: number, y: number, z: number, out = V) { return out.set(x, y, z).applyMatrix4(this.root.matrixWorld); }
  /** Частицы, которые летят вместе с машиной */
  protected burst(p: THREE.Vector3, n: number, speed: number, e: Partial<Emit> & { colors: string[]; up?: number }, drift = 1) { const f = this.hero.frame, s = this.h.speed * drift; this.h.w.fx.burst(p, n, speed, { ...e, vx: (e.vx ?? 0) + Math.sin(f.heading) * s, vz: (e.vz ?? 0) - Math.cos(f.heading) * s }); }
  /** Одна частица со скоростью в координатах сцены */
  protected puff(p: THREE.Vector3, vx: number, vy: number, vz: number, e: Partial<Emit>) { const f = this.hero.frame, d = this.turn ? this.o.dir : 1, s = Math.sin(f.heading), c = Math.cos(f.heading), sp = this.h.speed; this.h.w.fx.emit({ ...e, x: p.x, y: p.y, z: p.z, vx: d * (vx * c - vz * s) + s * sp, vy, vz: d * (vx * s + vz * c) - c * sp }); }
  protected ring(r: number, color: string, life = 0.9) { const p = this.hero.pos; this.h.w.fx.ring(V.set(p.x, p.y + 0.22, p.z), r, life, color, 2.4); }
  protected shot(s: 'act' | 'stage', sec: number) { this.h.w.director.act(s, sec); }
  protected shake(v: number) { this.h.w.director.hit(v); }
  /** Машину толкает туда, куда бьют */
  protected hit(o: { shove?: number; squash?: number; tilt?: number; hop?: number; flip?: number; press?: number }) { const d = this.o.dir; this.hero.kick({ ...o, shove: (o.shove ?? 0) * d, tilt: (o.tilt ?? 0) * d, flip: (o.flip ?? 0) * d }); }
  /** Салют и сияние за самые дорогие подарки */
  protected celebrate() { if (this.o.tier === 'epic' || this.o.tier === 'legendary') { this.h.fireworks(this.o.tier === 'epic' ? 5 : 14); this.h.sky(this.o.tier); } }

  /** Убрать со сцены. Недосработавший подарок засчитывается сразу */
  end() { if (this.waiting) this.fire(); this.done = true; if (this.slot === 'body') this.hero.relax(); this.root.removeFromParent(); for (const x of this.own) x.dispose(); this.own = []; }
}
