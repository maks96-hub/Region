import * as THREE from 'three';
import type { GiftTier } from '../core/types';
import type { World } from '../engine/World';
import type { Sfx } from '../audio/AudioManager';
import { GiftDrop } from '../events/actors';
import { SPRITE } from './EffectsSystem';

interface Look { colors: string[]; kind: number; box: [string, string] }
/** Чем осыпает машину каждый подарок */
const LOOKS: Record<string, Look> = {
  rose: { colors: ['#e2263c', '#ff5a72', '#a8122a'], kind: SPRITE.petal, box: ['#c81e34', '#ffd9de'] }, thumb: { colors: ['#ffc23a', '#ffe08a'], kind: SPRITE.star, box: ['#2f7fc4', '#ffc23a'] }, donut: { colors: ['#ff8ac0', '#ffe27a', '#8ae0ff', '#ffffff'], kind: SPRITE.confetti, box: ['#ff7ab8', '#fff1c8'] },
  tiktok: { colors: ['#25f4ee', '#fe2c55', '#ffffff'], kind: SPRITE.confetti, box: ['#15181c', '#25f4ee'] }, toy: { colors: ['#ff9a3a', '#5ac8ff', '#ffe04a'], kind: SPRITE.confetti, box: ['#2f9d72', '#ffe04a'] }, crown: { colors: ['#ffcf4a', '#ffe9a8', '#ff9a2a'], kind: SPRITE.coin, box: ['#6a2f9d', '#ffcf4a'] },
  lion: { colors: ['#ffb52a', '#ff7a1a', '#fff0b0'], kind: SPRITE.coin, box: ['#b8381e', '#ffcf4a'] }, universe: { colors: ['#8a7aff', '#5af0ff', '#ff8af0', '#ffffff'], kind: SPRITE.star, box: ['#1b1f5c', '#5af0ff'] }, galaxy: { colors: ['#b07aff', '#5ad8ff', '#ffffff'], kind: SPRITE.star, box: ['#2a1b5c', '#ff8af0'] },
  confetti: { colors: ['#ff5a5a', '#ffd24a', '#5ae08a', '#5ab8ff', '#d07aff'], kind: SPRITE.confetti, box: ['#ff5a5a', '#ffd24a'] }, moneygun: { colors: ['#5ab06a', '#a8e0a0', '#ffcf4a'], kind: SPRITE.confetti, box: ['#2f7a45', '#e8f5d8'] },
};
const PLAIN: Look = { colors: ['#ffc23a', '#ffe9a8', '#ffffff'], kind: SPRITE.coin, box: ['#d8392b', '#ffe08a'] };
const V = new THREE.Vector3();

/** Зрелище вокруг подарка: от лепестков на капоте до посылки с парашютом и салюта */
export class GiftShow {
  private drops: Array<{ d: GiftDrop; run: () => void }> = [];
  constructor(private w: World, private o: { sfx: (n: Sfx, v?: number) => void; fireworks: (sec: number) => void; sky: (tier: GiftTier) => void }) {}

  /** apply выполняется в тот миг, когда подарок «сработал»: сразу или когда посылка коснётся крыши */
  show(icon: string, tier: GiftTier, meters: number, count: number, apply: () => void) {
    const look = LOOKS[icon] ?? PLAIN, big = tier === 'large' || tier === 'epic' || tier === 'legendary';
    if (!big || this.drops.length >= 3) { this.shower(look, tier, Math.min(4, count)); this.o.sfx(meters < 0 ? 'rewind' : tier === 'small' ? 'coin' : 'gift', tier === 'small' ? 0.8 : 1); apply(); return; }
    const size = tier === 'large' ? 1 : tier === 'epic' ? 1.35 : 1.75; this.w.director.lock('sky', 1.6); this.o.sfx('gift');
    const d = new GiftDrop(this.w, look.box, (p) => { this.open(look, tier, p); apply(); }, size); this.drops.push({ d, run: apply });
  }
  private shower(l: Look, tier: GiftTier, k: number) {
    const p = this.w.hero.worldPoint(0, 1.1, 0, V), m = tier === 'medium' ? 2 : 1, v = this.w.hero.frame, fx = Math.sin(v.heading), fz = -Math.cos(v.heading), sp = this.speed;
    this.w.fx.burst(p, 16 * m * k, 4.5 + m, { colors: l.colors, kind: l.kind, life: 1.5, size: l.kind === SPRITE.petal ? 0.26 : 0.3, gravity: l.kind === SPRITE.petal ? 2.2 : 6.5, drag: 1.1, up: 4.2, spin: 7, hdr: 1.15, vx: fx * sp, vz: fz * sp }); this.w.fx.burst(p, 8 * m, 6, { colors: l.colors, kind: SPRITE.spark, life: 0.6, size: 0.2, glow: true, hdr: 3, drag: 2, vx: fx * sp, vz: fz * sp }); if (m > 1) this.ring(l.colors[0], 7);
  }
  /** Скорость сцены: частицы должны лететь вместе с машиной, а не отставать на километр */
  speed = 0;
  private ring(c: string, r: number) { const p = this.w.hero.pos; this.w.fx.ring(V.set(p.x, p.y + 0.25, p.z), r, 0.9, c, 2.4); }
  private open(l: Look, tier: GiftTier, p: THREE.Vector3) {
    const n = tier === 'large' ? 90 : tier === 'epic' ? 150 : 230, f = this.w.hero.frame, vx = Math.sin(f.heading) * this.speed, vz = -Math.cos(f.heading) * this.speed;
    this.w.fx.burst(p, n, 9, { colors: l.colors, kind: l.kind, life: 2.4, size: 0.36, gravity: 6, drag: 0.9, up: 7, spin: 8, hdr: 1.2, vx, vz }); this.w.fx.burst(p, n * 0.5, 13, { colors: [...l.colors, '#ffffff'], kind: SPRITE.spark, life: 1, size: 0.36, glow: true, hdr: 4, drag: 1.6, up: 3, vx, vz }); this.w.fx.burst(p, 14, 4, { colors: l.colors, kind: SPRITE.smoke, life: 0.9, size: 1.2, grow: 2.6, alpha: 0.4, drag: 2, vx, vz });
    for (let i = 0; i < (tier === 'large' ? 1 : 3); i++) setTimeout(() => this.ring(l.colors[i % l.colors.length], 10 + i * 6), i * 170); this.w.director.hit(tier === 'large' ? 0.35 : 0.6); this.o.sfx('giftBig'); if (tier !== 'large') { this.o.fireworks(tier === 'epic' ? 5 : 14); this.o.sky(tier); }
  }
  update(dt: number) { for (const x of this.drops) x.d.update(dt); this.drops = this.drops.filter((x) => !x.d.done); }
  /** Закрываем вкладку или прыгаем: недолетевшие посылки срабатывают немедленно */
  flush() { const l = this.drops; this.drops = []; for (const x of l) { x.d.dispose(); x.run(); } }
}
