import * as THREE from 'three';
import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { PropDef } from './library';
import type { GeoBuilder } from './GeoBuilder';

/** Дом с двускатной крышей: стены, окна, дверь, труба. Фасад смотрит в +Z */
function house(g: GeoBuilder, l: 0 | 1, o: { w: number; d: number; h: number; roof: number; wall: string; tile: string; trim: string; floors?: number; over?: number; door?: string; chimney?: string; side?: boolean }) {
  const { w, d, h, wall, tile, trim } = o, ov = o.over ?? 0.5, fl = o.floors ?? 1;
  g.box(w, h + 0.6, d, 0, -0.6, 0, wall);
  g.gable(w, o.roof, d, 0, h, 0, wall);
  // кровля — две плиты со свесом
  const a = Math.atan2(o.roof, d / 2), len = Math.hypot(o.roof, d / 2) + ov;
  for (const s of [1, -1]) g.box(w + ov * 2, 0.22, len, 0, h + o.roof / 2 - 0.02 - (ov * Math.sin(a)) / 2, s * (d / 4 + (ov * Math.cos(a)) / 2), tile, { r: [s * a, 0, 0] });
  const n = Math.max(2, Math.floor(w / 2.6));
  for (let f = 0; f < fl; f++) for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (w / n), y = 0.95 + f * 2.8;
    if (f === 0 && i === Math.floor(n / 2) && o.door) { g.box(1.05, 2.15, 0.12, x, 0, d / 2, o.door); if (!l) { g.box(1.3, 0.1, 0.3, x, 2.2, d / 2 + 0.1, trim); g.box(1.6, 0.18, 0.9, x, -0.12, d / 2 + 0.45, '#b9b0a2'); } continue; }
    if (!l) g.box(1.35, 1.6, 0.06, x, y - 0.1, d / 2, trim);
    g.window(x, y, d / 2 + 0.03, 1.1, 1.35, 0, 0.9);
    if (!l) { g.box(0.06, 1.35, 0.1, x, y, d / 2 + 0.05, trim); g.box(1.1, 0.06, 0.1, x, y + 0.7, d / 2 + 0.05, trim); }
    g.window(x, y, -d / 2 - 0.03, 1.1, 1.35, 0, 0.5);
  }
  for (const s of [-1, 1]) for (let f = 0; f < fl; f++) { g.window(s * (w / 2 + 0.03), 0.95 + f * 2.8, d * 0.2, 1, 1.3, 1.5708, 0.8); if (!l) g.window(s * (w / 2 + 0.03), 0.95 + f * 2.8, -d * 0.2, 1, 1.3, 1.5708, 0.6); }
  if (o.chimney) g.box(0.7, 1.7, 0.7, w * 0.27, h + o.roof * 0.55, -d * 0.14, o.chimney);
}

/** Витрина: тёплый зал, рама и то, что стоит за стеклом */
const shop = (g: GeoBuilder, s: number, z: number, kind: number, lod: number) => {
  g.box(0.12, 1.9, 3.9, s * 7.7, 0.4, z, ['#ffb86a', '#ffd29a', '#bfe6ff', '#ffc684'][kind], { e: 0.2, top: '#fff0d6' }); if (lod) return;
  for (const k of [-1.95, -0.65, 0.65, 1.95]) g.box(0.1, 1.96, 0.09, s * 7.79, 0.38, z + k, '#23272b'); g.box(0.12, 0.34, 4, s * 7.79, 0.3, z, '#2b3036');
  if (kind === 0) for (const k of [-1.3, 0.1, 1.2]) { g.box(0.06, 0.8, 0.34, s * 7.775, 0.85, z + k, '#7d3b2f'); g.ball(0.13, s * 7.775, 1.8, z + k, '#6b4a36'); }
  else if (kind === 1) for (const y of [0.95, 1.35, 1.75]) { g.box(0.06, 0.05, 3.6, s * 7.775, y, z, '#6e4a2c'); for (let j = 0; j < 8; j++) g.box(0.05, 0.2, 0.24, s * 7.775, y + 0.05, z - 1.6 + j * 0.45, ['#b5452f', '#3c7a62', '#d8a23a', '#4a5f8a'][(j + kind) % 4]); }
  else if (kind === 2) for (const k of [-1.2, 0, 1.2]) { g.box(0.06, 0.55, 0.8, s * 7.775, 1.05, z + k, '#24506a'); g.box(0.06, 0.4, 0.08, s * 7.775, 0.7, z + k, '#24506a'); }
  else for (const k of [-1.1, 0.9]) { g.box(0.06, 0.06, 0.9, s * 7.775, 1.15, z + k, '#4a2f20'); g.box(0.06, 0.5, 0.07, s * 7.775, 0.68, z + k, '#4a2f20'); g.ball(0.14, s * 7.775, 1.62, z + k + 0.4, '#5a4034'); g.box(0.06, 0.5, 0.36, s * 7.775, 1.02, z + k + 0.4, '#38455c'); }
};
const tower = (g: GeoBuilder, w: number, h: number, d: number, x: number, y: number, z: number, c: string) => g.box(w, h, d, x, y, z, c, { win: 1 });

