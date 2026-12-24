import * as THREE from 'three';
import { clamp, clamp01, fbm2, hash2, lerp, noise2, rng, smoothstep } from '../core/math';
import type { Biome, Scatter } from '../config/biomes';
import { GOAL } from '../config/route';
import { lookOf, type LocationManager } from '../location/LocationManager';
import { fmt } from '../core/math';
import { RELIEF } from './terrain';
import { CHUNK, ROWS, STEP, type Feature, type PathChunk, type RoadPath } from './RoadPath';
import { StructBuilder } from './StructBuilder';
import { signMesh } from './signs';

export const SIDE = 17;
export const COLS = SIDE * 2 - 1;
/** Последняя колонка сетки под крышей галереи с открытой стороны */
const EDGE = SIDE - 1 + 4;
const FAR_COLS = [14, 20, 28, 38, 52, 72, 100, 140, 200, 290, 430];
const NEAR_LIMIT = 60;

/** Сетка земли: смещения колонок от оси дороги */
function columnsFor(half: number, out: Float32Array) {
  const inner = [0, half * 0.7, half + 0.2, half + 0.9, half + 2.2, half + 4.6];
  for (let i = 0; i < SIDE; i++) {
    const v = i < 6 ? inner[i] : Math.max(FAR_COLS[i - 6], half + 4.6 + (i - 5) * 1.6);
    out[SIDE - 1 + i] = v; out[SIDE - 1 - i] = -v;
  }
}

const FOREGROUND = new Set(['flowers', 'hydrant', 'snowPole', 'mushroom']);
export interface Placement { p: string; m: number[]; tint: number[] }
export interface Buffers { terrain: THREE.BufferGeometry; road: THREE.BufferGeometry }

export function createBuffers(): Buffers {
  const attr = (g: THREE.BufferGeometry, name: string, count: number, size: number) => g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(count * size), size).setUsage(THREE.DynamicDrawUsage));
  const terrain = new THREE.BufferGeometry(), tn = (ROWS + 1) * COLS;
  for (const [n, s] of [['position', 3], ['normal', 3], ['color', 3], ['aGround', 3]] as const) attr(terrain, n, tn, s);
  terrain.setIndex(new THREE.BufferAttribute(new Uint16Array(ROWS * (COLS - 1) * 6), 1).setUsage(THREE.DynamicDrawUsage));
  terrain.boundingSphere = new THREE.Sphere();
  const road = new THREE.BufferGeometry(), rn = (ROWS + 1) * 7;
  for (const [n, s] of [['position', 3], ['normal', 3], ['aSurf', 4], ['aMeta', 4], ['aTone', 3], ['aEdge', 3]] as const) attr(road, n, rn, s);
  const ri: number[] = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < 6; c++) { const a = r * 7 + c, b = a + 7; ri.push(a, a + 1, b, a + 1, b + 1, b); }
  road.setIndex(ri); road.boundingSphere = new THREE.Sphere();
  return { terrain, road };
}

const c1 = new THREE.Color(), c2 = new THREE.Color(), WHITE = new THREE.Color('#f5f8fa'), WETSAND = new THREE.Color('#c9b07c'), SAND = new THREE.Color('#ecd8aa'), ROCK_D = new THREE.Color('#7e3a22'), ROCK_L = new THREE.Color('#dd9561'), PAVE = new THREE.Color('#77797c');

/** Строит один 160-метровый участок мира: землю, дорогу, сооружения и список объектов */
export class ChunkBuilder {
  private H = new Float32Array((ROWS + 3) * COLS);
  private U = new Float32Array((ROWS + 3) * COLS);

  constructor(private path: RoadPath, private loc: LocationManager) {}

  /**
   * Возвращает [высота насыпи, накрыта ли дорога]. Зритель смотрит на машину справа, поэтому
   * тоннели сделаны галереями: гора нависает слева и сверху, а правая стена открыта колоннадой.
   */
  private tunnelCover(s: number, u: number, half: number, list: Feature[]) {
    const au = Math.abs(u), open = u > half + 2.4;
    let h = 0, covered = false;
    for (const f of list) {
      if (f.type !== 'tunnel') continue;
      const inside = s > f.from && s < f.to;
      const edge = Math.min(s - f.from, f.to - s);
      if (inside) {
        covered = true; if (open) continue;
        const c = 11.6 + smoothstep(0, 70, edge) * (10 + noise2(s / 40, au / 40) * 16) * (1 - smoothstep(-30, half + 2, u));
        h = Math.max(h, c * (1 - smoothstep(50, 230, au) * 0.8));
      } else {
        if (u > 0) continue;
        const d = -edge, ramp = 1 - smoothstep(0, 130, d);
        h = Math.max(h, ramp * 15 * smoothstep(half + 2, half + 16, au) * (1 - smoothstep(60, 230, au) * 0.8));
      }
    }
    return [h, covered] as const;
  }

