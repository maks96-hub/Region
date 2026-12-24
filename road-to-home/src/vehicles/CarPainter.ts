import * as THREE from 'three';
import { canvas, toTexture } from '../engine/textures';

export type View = 'side' | 'top' | 'front' | 'rear';
export interface Ink { color?: string; rough?: number; metal?: number; glow?: string }
export type Pt = [number, number];

const W = 2048, H = 1536;
const REG: Record<View, [number, number, number, number]> = { side: [0, 0, 2048, 512], top: [0, 512, 2048, 512], front: [0, 1024, 1024, 512], rear: [1024, 1024, 1024, 512] };

/**
 * Рисует «развёртку» кузова в четырёх проекциях. Каждый мазок сразу попадает в три карты:
 * цвет, шероховатость/металл и свечение, поэтому стекло блестит, а фары светятся.
 */
export class CarPainter {
  private c; private g; private mc; private m; private ec; private e; private k: number; private view: View = 'side';
  private ppm: Record<View, number>;

  constructor(private L: number, private halfW: number, private topY: number, base: Required<Pick<Ink, 'color' | 'rough' | 'metal'>>, res = 1) {
    this.k = res; [this.c, this.g] = canvas(W * res, H * res); [this.mc, this.m] = canvas((W * res) / 2, (H * res) / 2); [this.ec, this.e] = canvas((W * res) / 2, (H * res) / 2);
    const side = Math.min(2048 / (L + 0.1), 512 / (topY + 0.04)); this.ppm = { side, top: Math.min(2048 / (L + 0.1), 512 / (halfW * 2 + 0.08)), front: Math.min(1024 / (halfW * 2 + 0.1), 512 / (topY + 0.04)), rear: Math.min(1024 / (halfW * 2 + 0.1), 512 / (topY + 0.04)) };
    this.g.fillStyle = base.color; this.g.fillRect(0, 0, W * res, H * res);
    this.m.fillStyle = this.mrCss(base.rough, base.metal); this.m.fillRect(0, 0, W, H); this.e.fillStyle = '#000'; this.e.fillRect(0, 0, W, H);
  }
  private mrCss(r = 0.5, m = 0) { return `rgb(255,${Math.round(r * 255)},${Math.round(m * 255)})`; }

  /** Координаты модели → пиксели. side: (z, y), top: (z, x), front/rear: (x, y) */
  px(v: View, a: number, b: number): Pt { const [x, y, w, h] = REG[v], p = this.ppm[v]; return v === 'side' ? [x + (a + this.L / 2 + 0.05) * p, y + h - (b + 0.02) * p] : v === 'top' ? [x + (a + this.L / 2 + 0.05) * p, y + h / 2 + b * p] : [x + w / 2 + a * p, y + h - (b + 0.02) * p]; }
  uv(v: View, a: number, b: number): Pt { const [x, y] = this.px(v, a, b); return [x / W, 1 - y / H]; }

  on(v: View) { this.view = v; return this; }
  private each(ink: Ink, fn: (g: CanvasRenderingContext2D, s: number, style: string) => void) {
    const [x, y, w, h] = REG[this.view];
    const run = (g: CanvasRenderingContext2D, s: number, style: string) => { g.save(); g.scale(s, s); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(g, s, style); g.restore(); };
    if (ink.color) run(this.g, this.k, ink.color);
    if (ink.rough !== undefined || ink.metal !== undefined) run(this.m, this.k / 2, this.mrCss(ink.rough, ink.metal));
    if (ink.glow) run(this.e, this.k / 2, ink.glow);
  }
  private trace(g: CanvasRenderingContext2D, pts: Pt[], round: number, close: boolean) {
    const q = pts.map((p) => this.px(this.view, p[0], p[1])), r = round * this.ppm[this.view]; g.beginPath();
    if (r > 0 && close) { const n = q.length, mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; const s = mid(q[n - 1], q[0]); g.moveTo(...s); for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n], pv = q[(i + n - 1) % n]; g.arcTo(a[0], a[1], b[0], b[1], Math.min(r, Math.hypot(a[0] - b[0], a[1] - b[1]) / 2.05, Math.hypot(a[0] - pv[0], a[1] - pv[1]) / 2.05)); } g.closePath(); }
    else { q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); if (close) g.closePath(); }
  }
  poly(pts: Pt[], ink: Ink, round = 0) { this.each(ink, (g, _s, st) => { this.trace(g, pts, round, true); g.fillStyle = st; g.fill(); }); return this; }
  line(pts: Pt[], w: number, ink: Ink, close = false, round = 0) { this.each(ink, (g, _s, st) => { this.trace(g, pts, round, close); g.strokeStyle = st; g.lineWidth = w * this.ppm[this.view]; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }); return this; }
  rect(a: number, b: number, w: number, h: number, ink: Ink, round = 0) { return this.poly([[a, b], [a + w, b], [a + w, b + h], [a, b + h]], ink, round); }
  disc(a: number, b: number, r: number, ink: Ink) { this.each(ink, (g, _s, st) => { const [x, y] = this.px(this.view, a, b); g.beginPath(); g.arc(x, y, r * this.ppm[this.view], 0, 7); g.fillStyle = st; g.fill(); }); return this; }
  ring(a: number, b: number, r: number, w: number, ink: Ink) { this.each(ink, (g, _s, st) => { const [x, y] = this.px(this.view, a, b); g.beginPath(); g.arc(x, y, r * this.ppm[this.view], 0, 7); g.strokeStyle = st; g.lineWidth = w * this.ppm[this.view]; g.stroke(); }); return this; }
  text(t: string, a: number, b: number, size: number, ink: Ink, flip = this.view === 'side') { this.each(ink, (g, _s, st) => { const [x, y] = this.px(this.view, a, b); g.translate(x, y); if (flip) g.scale(-1, 1); g.font = `800 ${size * this.ppm[this.view]}px "Overpass Variable", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = st; g.fillText(t, 0, 0); }); return this; }
  /** Лёгкая потёртость и пыль у порогов */
  grime(amount: number) { const g = this.g; g.save(); g.scale(this.k, this.k); for (const v of ['side', 'front', 'rear'] as View[]) { const [x, y, w, h] = REG[v], p = this.ppm[v], gr = g.createLinearGradient(0, y + h - 0.62 * p, 0, y + h - 0.12 * p); gr.addColorStop(0, 'rgba(110,90,66,0)'); gr.addColorStop(1, `rgba(110,90,66,${amount})`); g.fillStyle = gr; g.fillRect(x, y, w, h); } g.restore(); return this; }

  textures() {
    const map = toTexture(this.c), mr = toTexture(this.mc, false), glow = toTexture(this.ec);
    return { map, mr, glow };
  }
  static dispose(t: { map: THREE.Texture; mr: THREE.Texture; glow: THREE.Texture }) { t.map.dispose(); t.mr.dispose(); t.glow.dispose(); }
}