/** Кузов припаркованной машины: боковой силуэт, вытянутый на ширину и скруглённый по краям */
const sideProfile = (p: Array<[number, number]>, w: number, lod: 0 | 1) => {
  const s = new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y))), b = lod ? 0 : 0.09;
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: !lod, bevelSize: b * 0.6, bevelThickness: b, bevelSegments: 2, steps: 1 }); g.translate(0, 0, -w / 2); return g;
};

export const BUILDINGS: Record<string, PropDef> = {
  farmhouse: { mat: 'solid', build: (g, l) => { house(g, l, { w: 11, d: 7.5, h: 3.4, roof: 3, wall: '#efe6d2', tile: '#8f4a32', trim: '#ffffff', door: '#3f5f4a', chimney: '#9a6a52' }); g.at(-7.4, 0, -0.5, 0, 1, (q) => { q.box(4, 3, 5.4, 0, -0.5, 0, '#e4d8bf'); q.box(4.5, 0.2, 6.1, 0, 2.6, 0, '#8f4a32', { r: [0, 0, 0.22] }); }); } },
  barn: { mat: 'solid', build: (g, l) => {
    g.box(10, 5, 14, 0, -0.5, 0, '#a03a2b'); const p: Array<[number, number, number, number]> = [[3.9, 5.35, 3.1, 0.95], [1.4, 7.05, 3.1, 0.38]];
    for (const [x, y, w, a] of p) for (const s of [-1, 1]) g.box(w, 0.22, 15, s * x, y, 0, '#5c5a58', { r: [0, 0, -s * a] });
    g.geo(barnEnd(), 0, 4.5, 6.98, '#a03a2b'); g.geo(barnEnd(), 0, 4.5, -6.98, '#a03a2b', { r: [0, Math.PI, 0] });
    g.box(4, 3.8, 0.12, 0, 0, 7, '#8a2f22'); if (!l) { for (const r of [0.76, -0.76]) g.box(0.22, 5.3, 0.1, 0, -0.75, 7.09, '#efe6d6', { r: [0, 0, r] }); for (const x of [-2, 2]) g.box(0.25, 3.8, 0.16, x, 0, 7.05, '#efe6d6'); g.box(4.2, 0.25, 0.16, 0, 3.75, 7.05, '#efe6d6'); }
    g.window(0, 5.4, 7.03, 1.4, 1.3); g.cyl(1.7, 1.7, 9, l ? 8 : 16, 7.6, -0.4, -3, '#b9bdbd'); g.sphere(1.7, 7.6, 8.6, -3, '#8f9696', { half: true });
  } },
  windmill: { mat: 'spin', build: (g, l) => {
    g.cyl(1.9, 3, 9.5, l ? 8 : 12, 0, -0.4, 0, '#eee4d0', { smooth: false }); g.cyl(0.2, 2.3, 2.1, l ? 8 : 12, 0, 9, 0, '#6b4a35', { smooth: false }); g.box(1.3, 2.3, 0.2, 0, 0, 2.86, '#5c4330', { r: [-0.11, 0, 0] });
    g.window(0, 4.2, 2.5, 0.9, 1.2); g.window(0, 6.9, 2.24, 0.8, 1); g.cyl(0.18, 0.18, 1.6, 6, 0, 8, 2.4, '#4d3a2a', { r: [1.57, 0, 0] });
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; const sp: [number, number, number] = [0, 9, 0.45]; g.at(0, 9, 3.05); g.geo(bladeGeo(), 0, 0, 0, '#f4ede0', { r: [0, 0, a], spin: [0, 9, sp[2]] }); g.at(0, -9, -3.05); }
  } },
  turbine: { mat: 'spin', build: (g, l) => {
    g.cyl(0.5, 1.1, 46, l ? 5 : 10, 0, -2, 0, '#f2f4f5'); g.box(1.7, 1.7, 4, 0, 43.4, 0.4, '#f2f4f5'); g.sphere(0.9, 0, 44.3, 2.6, '#e4e8ea', { seg: 8 });
    for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; g.geo(turbineBlade(), -Math.sin(a) * 0, 44.3, 2.5, '#f7f9fa', { r: [0, 0, a], spin: [0, 44.3, 0.8] }); }
  } },
  pole: { mat: 'solid', build: (g, l) => {
    g.cyl(0.11, 0.17, 9, 5, 0, -0.5, 0, '#6d5a47'); g.box(2.4, 0.14, 0.14, 0, 7.6, 0, '#5f4d3c');
    if (!l) for (const x of [-1, 0, 1]) g.cyl(0.05, 0.07, 0.22, 5, x, 7.74, 0, '#d9d6cc');
    for (const x of [-1, 1]) for (let i = 0; i < 4; i++) { const a = i / 4, b = (i + 1) / 4, y = (t: number) => 7.95 - 4 * 0.9 * t * (1 - t); const ya = y(a), yb = y(b); g.box(0.035, 0.035, 10.1, x, (ya + yb) / 2, -(a + b) * 20, '#2b2b2b', { r: [Math.atan2(yb - ya, 10), 0, 0] }); }
  } },
  fence: { mat: 'solid', small: true, build: (g, l) => { for (const z of l ? [0] : [-2, 0]) g.box(0.13, 1.35, 0.13, 0, -0.2, z, '#8b7355'); for (const y of [0.42, 0.88]) g.box(0.05, 0.13, 4, 0, y, 0, '#a08a68'); } },
  picket: { mat: 'solid', small: true, build: (g, l) => { for (let i = 0; i < (l ? 3 : 9); i++) g.box(0.03, 0.95, l ? 0.5 : 0.17, 0, 0, -1.8 + i * (l ? 1.6 : 0.45), '#f8f5ee'); for (const y of [0.25, 0.65]) g.box(0.05, 0.08, 4, 0.03, y, 0, '#ece7db'); } },
  stoneWall: { mat: 'solid', small: true, build: (g, l, r) => { g.box(0.5, 0.85, 6, 0, -0.2, 0, '#9c9282'); if (!l) for (let i = 0; i < 16; i++) g.box(0.56 + r() * 0.08, 0.22, 0.55 + r() * 0.25, 0, 0.02 + (i % 2) * 0.27, -2.7 + (i >> 1) * 0.74, i % 3 ? '#aaa08f' : '#877e70'); g.box(0.66, 0.13, 6, 0, 0.62, 0, '#b8ae9c'); } },
  chalet: { mat: 'solid', build: (g, l) => {
    g.box(9.4, 2.4, 8.4, 0, -0.8, 0, '#b8b0a3'); g.at(0, 1.6, 0, 0, 1, (q) => house(q, l, { w: 9.6, d: 8.6, h: 2.7, roof: 2.6, wall: '#8a5c38', tile: '#5b4636', trim: '#efe3cc', over: 1.2, chimney: '#a59b8d' }));
    g.box(10, 0.16, 1.5, 0, 1.5, 4.9, '#7a5030'); g.box(10, 0.1, 0.1, 0, 2.55, 5.6, '#6b4528'); if (!l) for (let i = 0; i < 15; i++) g.box(0.1, 0.95, 0.06, -4.9 + i * 0.7, 1.6, 5.6, '#6b4528'); g.window(-2.6, 0.2, 4.24, 1.3, 1); g.box(1.2, 2, 0.1, 1.5, -0.4, 4.22, '#5b3a22'); if (!l) for (let i = 0; i < 7; i++) g.ball(0.17, -4.4 + i * 1.45, 1.78, 5.72, i % 2 ? '#e8443a' : '#ffd24a', { d: 0 });
  } },
  cabinSnow: { mat: 'solid', build: (g, l) => {
    house(g, l, { w: 8, d: 6.4, h: 2.8, roof: 2.8, wall: '#7a4f30', tile: '#f4f8fb', trim: '#e9dcc4', over: 0.8, door: '#b23a2c', chimney: '#8d8378' });
    if (!l) for (let i = 0; i < 6; i++) g.box(8.12, 0.07, 6.5, 0, 0.2 + i * 0.44, 0, '#63401f'); g.box(0.95, 0.25, 0.95, 2.16, 6, -0.9, '#ffffff');
  } },
  whiteHouse: { mat: 'solid', build: (g, l) => {
    g.box(9, 3.6, 8, 0, -0.6, 0, '#f7f2e8'); g.box(6, 3, 6.4, -1.4, 3, -0.6, '#fffaf0'); g.box(9.3, 0.3, 8.3, 0, 2.95, 0, '#ffffff'); g.box(6.3, 0.3, 6.7, -1.4, 5.95, -0.6, '#ffffff');
    if (!l) g.sphere(1.5, -1.4, 6.1, -0.6, '#2f6fb8', { half: true }); g.box(1.1, 2.1, 0.1, 2.6, 0, 4.02, '#2f6fb8');
    for (const x of [-3, -0.6]) { g.window(x, 0.9, 4.03, 1.1, 1.3); if (!l) for (const s of [-0.75, 0.75]) g.box(0.38, 1.35, 0.08, x + s, 0.9, 4.04, '#2f6fb8'); } for (const x of [-3, 0.2]) g.window(x, 3.9, 2.63, 1, 1.2);
    for (const s of [-1, 1]) g.window(s * 4.53, 0.9, 0.5, 1.1, 1.3, 1.5708); if (!l) { g.ball(0.8, 3.7, 0.4, 4.7, '#d8478a', { d: 1, jitter: 0.5 }); for (let i = 0; i < 7; i++) g.box(0.9, 0.16, 0.32, 4.1, 0.1 + i * 0.42, 2.9 - i * 0.5, '#efe9dc'); }
  } },
  houseTimber: { mat: 'solid', build: (g, l) => {
    house(g, l, { w: 8.4, d: 8, h: 5.8, roof: 4.4, wall: '#f3e8d2', tile: '#b5532f', trim: '#6b472c', floors: 2, over: 0.7, door: '#5a3a24', chimney: '#b9775a' });
    const b = '#6b472c'; for (const s of [1, -1]) { for (const y of [0, 2.7, 5.55]) g.box(8.5, 0.24, 0.1, 0, y, s * 4.03, b); if (!l) { for (const x of [-4.1, -1.4, 1.4, 4.1]) g.box(0.24, 5.8, 0.1, x, 0, s * 4.03, b); for (const [x, a] of [[-2.7, 0.6], [2.7, -0.6]] as const) g.box(0.18, 3.1, 0.09, x, 2.7, s * 4.02, b, { r: [0, 0, a] }); } }
    for (const s of [1, -1]) if (!l) { for (const z of [-3.9, 0, 3.9]) g.box(0.1, 5.8, 0.24, s * 4.23, 0, z, b); g.box(0.1, 0.24, 8, s * 4.23, 2.7, 0, b); }
    if (!l) for (const x of [-2.8, 0, 2.8]) { g.box(1.3, 0.28, 0.35, x, 3.35, 4.25, '#8a5a38'); g.ball(0.3, x - 0.3, 3.75, 4.3, '#e0483f', { d: 0 }); g.ball(0.3, x + 0.3, 3.75, 4.3, '#ef7a5a', { d: 0 }); }
  } },
  church: { mat: 'solid', build: (g, l) => {
    house(g, l, { w: 9, d: 18, h: 7, roof: 5, wall: '#efe5d0', tile: '#a84d2d', trim: '#d9c8a8', over: 0.4 }); g.box(5, 17, 5, 0, -0.6, 11, '#e8dcc4'); g.cyl(0, 3.7, 9.5, 4, 0, 16.4, 11, '#5c6b70', { r: [0, 0.785, 0], smooth: false });
    g.box(0.18, 2, 0.18, 0, 25.8, 11, '#d9b24a'); g.box(1.1, 0.18, 0.18, 0, 26.9, 11, '#d9b24a'); g.box(1.9, 3, 0.2, 0, -0.1, 13.5, '#5b3d26');
    g.cyl(1.05, 1.05, 0.12, l ? 8 : 20, 0, 12.6, 13.5, '#f7f2e4', { r: [1.57, 0, 0], e: 0.8 }); for (const s of [-1, 1]) { g.window(s * 1.1, 8.4, 13.52, 0.9, 2.3); for (let i = 0; i < 4; i++) g.window(s * 4.53, 2, -6.5 + i * 4, 1, 3.4, 1.5708, 1); }
  } },
  well: { mat: 'solid', build: (g, l) => { g.cyl(1.1, 1.2, 1, l ? 8 : 14, 0, -0.1, 0, '#a79c8a'); g.cyl(0.85, 0.85, 0.05, 12, 0, 0.88, 0, '#1d2a30'); for (const s of [-1, 1]) g.box(0.14, 2.2, 0.14, s * 1, 0.8, 0, '#6b4a2f'); g.gable(3, 1, 2.2, 0, 2.9, 0, '#a84d2d'); } },
  lampOld: { mat: 'solid', shadow: false, build: (g) => { g.cyl(0.06, 0.1, 3.7, 6, 0, 0, 0, '#23282b'); g.cyl(0.2, 0.24, 0.4, 8, 0, 0, 0, '#23282b'); g.cyl(0.24, 0.15, 0.5, 6, 0, 3.7, 0, '#ffd79a', { e: 1, smooth: false }); g.cyl(0.03, 0.32, 0.28, 6, 0, 4.2, 0, '#23282b', { smooth: false }); } },
  lampCity: { mat: 'solid', shadow: false, build: (g) => { g.cyl(0.08, 0.14, 9.5, 6, 0, 0, 0, '#5c646b'); g.box(0.1, 0.1, 3, 0, 9.45, 1.4, '#5c646b'); g.box(0.42, 0.1, 1.05, 0, 9.36, 2.6, '#ffe7bd', { e: 1 }); g.box(0.48, 0.1, 1.1, 0, 9.46, 2.6, '#5c646b'); } },
  lampFuture: { mat: 'solid', shadow: false, build: (g, l) => { g.torus(3.4, 0.11, 0, 0, 3.4, '#f3f6f7', { arc: Math.PI * 0.62, r: [0, -1.5708, 0], seg: l ? 8 : 18 }); g.torus(3.3, 0.06, 0, 0, 3.4, '#54ffe8', { arc: Math.PI * 0.6, r: [0, -1.5708, 0], e: 1, seg: l ? 8 : 18 }); g.cyl(0.35, 0.45, 0.5, 10, 0, -0.1, 0, '#e4eaec'); } },
  billboard: { mat: 'solid', build: (g, l) => { for (const x of [-2.4, 2.4]) g.cyl(0.14, 0.16, 7, 6, x, -0.2, 0, '#555c61'); g.box(9, 4.6, 0.4, 0, 6.2, 0, '#2b3035'); const c = ['#ff5a3c', '#ffc93c', '#3cc3ff']; g.box(8.6, 4.2, 0.1, 0, 6.4, 0.2, '#16324a', { e: 0.5 }); g.box(3.2, 3.2, 0.1, -2.3, 6.9, 0.28, c[0], { e: 0.8 }); g.box(3.6, 0.7, 0.1, 1.9, 9, 0.28, '#fff4df', { e: 0.9 }); g.box(2.6, 0.5, 0.1, 1.4, 8, 0.28, c[1], { e: 0.9 }); g.box(3.6, 0.5, 0.1, 1.9, 7.1, 0.28, c[2], { e: 0.9 }); if (!l) g.box(9, 0.1, 1, 0, 6, 0.5, '#555c61'); } },
  hydrant: { mat: 'gloss', small: true, build: (g) => { g.cyl(0.15, 0.17, 0.62, 8, 0, 0, 0, '#cf3b2c'); g.sphere(0.16, 0, 0.62, 0, '#cf3b2c', { seg: 8 }); g.cyl(0.07, 0.07, 0.46, 6, 0.23, 0.4, 0, '#b93224', { r: [0, 0, 1.57] }); } },
  tower: { mat: 'tower', build: (g, l) => { tower(g, 20, 54, 20, 0, -1, 0, '#8b9299'); g.box(20.6, 1, 20.6, 0, 53, 0, '#6b7279'); g.box(8, 4, 8, 2, 54, 1, '#7b8289'); g.box(20.8, 4.6, 20.8, 0, -1, 0, '#3b4046'); g.box(20.9, 1.6, 20.9, 0, 1.2, 0, '#ffc27a', { e: 0.2 }); if (!l) for (let i = -5; i <= 5; i++) { g.box(21.1, 1.7, 0.22, 0, 1.15, i * 2, '#2c3136'); g.box(0.22, 1.7, 21.1, i * 2, 1.15, 0, '#2c3136'); } } },
  towerStep: { mat: 'tower', build: (g) => { tower(g, 26, 46, 26, 0, -1, 0, '#a3968a'); tower(g, 19, 34, 19, 0, 45, 0, '#ab9e92'); tower(g, 12, 24, 12, 0, 79, 0, '#b3a69a'); g.cyl(0.2, 1.2, 20, 6, 0, 103, 0, '#8a8f94'); g.ball(0.8, 0, 123, 0, '#ff3a2c', { e: 1.9 }); for (const [w, y] of [[26.5, 45], [19.5, 79], [12.5, 103]]) g.box(w, 0.9, w, 0, y - 0.4, 0, '#7f756b'); } },
  towerRound: { mat: 'tower', build: (g, l) => { g.cyl(12, 12, 78, l ? 10 : 22, 0, -1, 0, '#6f8796', { win: 0 }); for (let i = 0; i < 20; i++) g.cyl(12.15, 12.15, 1.5, l ? 10 : 22, 0, 2 + i * 3.8, 0, '#1b2a35', { e: i % 3 === 1 ? 0.06 : 0.42, top: i % 2 ? '#ffc987' : '#cfe6ff' }); g.cyl(9, 11, 3, l ? 10 : 22, 0, 77, 0, '#8fa3ae'); g.torus(12.3, 0.22, 0, 79, 0, '#37d6ff', { r: [1.57, 0, 0], e: 1, seg: 26 }); } },
  block: { mat: 'tower', build: (g, l) => {
    tower(g, 15, 17, 21, 0, -1, 0, '#9a7b68'); g.box(15.4, 0.8, 21.4, 0, 15.6, 0, '#c5b8a6'); g.box(15.3, 4, 21.3, 0, -1, 0, '#40454b'); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const cs = ['#ff5a4a', '#ffd257', '#4ad6c4', '#6aa8ff']; shop(g, s, -7.6 + i * 5.05, i, l); g.box(1.2, 0.14, 4.4, s * 8.2, 2.7, -7.6 + i * 5.05, cs[i], { e: 0.25 }); if (!l) g.box(0.2, 0.7, 3, s * 7.75, 3, -7.6 + i * 5.05, cs[(i + 1) % 4], { e: 1 }); }
    if (!l) { g.box(2.4, 1.8, 3, 3, 16.4, 4, '#8b8f92'); g.cyl(1.2, 1.2, 2.4, 10, -3.5, 16.4, -4, '#7a5a42'); for (const s of [-1, 1]) { const c = s > 0 ? '#ff4f7a' : '#43e0c8'; g.box(0.25, 7, 1.7, s * 8.1, 5.4, 9.2, '#1c1f26'); for (const k of [-0.78, 0.78]) g.box(0.3, 6.9, 0.08, s * 8.1, 5.45, 9.2 + k, c, { e: 0.9 }); for (let i = 0; i < 5; i++) { g.box(0.3, 0.13, 0.9, s * 8.1, 6.2 + i * 1.22, 9.2, c, { e: 0.9 }); g.box(0.3, 0.6, 0.13, s * 8.1, 6.2 + i * 1.22, 9.2 + (i % 2 ? 0.38 : -0.38), c, { e: 0.9 }); if (i % 3 !== 1) g.box(0.3, 0.13, 0.6, s * 8.1, 6.62 + i * 1.22, 9.2, c, { e: 0.9 }); } } }
  } },
  parked: { mat: 'gloss', build: (g, l) => {
    g.geo(sideProfile([[-2.12, 0.3], [-2.16, 0.62], [-1.95, 0.84], [-0.95, 0.94], [1.15, 0.96], [2.05, 0.92], [2.14, 0.6], [2.1, 0.3]], 1.62, l), 0, 0, 0, '#ffffff', { r: [0, -Math.PI / 2, 0] });
    g.geo(sideProfile([[-1.02, 0.92], [-0.35, 1.38], [0.95, 1.4], [1.62, 0.94]], 1.36, l), 0, 0, 0, '#141b21', { r: [0, -Math.PI / 2, 0] });
    g.geo(sideProfile([[-0.42, 1.36], [-0.3, 1.43], [0.85, 1.45], [1.02, 1.37]], 1.3, l), 0, 0, 0, '#ffffff', { r: [0, -Math.PI / 2, 0] });
    for (const x of [-0.8, 0.8]) for (const z of [-1.32, 1.3]) { g.cyl(0.33, 0.33, 0.2, l ? 8 : 16, x, 0.33, z, '#15171a', { r: [0, 0, 1.57] }); if (!l) g.cyl(0.2, 0.2, 0.22, 10, x, 0.33, z, '#9aa2a8', { r: [0, 0, 1.57] }); }
    for (const x of [-0.6, 0.6]) { g.box(0.4, 0.15, 0.06, x, 0.6, 2.17, '#a01f16'); g.box(0.4, 0.14, 0.06, x, 0.58, -2.18, '#f2f0e4'); }
  } },
  chimney: { mat: 'solid', build: (g, l) => { g.cyl(1.7, 2.9, 46, l ? 7 : 14, 0, -1, 0, '#a5654a'); for (const y of [30, 36, 42]) g.cyl(1.76 + (46 - y) * 0.026, 1.8 + (46 - y) * 0.028, 2.6, l ? 7 : 14, 0, y, 0, '#ece6dc'); g.cyl(1.9, 1.8, 0.8, l ? 7 : 14, 0, 44.6, 0, '#4b4440'); g.ball(0.35, 1.9, 45.5, 0, '#ff3a2c', { e: 1.8, d: 0 }); g.box(14, 7, 9, 5, -1, 0, '#8b7f73'); } },
  cooling: { mat: 'solid', build: (g, l) => { const p: Array<[number, number]> = []; for (let i = 0; i <= 10; i++) { const y = i / 10; p.push([17 - 9.5 * Math.sin(Math.min(1, y * 1.18) * 1.57) + (y > 0.85 ? (y - 0.85) * 9 : 0), y * 44 - 1]); } p.push([8.6, 42]); g.lathe(p, l ? 14 : 30, 0, 0, 0, '#b9b2a6', { top: '#d3ccbf' }); } },
  tank: { mat: 'gloss', build: (g, l) => { const s = l ? 10 : 22; g.cyl(5.4, 5.4, 8, s, 0, -0.6, 0, '#d9dbd8'); g.cyl(0.5, 5.5, 1.2, s, 0, 7.4, 0, '#c4c8c6'); g.cyl(5.48, 5.48, 0.8, s, 0, 4.6, 0, '#c85a34'); if (!l) { for (let i = 0; i < 12; i++) g.box(0.9, 0.1, 0.5, 5.75 * Math.cos(i * 0.16), 0.4 + i * 0.6, 5.75 * Math.sin(i * 0.16), '#8b9092', { r: [0, -i * 0.16, 0] }); g.torus(5.45, 0.05, 0, 8.3, 0, '#e0b23a', { r: [1.57, 0, 0] }); } } },
  containers: { mat: 'solid', build: (g, l, r) => { const cs = ['#b8432f', '#2f6a8f', '#d79a2e', '#4d7f56', '#8f9396']; let k = 0; for (let i = 0; i < 3; i++) for (let y = 0; y < 3 - i; y++) { const c = cs[k++ % 5]; const z = (r() - 0.5) * 1.2; g.box(2.45, 2.6, 12, i * 2.65, y * 2.62, z, c); if (!l) for (let n = 0; n < 10; n++) g.box(2.53, 2.3, 0.22, i * 2.65, y * 2.62 + 0.15, z - 5.4 + n * 1.2, c); } } },
  factory: { mat: 'solid', build: (g, l) => { g.box(18, 9, 34, 0, -1, 0, '#a59a8b'); for (let i = 0; i < 5; i++) { g.geo(sawRoof(), 0, 8, -13.6 + i * 6.8, '#7e4a38'); g.box(17, 1.9, 0.12, 0, 8.4, -10.3 + i * 6.8, '#33424d', { e: -0.8, r: [0, 0, 0] }); } for (const s of [-1, 1]) for (let i = 0; i < (l ? 3 : 6); i++) g.window(s * 9.04, 3.2, -13.5 + i * (l ? 13 : 5.4), 3.2, 2.4, 1.5708, 0.8); g.box(5, 4.6, 0.2, 0, 0, 17.05, '#4b5257'); g.box(18.2, 0.7, 34.2, 0, 7.4, 0, '#c8872f'); } },
  crane: { mat: 'solid', build: (g, l) => { const c = '#dfa02c'; for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(0.24, 32, 0.24, x, -0.5, z, c); for (let i = 0; i < (l ? 5 : 12); i++) { const h = l ? 6.4 : 2.65; g.box(2, 0.14, 0.14, 0, i * h, 1, c, { r: [0, 0, i % 2 ? 0.7 : -0.7] }); g.box(0.14, 0.14, 2, 1, i * h, 0, c, { r: [i % 2 ? 0.7 : -0.7, 0, 0] }); } g.box(2.6, 2.4, 2.6, 0, 31.4, 0, '#efe9dd'); g.box(1.2, 1.2, 34, 0, 34, -9, c); g.box(2.4, 2.4, 3.4, 0, 32.6, 9, '#6d7276'); g.box(0.08, 14, 0.08, 0, 20, -20, '#222'); g.box(1.2, 0.8, 1.2, 0, 19.4, -20, '#c8452f'); } },
  pipes: { mat: 'gloss', build: (g, l) => { const s = l ? 5 : 9; for (const [x, y, r, c] of [[-0.7, 3.4, 0.36, '#b9bfc0'], [0.2, 3.35, 0.28, '#c99a3a'], [0.9, 3.4, 0.36, '#a9553b']] as const) g.cyl(r, r, 12.1, s, x, y - 6, 0, c, { r: [1.57, 0, 0] }); g.box(2.8, 0.24, 0.3, 0, 2.86, 0, '#6b6f70'); for (const x of [-1.2, 1.2]) g.box(0.24, 3.2, 0.24, x, -0.3, 0, '#6b6f70'); } },
  barrels: { mat: 'gloss', small: true, build: (g, l, r) => { const cs = ['#c8452f', '#2f6a8f', '#d79a2e', '#4d7f56']; for (let i = 0; i < 6; i++) { const x = (i % 3) * 0.68 + r() * 0.1, z = Math.floor(i / 3) * 0.7; g.cyl(0.3, 0.3, 0.9, l ? 6 : 12, x, 0, z, cs[(i * 3) % 4]); if (!l) for (const y of [0.28, 0.6]) g.torus(0.305, 0.02, x, y, z, '#2b2b2b', { r: [1.57, 0, 0], seg: 12 }); } } },
  pumpjack: { mat: 'spin', build: (g) => { g.box(8, 0.5, 2.4, 0, -0.2, 0, '#8a8379'); for (const s of [-1, 1]) g.box(0.25, 5.4, 0.25, 0, 0.2, s * 0.7, '#b9472e', { r: [-s * 0.13, 0, 0] }); g.at(0, 0, 0, 0, 1, (q) => { q.box(8.4, 0.6, 0.45, 0, 5.2, 0, '#d0582f', { spin: [0, 5.4, -1.5] }); q.box(1, 2.2, 0.6, 4.3, 4.2, 0, '#3b3f42', { spin: [0, 5.4, -1.5] }); q.box(1.7, 1.7, 0.9, -3.8, 4.4, 0, '#3b3f42', { spin: [0, 5.4, -1.5] }); q.box(0.07, 4, 0.07, 4.5, 0.2, 0, '#222222'); }); g.box(1.8, 1.6, 1.8, -3, 0.3, 0, '#59605f'); } },
  gasStation: { mat: 'solid', build: (g, l) => { for (const x of [-6, 6]) g.box(0.5, 5, 0.5, x, -0.3, 4, '#e9e4d8'); g.box(16, 0.9, 9, 0, 4.7, 4, '#e04a34'); g.box(16.1, 0.3, 9.1, 0, 5, 4, '#fff1d8', { e: 1 }); g.box(14, 0.1, 7, 0, 4.62, 4, '#fff4dc', { e: 0.8 }); g.box(14, 3.8, 6, 0, -0.5, -4, '#e8dcc0'); g.box(14.6, 0.7, 6.6, 0, 3.2, -4, '#2f7f8a'); for (const x of [-4.6, -1.6, 4.4]) g.window(x, 0.7, -0.95, 2.4, 1.8); g.box(1.3, 2.4, 0.12, 1.4, 0, -0.95, '#33525c'); for (const x of [-3, 3]) { g.box(1.1, 0.25, 3, x, -0.05, 4, '#c9c4b8'); g.box(0.75, 1.75, 0.6, x, 0.2, 4, '#d8432e'); g.box(0.6, 0.45, 0.66, x, 1.35, 4, '#20333b', { e: -0.6 }); } g.cyl(0.18, 0.2, 10, 6, 10.5, -0.3, 6, '#cfd2d2'); g.box(0.4, 2.8, 3.6, 10.5, 8.2, 6, '#e04a34', { e: 0.7 }); if (!l) g.box(0.46, 0.8, 2.6, 10.5, 9.2, 6, '#fff4dc', { e: 1 }); } },
  lighthouse: { mat: 'solid', build: (g, l) => { const s = l ? 10 : 20; g.ball(7, 0, -2.6, 0, '#a89a82', { d: 1, jitter: 0.6, s: [1.3, 0.7, 1.3] }); for (let i = 0; i < 6; i++) { const a = 3.3 - i * 0.24, b = 3.3 - (i + 1) * 0.24; g.cyl(b, a, 3.6, s, 0, 1 + i * 3.6, 0, i % 2 ? '#d8432e' : '#f7f3ea'); } g.cyl(2.7, 2.4, 0.5, s, 0, 22.6, 0, '#3a4247'); g.cyl(1.4, 1.4, 2.3, 10, 0, 23.1, 0, '#ffeeb0', { e: 1.7, smooth: false }); g.sphere(1.8, 0, 25.3, 0, '#c23a28', { half: true, seg: 12 }); if (!l) g.torus(2.7, 0.06, 0, 23.9, 0, '#3a4247', { r: [1.57, 0, 0] }); g.box(5.4, 3.2, 4.6, -5.6, 0.4, 0, '#f4efe4'); g.gable(5.9, 1.9, 5.1, -5.6, 3.6, 0, '#b5452f'); g.window(-5.6, 1.4, 2.33, 1.1, 1.2); } },
  umbrella: { mat: 'solid', build: (g, l) => { g.cyl(0.04, 0.04, 2.5, 5, 0, -0.2, 0, '#e9e0cc'); g.cyl(0.04, 1.6, 0.75, l ? 8 : 12, 0, 2, 0, '#ffffff', { smooth: false }); if (!l) { g.box(0.75, 0.22, 1.9, 1.3, 0.1, 0.4, '#f1e4c8'); g.box(0.75, 0.12, 0.8, 1.3, 0.35, -0.65, '#f1e4c8', { r: [-0.7, 0, 0] }); } } },
  sailboat: { mat: 'gloss', build: (g, l) => { g.sphere(1, 0, 0.35, 0, '#ffffff', { s: [1.25, 0.8, 4.4], seg: l ? 8 : 16 }); g.box(1.7, 0.12, 6, 0, 0.72, 0, '#b88a58'); g.cyl(0.05, 0.08, 9.4, 5, 0, 0.6, -0.6, '#e8e8e8'); g.geo(sail(3.9, 8), 0, 1.7, -0.4, '#ffffff'); g.geo(sail(-3, 7), 0, 1.6, -0.8, '#fbeee0'); } },
  familyHouse: { mat: 'solid', build: (g, l) => {
    house(g, l, { w: 11, d: 9, h: 5.7, roof: 3.4, wall: '#f1e6d2', tile: '#5c4a44', trim: '#ffffff', floors: 2, over: 0.7, door: '#b2452f', chimney: '#a5654a' });
    g.box(5.2, 3.4, 6.6, 8, -0.6, -0.6, '#efe2ca'); g.gable(6, 2, 7.2, 8, 2.8, -0.6, '#5c4a44'); g.box(3.9, 2.3, 0.1, 8, 0, 2.72, '#f9f6ef'); if (!l) { for (let i = 1; i < 4; i++) g.box(3.9, 0.05, 0.12, 8, i * 0.58, 2.74, '#d5cdbd'); g.box(6, 0.2, 2.2, 0, 2.55, 5.5, '#5c4a44'); for (const x of [-2.8, 2.8]) g.box(0.2, 2.6, 0.2, x, 0, 6.4, '#ffffff'); }
    for (let i = 0; i < (l ? 6 : 16); i++) g.ball(0.11, -5.6 + i * (l ? 2.2 : 0.75), 5.55, 5.15, ['#ff6a4a', '#ffd24a', '#6ad08a', '#6ab8ff'][i % 4], { d: 0, e: 1 }); g.box(2, 0.06, 9, 0.9, -0.02, 9, '#c9c0b0'); g.box(4, 0.06, 13, 8, -0.02, 9, '#a9a49b');
  } },
  mailbox: { mat: 'solid', small: true, build: (g) => { g.box(0.1, 1.1, 0.1, 0, -0.1, 0, '#8a7355'); g.box(0.26, 0.28, 0.5, 0, 1, 0, '#c23a28'); g.box(0.04, 0.22, 0.06, 0.16, 1.15, -0.1, '#ffd24a'); } },
};

