import { clamp, damp, easeInOut } from '../core/math';
import { GOAL } from '../config/route';

export type Phase = 'drive' | 'charge' | 'warp' | 'exit';
/** Короче — машина честно проезжает подарок сама, длиннее — ныряет в тоннель скорости */
export const WARP_FROM = 1500;
/** Минимальная дистанция до дома, на которой заканчивается любой прыжок: финиш зритель должен увидеть */
const WARP_STOP = 420;
const FINISH_DECEL = 7;

/**
 * Вся арифметика пути. Подарок не меняет счётчик рывком: метры копятся в pending,
 * а машина их физически отрабатывает. Сумма всегда сходится до сантиметра.
 */
export class Motion {
  distance = 0;
  /** Текущая скорость, м/с. Отрицательная — едем назад */
  v = 0;
  pending = 0;
  phase: Phase = 'drive';
  /** Прогресс текущей фазы 0..1 */
  t = 0;
  dir: 1 | -1 = 1;
  finished = false;
  /** Метр, дальше которого сейчас не проехать: стадо или завал. Подарки вперёд копятся и срабатывают, когда путь свободен */
  barrier: number | null = null;
  private from = 0; private to = 0; private span = 2;
  onPhase: ((p: Phase, dir: 1 | -1, target: number) => void) | null = null;

  constructor(distance = 0) { this.distance = distance; }

  /** Куда приедем, когда отработаем все подарки */
  get target() { return this.phase === 'warp' ? this.to + this.pending : this.distance + this.pending; }

  /** Добавляет метры и возвращает, сколько реально засчитано (за пределы 0…1 000 000 выйти нельзя) */
  add(m: number) {
    if (this.finished || !Number.isFinite(m)) return 0;
    const t = this.target, ok = clamp(t + m, 0, GOAL) - t; this.pending += ok; return ok;
  }
  set(distance: number) { this.distance = clamp(distance, 0, GOAL); this.pending = 0; this.v = 0; this.phase = 'drive'; this.t = 0; this.finished = false; }

  private go(p: Phase) { this.phase = p; this.t = 0; this.onPhase?.(p, this.dir, this.to); }

  /** @param cruise обычная скорость, м/с (0 — стоим) @param hold мир ещё строится, выходить из прыжка рано */
  step(dt: number, cruise: number, hold = false) {
    if (this.finished) { this.v = 0; return; }
    if (this.phase === 'charge') {
      this.t += dt / 1.15; this.v = damp(this.v, this.dir * 120, 1.7, dt); this.travel(this.v * dt, cruise);
      if (this.t >= 1) this.beginWarp();
      return;
    }
    if (this.phase === 'warp') {
      // во время прыжка могли прийти новые подарки — продлеваем его, а не дёргаем машину
      if (Math.abs(this.pending) > 1 && this.t < 0.7) { this.to = clamp(this.to + this.pending, 0, GOAL - WARP_STOP); this.pending = 0; this.dir = this.to >= this.from ? 1 : -1; this.onPhase?.('warp', this.dir, this.to); }
      this.t = Math.min(1, this.t + dt / this.span); this.distance = this.from + (this.to - this.from) * easeInOut(this.t); this.v = this.dir * 160;
      if (this.t >= 1 && !hold) { this.distance = this.to; this.v = this.dir > 0 ? 75 : -34; this.go('exit'); }
      return;
    }
    if (this.phase === 'exit') { this.t += dt / 0.9; if (this.t >= 1) this.phase = 'drive'; }
    if (this.phase === 'drive' && Math.abs(this.pending) >= WARP_FROM && !(this.barrier !== null && this.pending > 0) && GOAL - this.distance > WARP_STOP + 200) { this.dir = this.pending > 0 ? 1 : -1; this.to = this.target; this.go('charge'); return; }

    const p = this.pending, a = Math.abs(p); let want = cruise;
    if (a > 0.3) { const extra = clamp(a * 0.7, 2.5, 200); want = p > 0 ? cruise + extra : -extra; }
    const left = GOAL - this.distance; want = Math.min(want, Math.sqrt(2 * FINISH_DECEL * Math.max(0, left)) + 0.4);
    const gap = this.barrier !== null ? this.barrier - this.distance : Infinity, stop = gap < 700 && p >= 0;
    if (stop) want = gap <= 0.2 ? 0 : Math.min(want, Math.sqrt(2 * 8 * gap));
    this.v = damp(this.v, want, stop || (want < this.v && left < 900) ? 9 : p < 0 ? 3 : 2.3, dt);
    this.travel(this.v * dt, cruise);
    if (Math.abs(this.pending) <= 0.3 && this.v > 0) { this.distance = clamp(this.distance + this.pending, 0, GOAL); this.pending = 0; }
    if (this.distance >= GOAL - 0.6) { this.distance = GOAL; this.pending = 0; this.v = 0; this.finished = true; }
  }

  private beginWarp() {
    this.from = this.distance; this.to = clamp(this.distance + this.pending, 0, GOAL - WARP_STOP); this.pending = this.distance + this.pending - this.to; if (Math.abs(this.pending) < 1e-6) this.pending = 0;
    this.span = clamp(1.7 + Math.log10(Math.abs(this.to - this.from) / 1000 + 1) * 1.1, 2, 4.4); this.go('warp');
  }

  /** Движемся на dx; всё, что сверх обычного хода, списывается с подарков */
  private travel(dx: number, cruise: number) {
    const natural = this.v > 0 && this.pending >= 0 ? Math.min(dx, cruise * (this.v > 0 ? dx / this.v : 0)) : 0;
    let next = this.distance + dx;
    if (next < 0) { next = 0; this.v = 0; if (this.pending < 0) { this.pending = 0; this.distance = 0; return; } }
    if (this.pending !== 0 || dx < 0) this.pending -= dx - natural;
    this.distance = Math.min(next, GOAL);
  }
}
