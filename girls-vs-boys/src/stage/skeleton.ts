import { clamp } from '../core/math';

export interface RigData {
  w: number; h: number;
  /** Позы нарисованы в разном масштабе: на сколько умножить эту, чтобы голова была того же размера, что в основной */
  fit?: number;
  joints: Record<string, [number, number]>;
  /** [имя, начало, конец] */
  bones: Array<[string, string, string, string | null]>;
  v: number[]; t: number[]; bi: number[]; bw: number[];
  /** Прямоугольник лица с закрытыми глазами: x, y, w, h */
  blink?: [number, number, number, number];
  /** Прямоугольник злого лица: так персонаж смотрит, пока его команда проигрывает */
  mad?: [number, number, number, number];
}

interface Joint { name: string; parent: number; rx: number; ry: number; x: number; y: number; a: number; rot: number; mx: number; my: number }
interface Soft { j: number; x: number; y: number; vx: number; vy: number; k: number; d: number; live: boolean }

/** Кто от кого зависит. Суставы, которых нет в позе, просто пропускаются */
const PARENT: Record<string, string> = {
  waist: 'hip', chest: 'waist', neck: 'chest', head: 'neck', hairA: 'neck', hair: 'hairA', hairC: 'neck', hairB: 'hairC', sashA: 'waist', sash: 'sashA',
  shF: 'chest', elF: 'shF', wrF: 'elF', tipF: 'wrF', shB: 'chest', elB: 'shB', wrB: 'elB', tipB: 'wrB',
  hpF: 'hip', knF: 'hpF', anF: 'knF', toF: 'anF', hpB: 'hip', knB: 'hpB', anB: 'knB', toB: 'anB',
  hemL: 'hip', hemC: 'hip', hemR: 'hip',
};

/**
 * Скелет одной позы. Анимация двигает суставы (повороты по цепочке, обратная кинематика для рук и ног,
 * пружины для волос и юбки), а сетка картинки тянется за костями.
 */
export class Skeleton {
  readonly joints: Joint[] = [];
  readonly index = new Map<string, number>();
  readonly positions: Float32Array;
  private readonly rest: Float32Array;
  private readonly bones: Array<{ a: number; b: number; len: number; ang: number }>;
  private readonly m: Float32Array;
  private soft: Soft[] = [];
  /** Утолщение поперёк кости: дыхание */
  readonly fat = new Map<string, number>();
  private readonly boneIndex = new Map<string, number>();

  constructor(readonly data: RigData) {
    const names = Object.keys(data.joints), order: string[] = [], add = (n: string) => { if (order.includes(n)) return; const p = this.parentOf(n); if (p) add(p); order.push(n); };
    names.forEach(add);
    for (const name of order) {
      const [x, y] = data.joints[name], p = this.parentOf(name);
      this.index.set(name, this.joints.length);
      this.joints.push({ name, parent: p ? this.index.get(p)! : -1, rx: x, ry: y, x, y, a: 0, rot: 0, mx: 0, my: 0 });
    }
    this.bones = data.bones.map(([name, a, b], i) => {
      this.boneIndex.set(name, i);
      const A = this.joints[this.index.get(a)!], B = this.joints[this.index.get(b)!];
      return { a: this.index.get(a)!, b: this.index.get(b)!, len: Math.hypot(B.rx - A.rx, B.ry - A.ry) || 1, ang: Math.atan2(B.ry - A.ry, B.rx - A.rx) };
    });
    this.m = new Float32Array(this.bones.length * 6);
    this.rest = Float32Array.from(data.v); this.positions = Float32Array.from(data.v);
  }
  private parentOf(n: string): string | null { let p = PARENT[n]; while (p && !(p in this.data.joints)) p = PARENT[p]; return p ?? null; }

  has(n: string) { return this.index.has(n); }
  j(n: string): Joint { return this.joints[this.index.get(n)!]; }
  rot(n: string, a: number) { const i = this.index.get(n); if (i !== undefined) this.joints[i].rot += a; }
  move(n: string, x: number, y: number) { const i = this.index.get(n); if (i !== undefined) { this.joints[i].mx += x; this.joints[i].my += y; } }
  makeSoft(n: string, k: number, d: number) { const j = this.index.get(n); if (j !== undefined) this.soft.push({ j, x: 0, y: 0, vx: 0, vy: 0, k, d, live: false }); }

  reset() { for (const j of this.joints) { j.rot = 0; j.mx = 0; j.my = 0; } }

  /** Прямая кинематика: поворот сустава увлекает всё, что ниже по цепочке */
  solve() {
    for (const j of this.joints) {
      if (j.parent < 0) { j.x = j.rx + j.mx; j.y = j.ry + j.my; j.a = j.rot; continue; }
      const p = this.joints[j.parent], dx = j.rx - p.rx, dy = j.ry - p.ry, c = Math.cos(p.a), s = Math.sin(p.a);
      j.x = p.x + dx * c - dy * s + j.mx; j.y = p.y + dx * s + dy * c + j.my; j.a = p.a + j.rot;
    }
  }