const poly = (tris: number[]) => { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(tris, 3)); g.computeVertexNormals(); return g; };
const barnEnd = () => poly([-5, 0, 0, 5, 0, 0, 2.9, 1.9, 0, -5, 0, 0, 2.9, 1.9, 0, -2.9, 1.9, 0, -2.9, 1.9, 0, 2.9, 1.9, 0, 0, 3.1, 0]);
const quad2 = (a: number[], b: number[], c: number[], d: number[]) => [...a, ...b, ...c, ...a, ...c, ...d, ...c, ...b, ...a, ...d, ...c, ...a];
const bladeGeo = () => poly([...quad2([-0.09, 0, 0], [0.09, 0, 0], [0.09, 6.2, 0], [-0.09, 6.2, 0]), ...quad2([0.09, 1.1, 0.03], [1.25, 1.1, 0.12], [1.25, 6.1, 0.12], [0.09, 6.1, 0.03])]);
const turbineBlade = () => poly([...quad2([-0.35, 0, 0], [0.45, 0, 0.1], [0.75, 4, 0.1], [-0.3, 4, 0]), ...quad2([-0.3, 4, 0], [0.75, 4, 0.1], [0.12, 21, 0], [-0.1, 21, 0])]);
const sawRoof = () => poly([...quad2([-9, 0, -3.4], [9, 0, -3.4], [9, 3, 3.3], [-9, 3, 3.3]), ...quad2([-9, 0, 3.3], [9, 0, 3.3], [9, 3, 3.3], [-9, 3, 3.3]), -9, 0, -3.4, -9, 0, 3.3, -9, 3, 3.3, 9, 0, 3.3, 9, 0, -3.4, 9, 3, 3.3]);
const sail = (w: number, h: number) => poly([...quad2([0, 0, 0], [0.35, 0, w], [0.2, h * 0.5, w * 0.55], [0, h, 0])]);
