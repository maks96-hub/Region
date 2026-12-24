import { clamp, hash2, noise2, smoothstep, TAU } from '../core/math';
import { GOAL, HOME_LENGTH } from '../config/route';
import type { LocationManager } from '../location/LocationManager';

export const CHUNK = 160;
export const STEP = 5;
export const ROWS = CHUNK / STEP;

export interface Feature { type: 'bridge' | 'tunnel'; from: number; to: number; mega: boolean; seed: number }

/** Геометрия оси дороги внутри одного чанка (координаты уже мировые) */
export interface PathChunk { idx: number; x: Float64Array; y: Float64Array; z: Float64Array; h: Float64Array; hs: Float64Array; half: Float64Array; base: Float64Array }
export interface Frame { x: number; y: number; z: number; heading: number; slope: number; curv: number; half: number }

const CELL = 2000;

/** Ось дороги как функция от пройденных метров: повороты, холмы, мосты и тоннели */
export class RoadPath {
  private cache = new Map<number, PathChunk>();
  private injected: Feature[] = [];
  private anchorDone = false;

  constructor(private loc: LocationManager) {}

  heading(s: number) {
    const c = this.loc.value(s, (b) => b.curve);
    return c * (0.5 * Math.sin((TAU * s) / 1700) + 0.26 * Math.sin((TAU * s) / 890 + 2) + 0.1 * Math.sin((TAU * s) / 470 + 0.7));
  }
  /** Сглаженное направление — по нему раскладывается дальний рельеф, чтобы он не складывался внутри поворотов */
  headingSoft(s: number) { return this.loc.value(s, (b) => b.curve) * 0.5 * Math.sin((TAU * s) / 1700); }

  baseLevel(s: number) { return this.loc.value(s, (b) => b.base); }
  elevation(s: number) {
    const hill = this.loc.value(s, (b) => b.hill);
    const w = 0.55 * Math.sin((TAU * s) / 1130 + 1.3) + 0.3 * Math.sin((TAU * s) / 610 + 4) + 0.15 * Math.sin((TAU * s) / 370 + 2);
    const settle = 1 - smoothstep(GOAL - 500, GOAL - 120, s);
    return this.baseLevel(s) + hill * w * settle + (noise2(s / 90, 7) - 0.5) * 0.9 * settle;
  }

  // ——— мосты и тоннели ———
  private cellFeature(cell: number): Feature | null {
    if (cell < 0) return null;
    const mid = cell * CELL + CELL / 2;
    if (mid < 900 || mid > GOAL - HOME_LENGTH) return null;
    const m = this.loc.mix(mid);
    if (m.t > 0.02 && m.t < 0.98) return null; // в зоне смены локации — только въездной знак
    const b = m.t < 0.5 ? m.a : m.b, r = hash2(cell, 911);
    const type = r < b.bridge ? 'bridge' : r < b.bridge + b.tunnel ? 'tunnel' : null;
    if (!type) return null;
    const mega = type === 'bridge' && hash2(cell, 77) > 0.8;
    const len = type === 'bridge' ? (mega ? 620 : 170 + hash2(cell, 5) * 170) : 200 + hash2(cell, 6) * 260;
    const from = Math.round((cell * CELL + 260 + hash2(cell, 8) * (CELL - len - 520)) / STEP) * STEP;
    return { type, from, to: from + Math.round(len / STEP) * STEP, mega, seed: cell };
  }
  featuresBetween(a: number, b: number): Feature[] {
    const list = this.injected.filter((f) => f.to > a && f.from < b);
    for (let c = Math.floor(a / CELL) - 1; c <= Math.floor(b / CELL); c++) {
      const f = this.cellFeature(c);
      if (f && f.to > a && f.from < b && !this.injected.some((i) => i.to > f.from - 200 && i.from < f.to + 200)) list.push(f);
    }
    return list;
  }
  featureAt(s: number, pad = 0) { return this.featuresBetween(s - pad, s + pad + 0.01)[0] ?? null; }
  /** Мегамост или длинный тоннель «из ниоткуда» — вызывается событиями */
  inject(type: Feature['type'], from: number, length: number) {
    const f = Math.ceil(from / STEP) * STEP, to = f + Math.round(length / STEP) * STEP;
    if (to > GOAL - HOME_LENGTH) return false;
    this.injected = this.injected.filter((i) => i.to < f - 300 || i.from > to + 300).slice(-5);
    this.injected.push({ type, from: f, to, mega: true, seed: f });
    return true;
  }
  clearInjected() { this.injected = []; }

