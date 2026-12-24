import type { ActiveEffect } from '../core/types';

export interface EffectSpec { id: string; label: string; tone: ActiveEffect['tone']; /** множитель скорости */ speed?: number; /** множители подарочных метров */ forward?: number; back?: number; onEnd?: () => void }
interface Live extends EffectSpec { until: number; total: number }

/** Временные бонусы и помехи. Одинаковые не множатся, а продлеваются */
export class Effects {
  private list: Live[] = [];
  add(spec: EffectSpec, seconds: number, now: number) {
    const e = this.list.find((x) => x.id === spec.id);
    if (e) { const end = e.onEnd; Object.assign(e, spec); e.onEnd = spec.onEnd ?? end; e.until = Math.min(Math.max(e.until, now) + seconds, now + 600); e.total = e.until - now; } else this.list.push({ ...spec, until: now + seconds, total: seconds });
  }
  remove(id: string) { const i = this.list.findIndex((x) => x.id === id); if (i >= 0) this.list.splice(i, 1)[0].onEnd?.(); }
  has(id: string) { return this.list.some((x) => x.id === id); }
  update(now: number) { for (let i = this.list.length - 1; i >= 0; i--) if (now >= this.list[i].until) this.list.splice(i, 1)[0].onEnd?.(); }
  clear() { const l = this.list; this.list = []; for (const e of l) e.onEnd?.(); }
  private mul(k: 'speed' | 'forward' | 'back') { return this.list.reduce((a, e) => a * (e[k] ?? 1), 1); }
  get speed() { return Math.min(6, Math.max(0.15, this.mul('speed'))); }
  /** Во сколько раз сейчас усиливаются метры от подарков (не больше ×6, чтобы бонусы не сломали игру) */
  factor(meters: number) { return Math.min(6, this.mul(meters >= 0 ? 'forward' : 'back')); }
  view(): ActiveEffect[] { return this.list.map(({ id, label, tone, until, total }) => ({ id, label, tone, until, total })); }
}