  /** Справа от дороги стоит камера: холмы и скалы там начинаются только за её спиной */
  private relief(b: Biome, s: number, u: number, au: number, road: number) { const v = RELIEF[b.id](s, u, au, b.id === 'coast' ? road : b.road.half); return u > 0 && v > 0 ? v * smoothstep(22, 90, u) : v; }

  terrain(idx: number, pc: PathChunk, buf: Buffers, feats: Feature[]) {
    const { H, U } = this, cols = new Float32Array(COLS);
    const pos = buf.terrain.attributes.position.array as Float32Array, nor = buf.terrain.attributes.normal.array as Float32Array;
    const colr = buf.terrain.attributes.color.array as Float32Array, gr = buf.terrain.attributes.aGround.array as Float32Array;
    const covered: boolean[] = [];
    let ymin = 1e9, ymax = -1e9;

    for (let r = -1; r <= ROWS + 1; r++) {
      const s = idx * CHUNK + r * STEP, road = this.path.elevation(s), base = this.path.baseLevel(s);
      const m = this.loc.mix(s), a = m.a, b = m.b, t = m.t, half = lerp(a.road.half, b.road.half, t);
      const cut = this.path.bridgeCut(s, feats), sea = (a.id === 'coast' ? 1 - t : 0) + (b.id === 'coast' ? t : 0), floor = lerp(1.6, -14, sea > 0 ? smoothstep(0, 0.5, sea) : 0);
      columnsFor(half, cols);
      covered[r + 1] = false;
      for (let c = 0; c < COLS; c++) {
        const u = cols[c], au = Math.abs(u), k = (r + 1) * COLS + c;
        const f = smoothstep(half + 1, half + 13, au);
        let rel = this.relief(a, s, u, au, road);
        if (t > 0) rel = lerp(rel, this.relief(b, s, u, au, road), t);
        const seaside = sea > 0 && u < 0 ? sea : 0;
        const follow = lerp(road, base, smoothstep(16, 170, au) * (1 - seaside));
        let y = follow + rel * f - (au < half ? 0.3 : 0.09 + 0.3 * smoothstep(half + 0.6, half + 5, au) * (1 - f));
        y = Math.max(y, floor);
        if (cut > 0) y = lerp(y, Math.min(y, -7 + noise2(s / 20, u / 20) * 3), cut);
        const [tc, cov] = this.tunnelCover(s, u, half, feats);
        if (tc > 0) y = cov ? (u > -half ? road + tc : Math.max(road + tc + (noise2(s / 13, u / 13) - 0.5) * 3, y)) : Math.max(y, road + tc);
        if (cov) covered[r + 1] = true;
        H[k] = y; U[k] = u;
      }
    }

    const ox = pc.x[0], oz = pc.z[0];
    for (let r = 0; r <= ROWS; r++) {
      const s = idx * CHUNK + r * STEP, m = this.loc.mix(s), a = m.a, b = m.b, t = m.t;
      const la = lookOf(a.id), lb = lookOf(b.id), half = pc.half[r], h = pc.h[r], hs = pc.hs[r];
      const nx = Math.cos(h), nz = Math.sin(h), fx = Math.cos(hs), fz = Math.sin(hs), tx = Math.sin(h), tz = -Math.cos(h);
      const bump = lerp(a.ground.bump, b.ground.bump, t);
      for (let c = 0; c < COLS; c++) {
        const k = (r + 1) * COLS + c, o = (r * COLS + c) * 3, u = U[k], au = Math.abs(u), y = H[k];
        const near = clamp(u, -NEAR_LIMIT, NEAR_LIMIT), far = u - near;
        pos[o] = pc.x[r] - ox + nx * near + fx * far; pos[o + 1] = y; pos[o + 2] = pc.z[r] - oz + nz * near + fz * far;
        ymin = Math.min(ymin, y); ymax = Math.max(ymax, y);
        const cv = covered[r + 1], cl = cv && c === EDGE + 1 ? c : Math.max(0, c - 1), cr = cv && c === EDGE ? c : Math.min(COLS - 1, c + 1);
        let du = (H[k - c + cr] - H[k - c + cl]) / (U[k - c + cr] - U[k - c + cl]);
        const ds = (H[k + COLS] - H[k - COLS]) / (2 * STEP);
        if (au < half + 1) du = 0;
        const il = 1 / Math.hypot(du, ds, 1);
        nor[o] = (-du * nx - ds * tx) * il; nor[o + 1] = il; nor[o + 2] = (-du * nz - ds * tz) * il;
        const steep = 1 - il;
        const pickA = this.color(a, la, s, u, au, y, steep, half, c1);
        if (t > 0) { const pickB = this.color(b, lb, s, u, au, y, steep, half, c2); const n = noise2(s / 26, u / 26) * 0.6 - 0.3; pickA.lerp(pickB, clamp01(t + n * (1 - Math.abs(t * 2 - 1)))); }
        colr[o] = pickA.r; colr[o + 1] = pickA.g; colr[o + 2] = pickA.b;
        gr[o] = u; gr[o + 1] = r * STEP; gr[o + 2] = bump;
      }
    }

    // индексы: у порталов тоннелей вырезаем проём
    const ix = buf.terrain.index!.array as Uint16Array; let q = 0;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS - 1; c++) {
      const a = r * COLS + c, b = a + 1, d = a + COLS, e = d + 1;
      const portal = covered[r + 1] !== covered[r + 2] && Math.max(Math.abs(c - (SIDE - 1)), Math.abs(c + 1 - (SIDE - 1))) <= 4;
      if (portal || (c === EDGE && (covered[r + 1] || covered[r + 2]))) { ix[q++] = ix[q++] = ix[q++] = ix[q++] = ix[q++] = ix[q++] = a; continue; }
      ix[q++] = a; ix[q++] = b; ix[q++] = d; ix[q++] = b; ix[q++] = e; ix[q++] = d;
    }
    for (const n of ['position', 'normal', 'color', 'aGround']) buf.terrain.attributes[n].needsUpdate = true;
    buf.terrain.index!.needsUpdate = true;
    const mid = ROWS >> 1;
    buf.terrain.boundingSphere!.center.set(pc.x[mid] - ox, (ymin + ymax) / 2, pc.z[mid] - oz);
    buf.terrain.boundingSphere!.radius = Math.hypot(450, (ymax - ymin) / 2, CHUNK / 2);
  }

  private color(b: Biome, l: ReturnType<typeof lookOf>, s: number, u: number, au: number, y: number, steep: number, half: number, out: THREE.Color) {
    const n = fbm2(s / 46, u / 46, 3);
    out.copy(l.a).lerp(l.b, smoothstep(0.32, 0.68, n));
    const rock = smoothstep(b.id === 'snow' ? 0.24 : 0.16, b.id === 'snow' ? 0.4 : 0.34, steep + (n - 0.5) * 0.14);
    switch (b.id) {
      case 'canyon': { // осадочные полосы по высоте
        const band = noise2(y / 3.1, 3) * 0.65 + noise2(y / 0.9 + s / 90, 9) * 0.35;
        c2w.copy(ROCK_D).lerp(ROCK_L, smoothstep(0.2, 0.8, band)); out.lerp(c2w, smoothstep(0.05, 0.22, steep) * 0.92); break;
      }
      case 'coast':
        if (u < 0) { out.lerp(SAND, smoothstep(9.5, 4.2, y + (n - 0.5) * 3)); out.lerp(WETSAND, smoothstep(1.4, 0.4, y)); }
        out.lerp(l.rock, rock * (u < 0 ? smoothstep(2.5, 5, y) : 1)); break;
      case 'mountains':
        out.lerp(l.rock, rock); out.lerp(WHITE, smoothstep(150, 200, y + n * 40) * (1 - rock * 0.55)); break;
      case 'megacity': out.lerp(PAVE, smoothstep(half + 0.5, half + 1, au) * (1 - smoothstep(half + 5.2, half + 5.8, au)) * 0.8); break;
      case 'future': out.lerp(l.rock, smoothstep(half + 0.5, half + 1, au) * (1 - smoothstep(half + 3.4, half + 4.2, au))); break;
      default: out.lerp(l.rock, rock);
    }
    if (b.id !== 'megacity' && b.id !== 'future') out.lerp(l.shoulder, (1 - smoothstep(half + 0.4, half + 2.6 + n * 2.4, au)) * 0.85);
    if (y < 0 && b.id !== 'underwater') out.lerp(WETSAND, smoothstep(0, -3, y) * 0.8);
    return out;
  }

  road(idx: number, pc: PathChunk, buf: Buffers) {
    const g = buf.road.attributes, P = g.position.array as Float32Array, N = g.normal.array as Float32Array, S = g.aSurf.array as Float32Array, M = g.aMeta.array as Float32Array, T = g.aTone.array as Float32Array, E = g.aEdge.array as Float32Array;
    const ox = pc.x[0], oz = pc.z[0];
    for (let r = 0; r <= ROWS; r++) {
      const s = idx * CHUNK + r * STEP, m = this.loc.mix(s), a = m.a, b = m.b, t = m.t, half = pc.half[r];
      const w = (k: string) => (a.road.surface === k ? 1 - t : 0) + (b.road.surface === k ? t : 0);
      const dirt = w('dirt'), cob = w('cobble'), glow = w('glow'), lines = lerp(a.road.lines, b.road.lines, t);
      c1.copy(lookOf(a.id).tone).lerp(lookOf(b.id).tone, t); c2.copy(lookOf(a.id).shoulder).lerp(lookOf(b.id).shoulder, t);
      const edgeA = (x: Biome) => (x.id === 'megacity' || x.id === 'future' ? 0.05 : x.id === 'home' || x.id === 'moon' ? 0.4 : x.id === 'snow' || x.id === 'desert' ? 1 : 0.8), edge = lerp(edgeA(a), edgeA(b), t);
      const nx = Math.cos(pc.h[r]), nz = Math.sin(pc.h[r]);
      const slope = r < ROWS ? pc.y[r + 1] - pc.y[r] : pc.y[r] - pc.y[r - 1], il = 1 / Math.hypot(slope, STEP);
      for (let c = 0; c < 7; c++) {
        const i = r * 7 + c, u = c === 0 ? -half - 0.3 : c === 6 ? half + 0.3 : (c - 3) * (half / 2);
        P[i * 3] = pc.x[r] - ox + nx * u; P[i * 3 + 1] = pc.y[r] - (c === 0 || c === 6 ? 0.5 : 0); P[i * 3 + 2] = pc.z[r] - oz + nz * u;
        N[i * 3] = -Math.sin(pc.h[r]) * slope * il; N[i * 3 + 1] = STEP * il; N[i * 3 + 2] = Math.cos(pc.h[r]) * slope * il;
        S[i * 4] = dirt; S[i * 4 + 1] = cob; S[i * 4 + 2] = glow; S[i * 4 + 3] = lines;
        M[i * 4] = u; M[i * 4 + 1] = r * STEP; M[i * 4 + 2] = half; M[i * 4 + 3] = edge;
        T[i * 3] = c1.r; T[i * 3 + 1] = c1.g; T[i * 3 + 2] = c1.b; E[i * 3] = c2.r; E[i * 3 + 1] = c2.g; E[i * 3 + 2] = c2.b;
      }
    }
    for (const n of ['position', 'normal', 'aSurf', 'aMeta', 'aTone', 'aEdge']) g[n].needsUpdate = true;
    const mid = ROWS >> 1; buf.road.boundingSphere!.center.set(pc.x[mid] - ox, pc.y[mid], pc.z[mid] - oz); buf.road.boundingSphere!.radius = CHUNK * 0.62;
  }

  /** Мосты, тоннели, отбойники, въездные знаки. Возвращает геометрию и текстурные знаки */
  structures(idx: number, pc: PathChunk, feats: Feature[]) {
    const ox = pc.x[0], oz = pc.z[0], s0 = idx * CHUNK, s1 = s0 + CHUNK;
    const at = (row: number, u: number, y: number): [number, number, number] => {
      const i = Math.min(ROWS - 1, Math.floor(row)), t = row - i, h = lerp(pc.h[i], pc.h[i + 1], t);
      return [lerp(pc.x[i], pc.x[i + 1], t) - ox + Math.cos(h) * u, lerp(pc.y[i], pc.y[i + 1], t) + y, lerp(pc.z[i], pc.z[i + 1], t) - oz + Math.sin(h) * u];
    };
    const g = new StructBuilder(at), signs: THREE.Mesh[] = [];
    const rowsOf = (a: number, b: number) => [clamp(Math.round((a - s0) / STEP), 0, ROWS), clamp(Math.round((b - s0) / STEP), 0, ROWS)] as const;
    const busy = (r: number) => { const s = s0 + r * STEP; return feats.some((f) => s >= f.from - 4 && s <= f.to + 4); };

    for (const f of feats) {
      const [r0, r1] = rowsOf(f.type === 'bridge' ? f.from - 10 : f.from, f.type === 'bridge' ? f.to + 10 : f.to);
      if (r1 <= r0) continue;
      const w = pc.half[r0];
      if (f.type === 'bridge') this.bridge(g, f, r0, r1, w, s0, pc); else this.tunnel(g, f, r0, r1, w, s0);
    }

    // Отбойник там, где он положен биому, и всегда — перед обрывом
    for (const side of [-1]) {
      const b = this.loc.mix(s0 + CHUNK / 2), bio = b.t < 0.5 ? b.a : b.b;
      if (hash2(idx, side + 40) >= bio.rail * 0.7 || s0 < 0 || s1 > GOAL) continue;
      let from = -1;
      for (let r = 0; r <= ROWS; r++) {
        const free = !busy(r) && r < ROWS;
        if (free && from < 0) from = r;
        if (!free && from >= 0) {
          const u = side * (pc.half[from] + 1.15), z = side * 0.06;
          if (r - from > 1) { g.sweep(from, r, [[u, 0.42], [u - z, 0.5], [u + z, 0.6], [u - z, 0.7], [u, 0.78], [u + z * 1.6, 0.6], [u, 0.42]], ['#b9bfc3', '#d3d8da', '#aab1b5', '#d9dddf', '#8f969a', '#8f969a']); for (let k = from; k <= r; k++) g.post(clamp(k, 0.1, ROWS - 0.1), u + side * 0.12, 0.1, 0.12, -0.5, 0.72, '#8d9599'); }
          from = -1;
        }
      }
    }

    // Светоотражающие столбики
    for (let r = 4; r < ROWS; r += 8) if (!busy(r)) for (const side of [-1, 1]) { const b = this.loc.mix(s0 + r * STEP).a; if (b.road.half < 6 && b.road.surface === 'asphalt' && s0 + r * STEP < GOAL) { const u = side * (pc.half[r] + 0.75); g.post(r, u, 0.1, 0.06, -0.3, 0.82, '#f2f0ea'); g.post(r, u, 0.11, 0.08, 0.58, 0.7, side > 0 ? '#ff5a2c' : '#ffffff', 0.7); } }

    // Щиты стоят слева за дорогой и повёрнуты к зрителю, а не к водителю
    const board = (s: number, kind: Parameters<typeof signMesh>[0], title: string, sub: string, w: number, h: number, arch: boolean) => {
      const row = clamp((s - s0) / STEP, 0.2, ROWS - 0.2), i = Math.floor(row), half = pc.half[i], e = half + 1.7, big = w > 5, u = -(half + (big ? 5.2 : 3.4)), y0 = big ? 2.3 : 1.5;
      const steel = kind === 'milestone' || kind === 'start' ? '#2a2f33' : '#9aa2a7';
      if (arch) { for (const k of [-1, 1]) g.post(row, k * e, 0.3, 0.3, -1, 8.4, steel); g.post(row, 0, e * 2 + 0.3, 0.3, 8.1, 8.4, steel); g.post(row, 0, e * 2 + 0.3, 0.3, 7.2, 7.35, steel); for (let k = -4; k <= 4; k++) g.post(row, (k / 4) * e * 0.96, 0.08, 0.08, 7.3, 8.15, steel); }
      for (const k of [-0.36, 0.36]) g.post(clamp(row + (k * w) / STEP, 0.1, ROWS - 0.1), u - 0.14, 0.14, 0.14, -1.6, y0 + h, steel);
      const m = signMesh(kind, title, sub, w, h), p = at(row, u, y0 + h / 2);
      m.position.set(...p); m.rotation.y = Math.PI / 2 - pc.h[i]; signs.push(m);
    };
    for (const gt of this.loc.gatesBetween(s0, s1)) if (!busy(clamp(Math.round((gt.s - s0) / STEP), 0, ROWS))) board(gt.s, 'location', gt.name, `до дома ${fmt((GOAL - gt.s) / 1000)} км`, 8.6, 2.7, false);
    for (let km = Math.ceil(s0 / 5000) * 5000; km < s1; km += 5000) {
      if (km <= 0 || km >= GOAL) continue;
      if (km % 100_000 === 0) { if (!busy((km - s0) / STEP)) board(km, 'milestone', `${fmt(km)} м`, `осталось ${fmt(GOAL - km)}`, 9.4, 2.8, true); }
      else if (!busy((km - s0) / STEP)) board(km, 'distance', `ДОМ ${fmt((GOAL - km) / 1000)}`, '', 3.8, 1.2, false);
    }
    if (idx === 0) board(70, 'start', 'ДО ДОМА 1 000 000 м', 'ROAD TO HOME', 9.4, 2.8, true);
    if (GOAL - 40 >= s0 && GOAL - 40 < s1) board(GOAL - 40, 'home', 'ДОБРО ПОЖАЛОВАТЬ ДОМОЙ', '1 000 000 м позади', 9.4, 2.8, true);
    return { geo: g.empty ? null : g.build(), signs };
  }

  private bridge(g: StructBuilder, f: Feature, r0: number, r1: number, w: number, s0: number, pc: PathChunk) {
    const e = w + 0.3, o = w + 1.5, stone = f.seed % 3 === 0 && !f.mega, main = f.mega ? '#c9452c' : stone ? '#a89b86' : '#b7bbbd', dark = stone ? '#8f836f' : '#8f9598', len = f.to - f.from;
    g.sweep(r0, r1, [[-e, 0], [-e, 0.3], [-o, 0.3], [-o, -1.4], [-w * 0.55, -2.7], [w * 0.55, -2.7], [o, -1.4], [o, 0.3], [e, 0.3], [e, 0]], ['#c9ccca', '#c9ccca', main, dark, dark, dark, main, '#c9ccca', '#c9ccca']);
    for (const k of [-1, 1]) {
      const rail = k > 0 ? 0.42 : 1.15; // со стороны зрителя перила низкие, чтобы не закрывать колёса
      if (stone) g.sweep(r0, r1, [[k * o, 0.3], [k * o, rail], [k * (o - 0.35), rail], [k * (o - 0.35), 0.3]], ['#a89b86', '#bfb39d', '#a89b86']);
      else { for (const y of k > 0 ? [0.5] : [0.75, 1.15]) g.sweep(r0, r1, [[k * (o - 0.1), y], [k * (o - 0.1), y + 0.09], [k * (o - 0.2), y + 0.09], [k * (o - 0.2), y]], main); for (let r = r0; r <= r1; r++) g.post(clamp(r, 0.05, ROWS - 0.05), k * (o - 0.15), 0.12, 0.12, 0.3, k > 0 ? 0.56 : 1.2, main); }
    }
    const rs = (s: number) => (s - s0) / STEP;
    if (f.mega) { // подвесной: пилоны, несущий трос и подвески
      const p1 = f.from + len * 0.22, p2 = f.to - len * 0.22, top = 62;
      const cable = (row: number) => { const s = s0 + row * STEP; if (s < p1) return lerp(1.2, top, Math.pow(clamp01((s - f.from) / (p1 - f.from)), 1.35)); if (s > p2) return lerp(1.2, top, Math.pow(clamp01((f.to - s) / (f.to - p2)), 1.35)); const t = ((s - p1) / (p2 - p1)) * 2 - 1; return 5 + (top - 5) * t * t; };
      const c0 = Math.max(r0, Math.ceil(rs(f.from))), c1r = Math.min(r1, Math.floor(rs(f.to)));
      for (const k of [-1, 1]) {
        const u = k * (o + 0.9);
        if (c1r > c0) { g.sweep(c0, c1r, [[u - 0.28, 0], [u, 0.28], [u + 0.28, 0], [u, -0.28], [u - 0.28, 0]], '#b23a24', { y: cable }); for (let r = c0; r <= c1r; r += 2) if (cable(r) > 3) g.post(clamp(r, 0.05, ROWS - 0.05), u, 0.09, 0.09, 0, cable(r), '#d8d4cc'); }
        for (const p of [p1, p2]) { const r = rs(p); if (r >= 0.4 && r <= ROWS - 0.4) { const i = Math.floor(r); g.post(r, u, 2.2, 3.4, -pc.y[i] - 8, top + 3, '#c9452c', 0, -k * 0.6); if (k > 0) for (const y of [16, 34, 52, top]) g.post(r, 0, (o + 0.6) * 2, 1.6, y, y + 2.6, '#b83d26'); g.post(r, u - k * 0.6, 0.8, 0.8, top + 3, top + 4, '#ff3a2c', 1.8); } }
      }
    } else if (stone) { // каменный виадук
      for (let s = f.from + 30; s < f.to - 20; s += 25) { const r = rs(s); if (r > 0.3 && r < ROWS - 0.3) { const y = pc.y[Math.floor(r)]; g.post(r, 0, o * 1.9, 4.2, -y - 8, -2.3, '#9d917d'); g.post(r, 0, o * 2, 7, -5, -2.4, '#a89b86'); g.post(r, 0, o * 2, 11, -3.6, -2.4, '#b3a690'); } }
    } else {
      for (let s = f.from + 40; s < f.to - 25; s += 40) { const r = rs(s); if (r > 0.3 && r < ROWS - 0.3) { const y = pc.y[Math.floor(r)]; for (const k of [-1, 1]) g.post(r, k * w * 0.5, 1.5, 1.7, -y - 8, -2.5, '#a9adae'); g.post(r, 0, w * 1.7, 2.2, -3.6, -2.4, '#9fa4a6'); } }
      if (f.seed % 3 === 1) { // арка над полотном
        const arch = (row: number) => { const t = clamp01((s0 + row * STEP - f.from) / len); return 4 * t * (1 - t) * Math.min(30, len * 0.13); }, a = Math.max(r0, Math.ceil(rs(f.from))), b = Math.min(r1, Math.floor(rs(f.to)));
        if (b > a) for (const k of [-1, 1]) { const u = k * (o + 0.45); g.sweep(a, b, [[u - 0.4, 0], [u - 0.4, 1], [u + 0.4, 1], [u + 0.4, 0], [u - 0.4, 0]], '#e8ebec', { y: arch }); for (let r = a; r <= b; r += 2) if (arch(r) > 2) { g.post(clamp(r, 0.05, ROWS - 0.05), u, 0.14, 0.14, 0, arch(r), '#dfe3e4'); if (k > 0 && arch(r) > 7 && r % 4 === 0) g.post(clamp(r, 0.05, ROWS - 0.05), 0, (o + 0.45) * 2, 0.5, arch(r), arch(r) + 0.6, '#e8ebec'); } }
      }
    }
  }

  private tunnel(g: StructBuilder, f: Feature, r0: number, r1: number, w: number, s0: number) {
    const R = w + 1.7, wall = 2.6, top = 5.7, arc = (a: number): [number, number] => [Math.cos(a) * R, wall + Math.sin(a) * R * 0.82], A0 = Math.PI * 0.32;
    // свод: левая стена, арка и плоский карниз над открытой стороной
    const prof: Array<[number, number]> = [[-w - 0.25, -0.2], [-w - 0.25, 0.28], [-R, 0.28], [-R, 1.3], [-R, wall]], cs = ['#8d8a82', '#a7a399', '#d8d3c4', '#c9b98f'];
    for (let i = 1; i <= 9; i++) { prof.push(arc(lerp(Math.PI, A0, i / 9))); cs.push('#9a958b'); }
    prof.push([R + 0.3, top], [R + 1.25, top], [R + 1.25, top + 0.9], [R + 1.1, top + 0.95], [R + 1.1, 12.3], [R + 0.2, 12.7]); cs.push('#a7a399', '#c4beb0', '#d6d0c2', '#c4beb0', '#a2988a', '#c4beb0');
    g.sweep(r0, r1, prof, cs);
    g.sweep(r0, r1, [[w + 0.25, -0.2], [w + 0.25, 0.28], [R + 1.2, 0.28], [R + 1.2, -1.2]], ['#8d8a82', '#a7a399', '#8f887b']);
    for (let r = r0; r < r1; r++) { g.post(clamp(r + 0.5, 0.3, ROWS - 0.3), -R * 0.6, 0.4, 2.6, wall + R * 0.6, wall + R * 0.6 + 0.12, '#ffd9a0', 1.9); g.post(clamp(r + 0.5, 0.3, ROWS - 0.3), R - 0.3, 0.3, 2.6, top + 0.02, top + 0.14, '#ffd9a0', 1.9); }
    for (let r = r0 + (r0 % 2); r <= r1; r += 2) { const q = clamp(r, 0.1, ROWS - 0.1); g.post(q, R + 0.8, 0.8, 0.75, -1.2, top, '#b9b2a3'); g.post(q, R + 0.8, 1, 1, -1.2, 0.75, '#a2988a'); g.post(q, R + 0.8, 1, 1, top - 0.45, top + 0.02, '#cdc6b6'); }
    for (const [s, dir] of [[f.from, 1], [f.to, -1]] as const) {
      const row = (s - s0) / STEP; if (row < 0 || row > ROWS || (row === ROWS && dir > 0) || (row === 0 && dir < 0)) continue;
      const pt = (r: number, v: [number, number]) => g.place(r, v[0], v[1]);
      const near = clamp(row + dir * 0.06, 0, ROWS), back = clamp(row + dir * 0.5, 0, ROWS), W = R + 6.5, T = 12.8, X = R + 1.3; // портал из камня
      const A = Array.from({ length: 21 }, (_, i) => (i < 4 ? [R + 0.35, lerp(-0.6, top, i / 3)] : i < 7 ? [lerp(R + 0.35, arc(A0)[0], (i - 3) / 3), lerp(top, arc(A0)[1], (i - 3) / 3)] : i === 20 ? [-R, -0.6] : arc(lerp(A0, Math.PI, (i - 6) / 13)))) as Array<[number, number]>;
      const B = A.map(([u], i) => (i < 4 ? [X, lerp(-1.6, 8, i / 3)] : i === 4 ? [X, T] : i === 20 ? [-W, -1.6] : [clamp(u * 2.2, -W, X), i > 16 ? lerp(-1.6, T, (20 - i) / 4) : T])) as Array<[number, number]>;
      for (let i = 0; i < 20; i++) {
        g.quad(pt(near, A[i]), pt(near, B[i]), pt(near, B[i + 1]), pt(near, A[i + 1]), i % 2 ? '#a79d8b' : '#b5ab99');
        g.quad(pt(near, A[i]), pt(near, A[i + 1]), pt(back, A[i + 1]), pt(back, A[i]), '#8b8272');
      }
      g.post(clamp(near, 0.12, ROWS - 0.12), (X - W) / 2, X + W + 0.4, 1.3, T - 0.1, T + 0.8, '#c4baa6'); g.post(clamp(near, 0.12, ROWS - 0.12), R + 0.85, 1.1, 1.3, -1.6, T, '#b5ab99');
    }
  }

  /** Высота земли по уже рассчитанной сетке чанка */
  static sample(pos: Float32Array, us: Float32Array, row: number, u: number) {
    const r = clamp(row, 0, ROWS - 1e-4), i = Math.floor(r), t = r - i;
    let c = 0; while (c < COLS - 2 && us[c + 1] < u) c++;
    const k = clamp01((u - us[c]) / (us[c + 1] - us[c] || 1)), y = (rr: number, cc: number) => pos[(rr * COLS + cc) * 3 + 1];
    return lerp(lerp(y(i, c), y(i, c + 1), k), lerp(y(i + 1, c), y(i + 1, c + 1), k), t);
  }

  /** Расставляет объекты: каждое правило биома даёт список матриц для инстансинга */
  scatter(idx: number, pc: PathChunk, terrainPos: Float32Array, feats: Feature[], density: number): Map<string, Placement> {
    const out = new Map<string, Placement>(), s0 = idx * CHUNK, us = new Float32Array(COLS), ox = pc.x[0], oz = pc.z[0];
    const biomes = new Set<Biome>();
    for (const q of [0, 0.5, 1]) { const m = this.loc.mix(s0 + CHUNK * q); biomes.add(m.a).add(m.b); }
    let salt = 0;
    for (const b of biomes) for (const rule of b.flora) {
      const r = rng(idx * 7919 + ++salt * 104729 + rule.p.length * 31);
      if (rule.every) {
        for (let s = Math.ceil(s0 / rule.every) * rule.every; s < s0 + CHUNK; s += rule.every) {
          for (const side of rule.side ? [rule.side] : rule.u[1] === 0 ? [1] : [-1, 1]) if (!rule.chance || r() < rule.chance) this.put(out, b, rule, s, side * lerp(rule.u[0], rule.u[1], r()), side, r, pc, terrainPos, us, feats, ox, oz, s0);
        }
        continue;
      }
      const want = rule.d * (CHUNK / 100) * (rule.d > 8 ? density : 1), k = rule.cluster ?? 0, tries = Math.floor(want * (1 + k)) + (r() < (want * (1 + k)) % 1 ? 1 : 0);
      for (let i = 0; i < tries; i++) {
        const s = s0 + r() * CHUNK, side = rule.side ?? (r() < 0.68 ? -1 : 1), q = r(), au = lerp(rule.u[0], rule.u[1], q * q * 0.6 + q * 0.4), keep = r();
        if (k > 0 && keep * (1 + k) > 1 + k * (noise2(s / 38 + rule.p.length * 9, (side * au) / 38) * 3.2 - 1.6)) continue;
        this.put(out, b, rule, s, side * au, side, r, pc, terrainPos, us, feats, ox, oz, s0);
      }
    }
    return out;
  }

  private put(out: Map<string, Placement>, b: Biome, rule: Scatter, s: number, u: number, side: number, r: () => number, pc: PathChunk, tp: Float32Array, us: Float32Array, feats: Feature[], ox: number, oz: number, s0: number) {
    // в переходной зоне объекты двух биомов перемешиваются пропорционально смеси
    const m = this.loc.mix(s), share = (m.a === b ? 1 - m.t : 0) + (m.b === b ? m.t : 0);
    const r1 = r(), r2 = r(), r3 = r(), r4 = r();
    if (r1 > share * 1.02 || s < -40) return;
    const row = (s - s0) / STEP, i = Math.min(ROWS - 1, Math.floor(row)), t = row - i, half = pc.half[i], au = Math.abs(u), overRoad = rule.u[1] === 0;
    if (!overRoad && au < half + 0.6) return;
    // коридор между камерой и машиной: только низкое и тонкое, что красиво мелькает на переднем плане
    if (side > 0 && !overRoad && au < 30 && !FOREGROUND.has(rule.p)) return;
    if (Math.abs(s - GOAL - 1) < 19 && u < 0 && au < 44) return; if (Math.abs(s - GOAL) < 34 && u > 0 && au < 24 && rule.p !== 'flowers') return; // у финиша площадка для настоящего дома
    if (s < 130 && au < 20 && rule.p !== 'flowers' && rule.p !== 'fence') return;
    for (const f of feats) {
      if (s > f.from - 14 && s < f.to + 14) { if (overRoad || (f.type === 'bridge' && !rule.water) || (f.type === 'tunnel' && au < 34)) return; }
    }
    columnsFor(half, us);
    let y = overRoad ? lerp(pc.y[i], pc.y[i + 1], t) : ChunkBuilder.sample(tp, us, row, u);
    if (rule.water) { if (y > -1.4) return; y = 0; } else if (y < 0.7 && !overRoad) return;
    y -= rule.sink ?? 0;
    const h = lerp(pc.h[i], pc.h[i + 1], t), hs = lerp(pc.hs[i], pc.hs[i + 1], t), near = clamp(u, -NEAR_LIMIT, NEAR_LIMIT), far = u - near;
    const x = lerp(pc.x[i], pc.x[i + 1], t) - ox + Math.cos(h) * near + Math.cos(hs) * far, z = lerp(pc.z[i], pc.z[i + 1], t) - oz + Math.sin(h) * near + Math.sin(hs) * far;
    const scale = rule.s ? lerp(rule.s[0], rule.s[1], r2) : 1;
    // «road»: лицом (+Z модели) к дороге; «along»: осью вдоль дороги
    let yaw = rule.align === 'road' ? -h - side * Math.PI / 2 : rule.align === 'along' ? -h : r3 * 6.283;
    if (rule.align === 'road' && au > 12) yaw += (r3 - 0.5) * 0.3;
    let e = out.get(rule.p); if (!e) out.set(rule.p, (e = { p: rule.p, m: [], tint: [] }));
    const c = Math.cos(yaw) * scale, sn = Math.sin(yaw) * scale, sy = rule.align ? scale : scale * (0.9 + r4 * 0.22);
    e.m.push(c, 0, -sn, 0, 0, sy, 0, 0, sn, 0, c, 0, x, y, z, 1);
    c1.set(rule.tint ? rule.tint[Math.floor(r4 * rule.tint.length)] : '#ffffff');
    const v = rule.align ? 1 : 0.9 + r3 * 0.18; e.tint.push(c1.r * v, c1.g * v, c1.b * v);
  }

  columns(half: number, out: Float32Array) { columnsFor(half, out); }
}
const c2w = new THREE.Color();