  /** Глубина выреза долины под мостом: 0 — нет, 1 — дно */
  bridgeCut(s: number, list: Feature[]) {
    let v = 0;
    for (const f of list) if (f.type === 'bridge') v = Math.max(v, smoothstep(f.from, f.from + 55, s) * (1 - smoothstep(f.to - 55, f.to, s)));
    return v;
  }

  // ——— положение в мире ———
  private build(idx: number): PathChunk {
    const n = ROWS + 1, c: PathChunk = { idx, x: new Float64Array(n), y: new Float64Array(n), z: new Float64Array(n), h: new Float64Array(n), hs: new Float64Array(n), half: new Float64Array(n), base: new Float64Array(n) };
    for (let i = 0; i < n; i++) {
      const s = idx * CHUNK + i * STEP;
      c.h[i] = this.heading(s); c.hs[i] = this.headingSoft(s); c.y[i] = this.elevation(s);
      c.half[i] = this.loc.value(s, (b) => b.road.half); c.base[i] = this.baseLevel(s);
      if (i > 0) { const h = this.heading(s - STEP / 2); c.x[i] = c.x[i - 1] + Math.sin(h) * STEP; c.z[i] = c.z[i - 1] - Math.cos(h) * STEP; }
    }
    return c;
  }
  private place(c: PathChunk, dx: number, dz: number) { for (let i = 0; i <= ROWS; i++) { c.x[i] += dx; c.z[i] += dz; } }

  /** Возвращает чанк, пристыковывая его к уже построенным соседям */
  chunk(idx: number): PathChunk {
    const hit = this.cache.get(idx);
    if (hit) return hit;
    const c = this.build(idx);
    const prev = this.cache.get(idx - 1), next = this.cache.get(idx + 1);
    if (prev) this.place(c, prev.x[ROWS], prev.z[ROWS]);
    else if (next) this.place(c, next.x[0] - c.x[ROWS], next.z[0] - c.z[ROWS]);
    else if (this.anchorDone && this.cache.size) {
      // дыра в кэше: достраиваем цепочку от ближайшего известного чанка
      const keys = [...this.cache.keys()], near = keys.reduce((a, b) => (Math.abs(b - idx) < Math.abs(a - idx) ? b : a));
      for (let k = near + Math.sign(idx - near); k !== idx; k += Math.sign(idx - near)) this.chunk(k);
      return this.chunk(idx);
    }
    this.anchorDone = true;
    this.cache.set(idx, c);
    return c;
  }

  /** Телепорт: забываем старую цепочку, новый чанк встаёт в начало координат */
  reset() { this.cache.clear(); this.anchorDone = false; }
  /** Форма дороги впереди изменилась (новый биом или мост) */
  invalidateFrom(idx: number) { for (const k of [...this.cache.keys()]) if (k >= idx) this.cache.delete(k); }
  prune(min: number, max: number) { for (const k of [...this.cache.keys()]) if (k < min || k > max) this.cache.delete(k); }
  shift(dx: number, dz: number) { for (const c of this.cache.values()) this.place(c, dx, dz); }

  frame(s: number, out?: Frame): Frame {
    const idx = Math.floor(s / CHUNK), c = this.chunk(idx);
    const f = clamp((s - idx * CHUNK) / STEP, 0, ROWS - 1e-6), i = Math.floor(f), t = f - i;
    const o = out ?? ({} as Frame);
    o.x = c.x[i] + (c.x[i + 1] - c.x[i]) * t; o.y = c.y[i] + (c.y[i + 1] - c.y[i]) * t; o.z = c.z[i] + (c.z[i + 1] - c.z[i]) * t;
    o.heading = c.h[i] + (c.h[i + 1] - c.h[i]) * t;
    o.half = c.half[i] + (c.half[i + 1] - c.half[i]) * t;
    // уклон сглаживаем центральной разностью, чтобы кузов не дёргался на стыках сетки
    const a = this.elevation(s - 2.5), b = this.elevation(s + 2.5);
    o.slope = Math.atan2(b - a, 5);
    o.curv = (this.heading(s + 6) - this.heading(s - 6)) / 12;
    return o;
  }
}