  /**
   * Обратная кинематика двух костей: конец (кисть, стопа) приходит в точку, локоть или колено сгибается само.
   * stretch — насколько можно вытянуть конечность сверх её длины.
   */
  reach(a: string, b: string, c: string, tx: number, ty: number, stretch = 1.06, bend = 0) {
    if (!this.has(a) || !this.has(b) || !this.has(c)) return;
    const A = this.j(a), B = this.j(b), C = this.j(c);
    const l1 = Math.hypot(B.rx - A.rx, B.ry - A.ry), l2 = Math.hypot(C.rx - B.rx, C.ry - B.ry), side = bend || Math.sign((C.rx - A.rx) * (B.ry - A.ry) - (C.ry - A.ry) * (B.rx - A.rx)) || 1;
    let dx = tx - A.x, dy = ty - A.y, d = Math.hypot(dx, dy) || 1; const max = (l1 + l2) * stretch;
    if (d > max) { dx *= max / d; dy *= max / d; d = max; }
    const k = Math.max(1, d / ((l1 + l2) * 0.9995)), L1 = l1 * k, L2 = l2 * k;
    const cos = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), ang = Math.atan2(dy, dx) + side * Math.acos(cos);
    B.x = A.x + Math.cos(ang) * L1; B.y = A.y + Math.sin(ang) * L1; C.x = A.x + dx; C.y = A.y + dy;
  }
  /** Ставит кончик (пальцы, носок) относительно запястья или лодыжки с заданным поворотом */
  tip(from: string, to: string, angle = 0, len = 1) {
    if (!this.has(from) || !this.has(to)) return;
    const A = this.j(from), B = this.j(to), dx = (B.rx - A.rx) * len, dy = (B.ry - A.ry) * len, c = Math.cos(angle), s = Math.sin(angle);
    B.x = A.x + dx * c - dy * s; B.y = A.y + dx * s + dy * c;
  }

  /** Волосы и ткань догоняют тело с запаздыванием. ox, oy — смещение всей фигуры на сцене в пикселях картинки */
  springs(dt: number, ox: number, oy: number) {
    const steps = Math.min(4, Math.ceil(dt / 0.009)), h = dt / Math.max(1, steps);
    for (const s of this.soft) {
      const j = this.joints[s.j], tx = j.x + ox, ty = j.y + oy;
      if (!s.live) { s.x = tx; s.y = ty; s.vx = s.vy = 0; s.live = true; }
      for (let i = 0; i < steps; i++) {
        s.vx += ((tx - s.x) * s.k - s.vx * s.d) * h; s.vy += ((ty - s.y) * s.k - s.vy * s.d) * h; s.x += s.vx * h; s.y += s.vy * h;
      }
      const p = this.joints[j.parent], max = Math.hypot(j.rx - p.rx, j.ry - p.ry) * 0.42; let ex = s.x - tx, ey = s.y - ty; const e = Math.hypot(ex, ey);
      if (e > max) { ex *= max / e; ey *= max / e; s.x = tx + ex; s.y = ty + ey; }
      j.x += ex; j.y += ey;
    }
  }
  settle() { for (const s of this.soft) s.live = false; }

  /** Переносит движение костей на вершины сетки */
  skin() {
    const m = this.m, fat = this.data.bones;
    for (let i = 0; i < this.bones.length; i++) {
      const b = this.bones[i], A = this.joints[b.a], B = this.joints[b.b], dx = B.x - A.x, dy = B.y - A.y;
      const da = Math.atan2(dy, dx) - b.ang, k = clamp(Math.hypot(dx, dy) / b.len, 0.6, 1.5) - 1, f = this.fat.get(fat[i][0]) ?? 0;
      // поворот × растяжение вдоль кости (k) и поперёк неё (f)
      const c = Math.cos(da), s = Math.sin(da), ux = Math.cos(b.ang), uy = Math.sin(b.ang);
      const s00 = 1 + k * ux * ux + f * uy * uy, s01 = (k - f) * ux * uy, s11 = 1 + k * uy * uy + f * ux * ux;
      const a00 = c * s00 - s * s01, a01 = c * s01 - s * s11, a10 = s * s00 + c * s01, a11 = s * s01 + c * s11, o = i * 6;
      m[o] = a00; m[o + 1] = a01; m[o + 2] = A.x - (a00 * A.rx + a01 * A.ry); m[o + 3] = a10; m[o + 4] = a11; m[o + 5] = A.y - (a10 * A.rx + a11 * A.ry);
    }
    const { bi, bw } = this.data, v = this.rest, out = this.positions;
    for (let i = 0, n = v.length / 2; i < n; i++) {
      const x = v[i * 2], y = v[i * 2 + 1]; let ox = 0, oy = 0;
      for (let q = i * 4, e = q + 4; q < e; q++) {
        const w = bw[q]; if (w === 0) continue; const o = bi[q] * 6;
        ox += w * (m[o] * x + m[o + 1] * y + m[o + 2]); oy += w * (m[o + 3] * x + m[o + 4] * y + m[o + 5]);
      }
      out[i * 2] = ox; out[i * 2 + 1] = oy;
    }
  }
}
