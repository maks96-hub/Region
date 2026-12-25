import { Particle, ParticleContainer, Rectangle, Texture } from 'pixi.js';
import { rand } from '../core/math';

export type Shape = 'glow' | 'spark' | 'star' | 'heart' | 'bolt' | 'ring' | 'petal' | 'confetti' | 'smoke' | 'bill' | 'gem' | 'coin';
const CELL = 128, SHAPES: Shape[] = ['glow', 'spark', 'star', 'heart', 'bolt', 'ring', 'petal', 'confetti', 'smoke', 'bill', 'gem', 'coin'];

function draw(g: CanvasRenderingContext2D, s: Shape) {
  const grad = (r: number, stops: Array<[number, string]>) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); stops.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
  const shade = (top: string, bottom: string) => { const q = g.createLinearGradient(-20, -50, 20, 50); q.addColorStop(0, top); q.addColorStop(1, bottom); return q; };
  switch (s) {
    case 'glow': g.fillStyle = grad(62, [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,.55)'], [0.6, 'rgba(255,255,255,.12)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(-64, -64, 128, 128); break;
    case 'spark': g.scale(1, 0.1); g.fillStyle = grad(60, [[0, '#fff'], [0.5, 'rgba(255,255,255,.8)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(-64, -640, 128, 1280); break;
    case 'star': g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 9 : 58, a = (i * Math.PI) / 4 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.shadowColor = '#fff'; g.shadowBlur = 14; g.fill(); break;
    case 'heart': { const h = () => { g.beginPath(); g.moveTo(0, 46); g.bezierCurveTo(-70, -2, -46, -50, -20, -44); g.bezierCurveTo(-6, -41, 0, -30, 0, -24); g.bezierCurveTo(0, -30, 6, -41, 20, -44); g.bezierCurveTo(46, -50, 70, -2, 0, 46); g.closePath(); }; h(); g.fillStyle = shade('#fff', '#b9a5b2'); g.fill(); g.save(); h(); g.clip(); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(-20, -24, 12, 7, -0.7, 0, 7); g.fill(); g.restore(); break; }
    case 'bolt': g.fillStyle = shade('#fff', '#aebfd2'); g.beginPath(); [[8, -56], [-30, 8], [-6, 8], [-14, 56], [30, -14], [4, -14], [22, -56]].forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke(); g.fill(); break;
    case 'ring': g.fillStyle = grad(62, [[0.72, 'rgba(255,255,255,0)'], [0.9, 'rgba(255,255,255,.95)'], [0.95, 'rgba(255,255,255,.7)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(-64, -64, 128, 128); break;
    case 'petal': g.fillStyle = shade('#fff', '#a88b98'); g.beginPath(); g.moveTo(0, 50); g.bezierCurveTo(-52, 18, -34, -48, -4, -46); g.bezierCurveTo(4, -40, 6, -40, 14, -46); g.bezierCurveTo(46, -34, 44, 22, 0, 50); g.fill(); g.strokeStyle = 'rgba(120,70,90,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 46); g.quadraticCurveTo(-4, 0, 2, -30); g.stroke(); break;
    case 'confetti': g.fillStyle = shade('#fff', '#c4c4d0'); g.fillRect(-24, -40, 48, 80); break;
    case 'smoke': for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i * 4.2; g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r); g.fillStyle = grad(30, [[0, 'rgba(255,255,255,.34)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(-32, -32, 64, 64); g.restore(); } break;
    case 'bill': g.fillStyle = shade('#d9ffe4', '#7fcf98'); g.fillRect(-56, -28, 112, 56); g.strokeStyle = '#2c8a4e'; g.lineWidth = 4; g.strokeRect(-49, -21, 98, 42); g.fillStyle = '#2c8a4e'; g.beginPath(); g.arc(0, 0, 14, 0, 7); g.fill(); g.fillStyle = '#eafff0'; g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill(); break;
    case 'gem': g.fillStyle = shade('#fff', '#aab6d8'); g.beginPath(); [[0, 48], [-40, -8], [-22, -38], [22, -38], [40, -8]].forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); [[0, 48], [-14, -8], [14, -8]].forEach(([x, y]) => g.lineTo(x, y)); g.fill(); break;
    case 'coin': g.fillStyle = shade('#fff6cf', '#d9a72a'); g.beginPath(); g.arc(0, 0, 44, 0, 7); g.fill(); g.strokeStyle = '#b8810f'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 33, 0, 7); g.stroke(); g.fillStyle = '#fff3b8'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 8 : 19, a = (i * Math.PI) / 5 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); break;
  }
}
/** Все формы частиц лежат в одной картинке: видеокарта рисует тысячи частиц одним вызовом */
export function makeAtlas(): Record<Shape, Texture> {
  const c = document.createElement('canvas'); c.width = CELL * 4; c.height = CELL * 3; const g = c.getContext('2d')!;
  SHAPES.forEach((s, i) => { g.save(); g.translate((i % 4) * CELL + CELL / 2, ((i / 4) | 0) * CELL + CELL / 2); g.beginPath(); g.rect(-63, -63, 126, 126); g.clip(); draw(g, s); g.restore(); });
  const base = Texture.from(c), out = {} as Record<Shape, Texture>;
  SHAPES.forEach((s, i) => (out[s] = new Texture({ source: base.source, frame: new Rectangle((i % 4) * CELL, ((i / 4) | 0) * CELL, CELL, CELL) })));
  return out;
}

export interface Spawn {
  shape: Shape; x: number; y: number; vx?: number; vy?: number; g?: number; drag?: number; life?: number; delay?: number;
  size?: number; end?: number; rot?: number; spin?: number; alpha?: number; tint?: number; sway?: number;
  /** Точка притяжения: частицы слетаются к персонажу */
  tx?: number; ty?: number; pull?: number;
}
interface P extends Required<Omit<Spawn, 'shape' | 'tx' | 'ty' | 'delay'>> { t: number; on: boolean; tx: number; ty: number; node: Particle; seed: number }

/** Пул частиц постоянного размера: сколько бы подарков ни пришло, память и нагрузка не растут */
export class Particles {
  readonly view: ParticleContainer;
  private pool: P[] = [];
  private cursor = 0;
  alive = 0;
  constructor(private atlas: Record<Shape, Texture>, readonly size: number, add: boolean) {
    this.view = new ParticleContainer({ dynamicProperties: { position: true, vertex: true, rotation: true, color: true, uvs: true }, texture: atlas.glow });
    if (add) this.view.blendMode = 'add';
    for (let i = 0; i < size; i++) {
      const node = new Particle({ texture: atlas.glow, anchorX: 0.5, anchorY: 0.5, scaleX: 0, scaleY: 0, alpha: 0, x: -999, y: -999 }); this.view.addParticle(node);
      this.pool.push({ node, on: false, t: 0, x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 0, life: 1, size: 1, end: 1, rot: 0, spin: 0, alpha: 1, tint: 0xffffff, sway: 0, tx: 0, ty: 0, pull: 0, seed: 0 });
    }
  }
  add(s: Spawn) {
    const p = this.pool[this.cursor]; this.cursor = (this.cursor + 1) % this.size;
    p.on = true; p.t = -(s.delay ?? 0); p.x = s.x; p.y = s.y; p.vx = s.vx ?? 0; p.vy = s.vy ?? 0; p.g = s.g ?? 0; p.drag = s.drag ?? 0; p.life = s.life ?? 0.8;
    p.size = (s.size ?? 40) / CELL; p.end = (s.end ?? s.size ?? 40) / CELL; p.rot = s.rot ?? 0; p.spin = s.spin ?? 0; p.alpha = s.alpha ?? 1; p.sway = s.sway ?? 0; p.tx = s.tx ?? 0; p.ty = s.ty ?? 0; p.pull = s.pull ?? 0; p.seed = Math.random() * 6.28;
    p.node.texture = this.atlas[s.shape]; p.node.tint = s.tint ?? 0xffffff;
  }
  /** Взрыв: n частиц во все стороны или в заданном секторе */
  burst(n: number, base: Spawn, speed: [number, number], angle = 0, spread = Math.PI * 2) {
    for (let i = 0; i < n; i++) {
      const a = angle + (Math.random() - 0.5) * spread, v = rand(speed[0], speed[1]), k = rand(0.6, 1.25);
      this.add({ ...base, vx: Math.cos(a) * v + (base.vx ?? 0), vy: Math.sin(a) * v + (base.vy ?? 0), size: (base.size ?? 40) * k, end: (base.end ?? base.size ?? 40) * k, life: (base.life ?? 0.8) * rand(0.7, 1.3), rot: base.shape === 'spark' ? a : base.rot ?? rand(0, 6.28) });
    }
  }
  update(dt: number) {
    this.alive = 0;
    for (const p of this.pool) {
      if (!p.on) continue; this.alive++; p.t += dt; const n = p.node;
      if (p.t < 0) { n.alpha = 0; continue; }
      const q = p.t / p.life; if (q >= 1) { p.on = false; n.alpha = 0; n.scaleX = n.scaleY = 0; n.x = -999; continue; }
      if (p.pull) { p.vx += (p.tx - p.x) * p.pull * dt; p.vy += (p.ty - p.y) * p.pull * dt; }
      const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy = p.vy * f + p.g * dt; p.x += p.vx * dt + (p.sway ? Math.sin(p.t * 3.1 + p.seed) * p.sway * dt : 0); p.y += p.vy * dt; p.rot += p.spin * dt;
      const s = p.size + (p.end - p.size) * q, fade = q < 0.08 ? q / 0.08 : q > 0.65 ? 1 - (q - 0.65) / 0.35 : 1;
      n.x = p.x; n.y = p.y; n.rotation = p.rot; n.alpha = p.alpha * fade; n.scaleY = s; n.scaleX = p.sway ? s * Math.cos(p.t * 5 + p.seed) : s;
    }
  }
  clear() { for (const p of this.pool) { p.on = false; p.node.alpha = 0; p.node.x = -999; } }
}
