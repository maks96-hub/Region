import * as THREE from 'three';
import { BIOMES, SECRET_BIOMES, type Biome } from '../config/biomes';
import { BLEND, GOAL, ROUTE, type Segment } from '../config/route';
import type { BiomeId } from '../core/types';
import { smoothstep } from '../core/math';

/** Палитра биома, заранее переведённая в линейные цвета */
export interface Look {
  a: THREE.Color; b: THREE.Color; rock: THREE.Color; shoulder: THREE.Color; tone: THREE.Color;
  grassA: THREE.Color; grassB: THREE.Color; zenith: THREE.Color; horizon: THREE.Color; fog: THREE.Color; far: THREE.Color; ambient: THREE.Color;
}
const looks = {} as Record<BiomeId, Look>;
for (const b of Object.values(BIOMES)) {
  const c = (h: string) => new THREE.Color(h);
  looks[b.id] = {
    a: c(b.ground.a), b: c(b.ground.b), rock: c(b.ground.rock), shoulder: c(b.ground.shoulder), tone: c(b.road.tone),
    grassA: c(b.grass.a), grassB: c(b.grass.b), zenith: c(b.sky.zenith), horizon: c(b.sky.horizon), fog: c(b.sky.fog), far: c(b.horizon.color), ambient: c(b.ambientColor),
  };
}
export const lookOf = (id: BiomeId) => looks[id];

interface Piece extends Segment { blendIn: number; override: boolean }
export interface BiomeMix { a: Biome; b: Biome; t: number }

/**
 * Знает, какая локация на каком метре. Поверх основного маршрута умеет накладывать
 * временные участки: секретные локации и выбор стримера из панели.
 */
export class LocationManager {
  private pieces: Piece[] = [];
  private overrides: Array<Segment & { blendIn: number }> = [];

  constructor() { this.rebuild(); }

  private rebuild() {
    let list: Piece[] = ROUTE.map((s, i) => ({ ...s, blendIn: i === 0 ? 0 : BLEND, override: false }));
    for (const o of this.overrides) {
      const next: Piece[] = [];
      for (const p of list) {
        if (p.to <= o.from || p.from >= o.to) { next.push(p); continue; }
        if (p.from < o.from) next.push({ ...p, to: o.from });
        if (p.to > o.to) next.push({ ...p, from: o.to, blendIn: 240 });
      }
      next.push({ ...o, override: true });
      list = next.sort((a, b) => a.from - b.from);
    }
    this.pieces = list;
  }

  /** Подменяет локацию на отрезке. blendIn = 0 — мгновенно (переход скрыт порталом) */
  override(biome: BiomeId, from: number, length: number, blendIn: number) {
    const to = Math.min(from + length, GOAL - 200);
    if (to - from < 50) return;
    this.overrides = this.overrides.filter((o) => o.to < from || o.from > to).slice(-4);
    this.overrides.push({ from, to, biome, name: BIOMES[biome].names[0], blendIn });
    this.rebuild();
  }
  clearOverrides() { this.overrides = []; this.rebuild(); }

  private find(s: number) {
    let lo = 0, hi = this.pieces.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (this.pieces[m].from <= s) lo = m; else hi = m - 1; }
    return lo;
  }

  private _mix: BiomeMix = { a: BIOMES.countryside, b: BIOMES.countryside, t: 0 };
  /** Смесь двух соседних биомов в точке s (объект переиспользуется — не сохраняйте ссылку) */
  mix(s: number): BiomeMix {
    const i = this.find(s), p = this.pieces[i], next = this.pieces[i + 1], prev = this.pieces[i - 1], m = this._mix;
    m.a = m.b = BIOMES[p.biome]; m.t = 0;
    if (next && next.blendIn > 0 && s > next.from - next.blendIn / 2) {
      m.b = BIOMES[next.biome]; m.t = smoothstep(next.from - next.blendIn / 2, next.from + next.blendIn / 2, s);
    } else if (prev && p.blendIn > 0 && s < p.from + p.blendIn / 2) {
      m.a = BIOMES[prev.biome]; m.t = smoothstep(p.from - p.blendIn / 2, p.from + p.blendIn / 2, s);
    }
    return m;
  }

  value(s: number, f: (b: Biome) => number): number {
    const m = this.mix(s);
    return m.t === 0 ? f(m.a) : f(m.a) * (1 - m.t) + f(m.b) * m.t;
  }

  at(s: number) {
    const i = this.find(Math.max(0, s)), p = this.pieces[i], n = this.pieces[i + 1];
    return { biome: BIOMES[p.biome], name: p.name, from: p.from, to: p.to, next: n ? { name: n.name, biome: BIOMES[n.biome], at: n.from } : null };
  }

  /** Границы локаций на отрезке — там ставим въездной знак */
  gatesBetween(a: number, b: number) {
    return this.pieces.filter((p) => p.from > 0 && p.from >= a && p.from < b && p.blendIn > 0).map((p) => ({ s: p.from, name: p.name, biome: p.biome }));
  }

  randomSecret(): BiomeId { return SECRET_BIOMES[Math.floor(Math.random() * SECRET_BIOMES.length)]; }
}
