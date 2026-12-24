import * as THREE from 'three';
import { ROWS } from './RoadPath';

export type P3 = [number, number, number];
/** (ряд сетки, смещение вбок, высота над дорогой) → точка в координатах чанка */
export type Place = (row: number, u: number, y: number) => P3;

const col = new THREE.Color();

/** Инженерные сооружения одного чанка: мосты, тоннели, отбойники. Всё уходит в одну геометрию */
export class StructBuilder {
  private pos: number[] = []; private nor: number[] = []; private col: number[] = []; private fx: number[] = [];

  constructor(readonly place: Place) {}
  get empty() { return this.pos.length === 0; }

  quad(a: P3, b: P3, c: P3, d: P3, color: string, e = 0) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    col.set(color);
    for (const p of [a, b, c, a, c, d]) { this.pos.push(p[0], p[1], p[2]); this.nor.push(nx, ny, nz); this.col.push(col.r, col.g, col.b); this.fx.push(e, 0); }
  }

  /** Протягивает профиль вдоль дороги. y может зависеть от ряда (например, трос подвесного моста) */
  sweep(r0: number, r1: number, prof: Array<[number, number]>, colors: string | string[], o: { e?: number[]; y?: (row: number) => number; step?: number } = {}) {
    const st = o.step ?? 1;
    for (let r = r0; r < r1; r += st) {
      const q = Math.min(r1, r + st), y0 = o.y ? o.y(r) : 0, y1 = o.y ? o.y(q) : 0;
      for (let i = 0; i < prof.length - 1; i++) {
        const [u0, h0] = prof[i], [u1, h1] = prof[i + 1];
        this.quad(this.place(r, u0, h0 + y0), this.place(r, u1, h1 + y0), this.place(q, u1, h1 + y1), this.place(q, u0, h0 + y1), Array.isArray(colors) ? colors[i % colors.length] : colors, o.e?.[i % o.e.length] ?? 0);
      }
    }
  }

  /** Брус, стоящий поперёк дороги: центр (ряд, u), размеры вдоль s — len, вбок — w, по высоте y0..y1 */
  post(row: number, u: number, w: number, len: number, y0: number, y1: number, color: string, e = 0, lean = 0) {
    const d = len / 10; // половина длины в долях ряда (ряд = 5 м)
    const a = Math.max(0, row - d), b = Math.min(ROWS, row + d), h = w / 2, u2 = u + lean;
    const A = this.place(a, u - h, y0), B = this.place(a, u + h, y0), C = this.place(b, u + h, y0), D = this.place(b, u - h, y0);
    const E = this.place(a, u2 - h, y1), F = this.place(a, u2 + h, y1), G = this.place(b, u2 + h, y1), H = this.place(b, u2 - h, y1);
    this.quad(A, E, F, B, color, e); this.quad(C, G, H, D, color, e); this.quad(B, F, G, C, color, e); this.quad(D, H, E, A, color, e); this.quad(E, H, G, F, color, e); this.quad(A, B, C, D, color, e);
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aFx', new THREE.Float32BufferAttribute(this.fx, 2));
    g.computeBoundingSphere();
    return g;
  }
}
