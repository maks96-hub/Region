import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import type { PropDef } from './library';
import { LEAF } from '../../engine/textures';
import type { GeoBuilder } from './GeoBuilder';

type R = () => number;

function broadTree(g: GeoBuilder, lod: 0 | 1, r: R, o: { h: number; trunk: string; dark: string; light: string; balls: Array<[number, number, number, number]>; tr?: number; squash?: number }) {
  const tr = o.tr ?? 0.28;
  g.cyl(tr * 0.55, tr * 1.25, o.h * 0.62, lod ? 4 : 7, 0, -0.3, 0, o.trunk, { smooth: true, sway: 0.004 });
  if (!lod) {
    g.cyl(tr * 0.25, tr * 0.5, o.h * 0.34, 5, 0.7, o.h * 0.36, 0.1, o.trunk, { r: [0, 0, -0.7], smooth: true });
    g.cyl(tr * 0.25, tr * 0.5, o.h * 0.3, 5, -0.6, o.h * 0.42, -0.2, o.trunk, { r: [0.2, 0, 0.75], smooth: true });
  }
  for (const [x, y, z, R] of o.balls) g.leafBall(x, y, z, R, o.squash ?? 0.8, lod ? 9 : 26, R * (lod ? 1.65 : 1.12), o.dark, o.light, r, 0.09);
}

function conifer(g: GeoBuilder, lod: 0 | 1, r: R, snow: boolean) {
  const H = 11, tiers = lod ? 4 : 7, per = lod ? 4 : 7;
  g.cyl(0.08, 0.3, H * 0.9, lod ? 4 : 6, 0, -0.4, 0, '#5a4433', { smooth: true });
  for (let t = 0; t < tiers; t++) {
    const k = t / (tiers - 1), y = 1.5 + k * (H - 2.7), rad = (1 - k) * 2.5 + 0.55, len = rad * 1.5;
    for (let i = 0; i < per; i++) {
      const a = (i / per) * 6.283 + t * 0.7 + r() * 0.3;
      const c1 = snow ? '#c4d3dc' : k < 0.4 ? '#2c4a30' : '#35593a', c2 = snow ? '#ffffff' : '#5f8a4e';
      const nx = Math.sin(a), nz = Math.cos(a);
      g.card(snow ? LEAF.snowNeedle : LEAF.needle, nx * rad * 0.52, y + 0.15, nz * rad * 0.52, rad * (lod ? 2.1 : 1.45), len,
        [1.05 + 0.25 * (1 - k), a, 0], snow ? c1 : c1, c2, { normal: _v3(nx, 0.75, nz), sway: 0.05 * (0.3 + k), vary: (r() - 0.5) * 0.22 });
    }
  }
  for (let i = 0; i < 3; i++) g.card(snow ? LEAF.snowNeedle : LEAF.needle, 0, H - 0.8, 0, 1.25, 2.3, [0, (i / 3) * 3.14, 0], snow ? '#dce7ee' : '#3d6642', snow ? '#ffffff' : '#6d9a5a', { normal: _v3(0, 1, 0), sway: 0.07 });
}
const _v3 = (x: number, y: number, z: number) => new Vector3(x, y, z).normalize();

const rockShape = (g: GeoBuilder, lod: 0 | 1, r: R, c: string, top: string) => {
  g.ball(1, 0, 0.35, 0, c, { d: lod ? 0 : 1, jitter: 0.75, s: [1.15, 0.8, 0.95], r: [r(), r() * 6, 0], top });
  if (!lod) {
    g.ball(0.5, 0.95, 0.12, 0.45, c, { d: 1, jitter: 0.8, r: [0, 2, 0.5], top });
    g.ball(0.32, -0.8, 0.08, 0.7, c, { d: 0, jitter: 0.6, top });
  }
};

export const NATURE: Record<string, PropDef> = {
  oak: { mat: 'foliage', build: (g, l, r) => broadTree(g, l, r, { h: 8, trunk: '#6b5136', dark: '#3d5a24', light: '#9dbb4e', balls: l ? [[0, 6.4, 0, 3.2], [1.8, 5.2, 0.6, 2.1], [-1.7, 5.4, -0.5, 2.2]] : [[0, 6.9, 0, 2.6], [1.9, 5.4, 0.6, 2], [-1.8, 5.6, -0.6, 2.1], [0.3, 5.1, -1.8, 1.9], [-0.2, 5.2, 1.9, 1.8]] }) },
  birch: { mat: 'foliage', build: (g, l, r) => {
    g.cyl(0.09, 0.17, 7.6, l ? 4 : 7, 0, -0.2, 0, '#e6e2d8', { smooth: true, sway: 0.004 });
    if (!l) for (let i = 0; i < 7; i++) g.box(0.2, 0.09, 0.32, 0.02, 0.7 + i * 0.75 + r() * 0.3, 0, '#3a3833', { r: [0, r() * 6, 0] });
    for (const [x, y, z, R] of (l ? [[0, 6.6, 0, 1.9], [0.2, 4.6, 0, 1.5]] : [[0, 7.7, 0, 1.25], [0.5, 6.4, 0.3, 1.5], [-0.5, 5.4, -0.2, 1.5], [0.2, 4.3, -0.4, 1.2]])) g.leafBall(x, y, z, R, 1.15, l ? 8 : 20, R * (l ? 1.6 : 1.05), '#6c8a34', '#c3cf6a', r, 0.12);
  } },
  maple: { mat: 'foliage', build: (g, l, r) => broadTree(g, l, r, { h: 9, trunk: '#54402f', dark: '#9a9a9a', light: '#ffffff', balls: l ? [[0, 7, 0, 3], [1.5, 5.4, 0, 2], [-1.6, 5.7, 0, 2.1]] : [[0, 7.9, 0, 2.3], [1.7, 6.2, 0.7, 2.1], [-1.7, 6.4, -0.5, 2.1], [0.2, 5.6, -1.7, 1.8], [-0.3, 5.5, 1.8, 1.8]] }) },
  streetTree: { mat: 'foliage', build: (g, l, r) => broadTree(g, l, r, { h: 5, trunk: '#5c4a38', dark: '#3a5a2b', light: '#8fb556', tr: 0.13, balls: [[0, 4.4, 0, 1.7]] }) },
  giantTree: { mat: 'foliage', build: (g, l, r) => {
    g.cyl(0.55, 1.1, 17, l ? 5 : 9, 0, -0.5, 0, '#6d5b45', { smooth: true, top: '#8a7558' });
    if (!l) for (let i = 0; i < 5; i++) { const a = i * 1.26; g.geo(rootGeo(), Math.sin(a) * 0.9, 0, Math.cos(a) * 0.9, '#5d4d3a', { r: [0, a, 0] }); }
    for (const [x, y, z, R] of (l ? [[0, 17, 0, 5.4], [3.4, 14.6, 1, 3.4], [-3.2, 15, -1, 3.6]] : [[0, 18, 0, 4.2], [3.6, 15.4, 1.2, 3.2], [-3.4, 15.9, -1, 3.3], [0.6, 15, -3.4, 3], [-0.6, 14.8, 3.4, 2.9]])) g.leafBall(x, y, z, R, 0.55, l ? 10 : 26, R * (l ? 1.5 : 1.05), '#234f22', '#6fa53c', r, 0.03);
    if (!l) for (let i = 0; i < 7; i++) { const a = r() * 6.28, d = 1.5 + r() * 3; g.card(LEAF.kelp, Math.sin(a) * d, 13.5 - 3.5, Math.cos(a) * d, 1.1, 7, [0, r() * 3, 0], '#3f6a2c', '#4f8436', { sway: 0.12, normal: _v3(0, 1, 0) }); }
  } },
  bush: { mat: 'foliage', shadow: true, build: (g, l, r) => { for (const [x, y, z, R] of (l ? [[0, 0.7, 0, 1.2]] : [[0, 0.75, 0, 1.05], [0.9, 0.5, 0.3, 0.75], [-0.8, 0.5, -0.3, 0.8]])) g.leafBall(x, y, z, R, 0.75, l ? 8 : 15, R * (l ? 1.6 : 1.15), '#3f5f28', '#94b04e', r, 0.06); } },
  dryBush: { mat: 'foliage', small: true, build: (g, l, r) => { for (let i = 0; i < (l ? 4 : 11); i++) { const a = r() * 6.28; g.card(LEAF.fern, Math.sin(a) * 0.25, 0, Math.cos(a) * 0.25, 1, 1.15 + r() * 0.5, [0.5 + r() * 0.6, a, 0], '#7d6338', '#c9ab6a', { pivot: true, sway: 0.1, normal: _v3(Math.sin(a), 1.4, Math.cos(a)) }); } } },
  fern: { mat: 'foliage', small: true, shadow: false, build: (g, l, r) => { for (let i = 0; i < (l ? 4 : 9); i++) { const a = (i / (l ? 4 : 9)) * 6.28 + r() * 0.4; g.card(LEAF.fern, 0, 0, 0, 0.95, 1.7, [0.75 + r() * 0.4, a, 0], '#2f6424', '#7fb542', { pivot: true, sway: 0.12, normal: _v3(Math.sin(a), 1.6, Math.cos(a)) }); } } },
  banana: { mat: 'foliage', build: (g, l, r) => {
    g.cyl(0.1, 0.2, 1.5, 5, 0, -0.1, 0, '#6d7a35', { smooth: true });
    const n = l ? 5 : 9; for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + r() * 0.5; g.card(LEAF.palm, 0, 1.3, 0, 1.3, 2.9 + r(), [0.45 + r() * 0.65, a, 0], '#33702a', '#93c24a', { pivot: true, sway: 0.16, normal: _v3(Math.sin(a), 1.4, Math.cos(a)) }); }
  } },
  palm: { mat: 'foliage', build: (g, l, r) => {
    const seg = l ? 3 : 7; let x = 0, y = -0.3;
    for (let i = 0; i < seg; i++) { const h = 8.4 / seg; g.cyl(0.17 - i * 0.008 * (7 / seg), 0.25 - i * 0.012 * (7 / seg), h + 0.12, l ? 4 : 7, x, y, 0, i % 2 ? '#8a7354' : '#9a8362', { smooth: true, r: [0, 0, -0.035 * i] }); x += 0.05 * i * (7 / seg) * 0.8; y += h; }
    const n = l ? 7 : 13;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28 + r() * 0.3, tilt = 0.85 + (i % 3) * 0.36;
      g.card(LEAF.palm, x, y - 0.05, 0, 1.7, 3.7, [tilt, a, 0], '#3f7a2c', '#94b84c', { pivot: true, sway: 0.2, normal: _v3(Math.sin(a) * 0.7, 1.2, Math.cos(a) * 0.7) });
    }
    if (!l) for (let i = 0; i < 4; i++) g.ball(0.17, x + Math.sin(i * 1.6) * 0.27, y - 0.2, Math.cos(i * 1.6) * 0.27, '#6b4a2c', { d: 1, smooth: true });
  } },
  pine: { mat: 'foliage', build: (g, l, r) => conifer(g, l, r, false) },
  pineSnow: { mat: 'foliage', build: (g, l, r) => conifer(g, l, r, true) },
  cypress: { mat: 'foliage', build: (g, l, r) => {
    g.cyl(0.1, 0.16, 1.5, 5, 0, -0.2, 0, '#5d4936');
    const n = l ? 3 : 5; for (let i = 0; i < n; i++) { const k = i / (n - 1), R = 0.95 * Math.sin(0.5 + k * 2.2); g.leafBall(0, 1.7 + k * 5.6, 0, R, 1.5, l ? 7 : 15, R * (l ? 2 : 1.35), '#24422a', '#5f8748', r, 0.03, LEAF.needle); }
  } },
  deadTree: { mat: 'solid', build: (g, l, r) => {
    g.cyl(0.12, 0.34, 3.4, l ? 4 : 6, 0, -0.2, 0, '#7a6552', { r: [0, 0, 0.1] });
    for (let i = 0; i < (l ? 3 : 7); i++) { const a = r() * 6.28; g.cyl(0.03, 0.1, 1.6 + r(), 4, Math.sin(a) * 0.5 - 0.3, 1.9 + i * 0.22, Math.cos(a) * 0.5, '#6d5a48', { r: [Math.cos(a) * 0.9, 0, -Math.sin(a) * 0.9] }); }
  } },
  cactus: { mat: 'solid', build: (g, l) => {
    const s = l ? 6 : 10, c = '#4f7a45', t = '#7fa25a';
    g.cyl(0.3, 0.34, 3.6, s, 0, -0.2, 0, c, { top: t }); g.sphere(0.3, 0, 3.4, 0, t, { seg: s });
    g.cyl(0.2, 0.2, 0.9, s, 0.62, 1.45, 0, c, { r: [0, 0, 1.57] }); g.cyl(0.2, 0.21, 1.4, s, 1.02, 1.85, 0, c, { top: t }); g.sphere(0.2, 1.02, 3.25, 0, t, { seg: s }); g.sphere(0.21, 1.02, 1.88, 0, c, { seg: s });
    g.cyl(0.17, 0.17, 0.7, s, -0.55, 1.05, 0, c, { r: [0, 0, 1.57] }); g.cyl(0.17, 0.18, 0.9, s, -0.86, 1.4, 0, c, { top: t }); g.sphere(0.17, -0.86, 2.3, 0, t, { seg: s }); g.sphere(0.18, -0.86, 1.42, 0, c, { seg: s });
  } },
  cactusBall: { mat: 'solid', small: true, build: (g, l) => {
    const s = l ? 6 : 9; g.sphere(0.45, 0, 0.32, 0, '#5c8449', { seg: s, top: '#93ad62' }); g.sphere(0.3, 0.6, 0.2, 0.25, '#557d45', { seg: s, top: '#8aa75c' });
    if (!l) { g.sphere(0.09, 0, 0.8, 0, '#ff6f91', { seg: 6 }); g.sphere(0.07, 0.6, 0.5, 0.25, '#ffd24a', { seg: 6 }); }
  } },
  rock: { mat: 'solid', build: (g, l, r) => rockShape(g, l, r, '#77756f', '#a5a297') },
  rockSnow: { mat: 'solid', build: (g, l, r) => { rockShape(g, l, r, '#5f6b78', '#8b98a5'); g.ball(0.86, 0.02, 0.72, 0, '#f4f8fb', { d: l ? 0 : 1, jitter: 0.5, s: [1.15, 0.5, 0.95] }); } },
  boulder: { mat: 'solid', build: (g, l, r) => {
    g.ball(3, 0, 1.6, 0, '#74726c', { d: l ? 1 : 2, jitter: 0.8, s: [1.1, 0.95, 0.9], top: '#a7a499' });
    g.ball(1.6, 2.8, 0.7, 1, '#6d6b65', { d: 1, jitter: 0.9, top: '#9a978c' }); if (!l) g.ball(1.1, -2.6, 0.4, 1.6, '#7b7972', { d: 1, jitter: 0.8, r: [r(), 1, 0], top: '#a5a297' });
  } },
  ice: { mat: 'gloss', build: (g, l, r) => { for (let i = 0; i < (l ? 3 : 7); i++) { const a = r() * 6.28, d = i ? 0.5 + r() * 0.9 : 0; g.cyl(0, 0.35 + r() * 0.3, 1.6 + r() * 2.6, 5, Math.sin(a) * d, -0.2, Math.cos(a) * d, '#9fc9e4', { top: '#f2fbff', r: [Math.cos(a) * 0.3 * d, r(), -Math.sin(a) * 0.3 * d], smooth: false, e: 0.06 }); } } },
  flowers: { mat: 'foliage', small: true, shadow: false, build: (g, l, r) => { for (let i = 0; i < (l ? 2 : 6); i++) g.card(LEAF.petals, (r() - 0.5) * 1.4, 0, (r() - 0.5) * 1.4, 1.1, 0.85, [0, r() * 3.14, 0], '#a9c08a', '#ffffff', { pivot: true, sway: 0.1, normal: _v3(0, 1, 0.2) }); } },
  mushroom: { mat: 'solid', small: true, build: (g, l) => { const s = l ? 6 : 10; g.cyl(0.08, 0.11, 0.35, s, 0, 0, 0, '#efe4cf'); g.sphere(0.27, 0, 0.32, 0, '#c4352a', { seg: s, half: true, s: [1, 0.75, 1] }); g.cyl(0.06, 0.08, 0.22, s, 0.36, 0, 0.12, '#efe4cf'); g.sphere(0.18, 0.36, 0.2, 0.12, '#d2452f', { seg: s, half: true, s: [1, 0.75, 1] }); if (!l) for (let i = 0; i < 5; i++) g.ball(0.035, Math.sin(i * 1.26) * 0.17, 0.46, Math.cos(i * 1.26) * 0.17, '#fff', { d: 0 }); } },
  log: { mat: 'solid', small: true, build: (g, l) => { const s = l ? 6 : 10; g.cyl(0.3, 0.33, 3.4, s, 0, -1.4, 0, '#6d543c', { r: [0, 0.5, 1.57] }); g.at(0, 0.3, 0, 0.5, 1, (q) => { q.cyl(0.29, 0.29, 0.04, s, 1.72, -0.02, 0, '#d1ac78', { r: [0, 0, 1.57] }); }); } },
  hay: { mat: 'solid', build: (g, l) => { const s = l ? 8 : 18; g.cyl(0.85, 0.85, 1.3, s, 0, 0.2, 0, '#c9a24a', { r: [1.57, 0, 0], top: '#e0c06a' }); if (!l) { g.torus(0.5, 0.03, 0, 0.85, 0.66, '#a88336', { seg: 14 }); g.torus(0.25, 0.03, 0, 0.85, 0.66, '#a88336', { seg: 10 }); } } },
  lavender: { mat: 'foliage', shadow: false, build: (g, l) => { const n = l ? 4 : 9; for (let i = 0; i < n; i++) for (const s of l ? [0] : [-0.16, 0.16]) g.card(LEAF.fern, s, 0, -4 + (i + 0.5) * (8 / n), 8 / n + 0.35, 0.85, [s * 2.4, 1.57 + (i % 2) * 0.3, 0], '#5d7a4a', '#a98af0', { pivot: true, sway: 0.06, normal: _v3(0, 1, 0) }); } },
  vine: { mat: 'foliage', build: (g, l, r) => { for (let i = 0; i < (l ? 2 : 4); i++) { g.cyl(0.04, 0.05, 1.5, 4, 0, 0, -3 + i * (l ? 6 : 2), '#75604a'); } const n = l ? 3 : 6; for (let i = 0; i < n; i++) g.leafBall(0, 1.05, -3.2 + (i + 0.5) * (6.4 / n), 0.62, 0.95, l ? 5 : 9, l ? 1.5 : 1, '#3f6328', '#9ab24a', r, 0.04); } },
  kelp: { mat: 'foliage', build: (g, l, r) => { for (let i = 0; i < (l ? 3 : 8); i++) { const a = r() * 6.28; g.card(LEAF.kelp, Math.sin(a) * 0.7, -0.2, Math.cos(a) * 0.7, 1.5, 5 + r() * 4, [0, a, 0], '#1f5f4a', '#8fbf4a', { pivot: true, sway: 0.9, normal: _v3(Math.sin(a), 0.8, Math.cos(a)) }); } } },
  coral: { mat: 'solid', build: (g, l, r) => { for (let i = 0; i < (l ? 4 : 11); i++) { const a = r() * 6.28, t = 0.2 + r() * 0.6, h = 0.9 + r() * 1.3; g.cyl(0.1, 0.17, h, l ? 4 : 6, Math.sin(a) * 0.35, 0, Math.cos(a) * 0.35, '#c9b9b4', { top: '#ffffff', r: [Math.cos(a) * t, 0, -Math.sin(a) * t], smooth: true }); g.sphere(0.13, Math.sin(a) * (0.35 + h * 0.5 * Math.sin(t)), h * 0.95 * Math.cos(t), Math.cos(a) * (0.35 + h * 0.5 * Math.sin(t)), '#ffffff', { seg: 6 }); } } },
  coralFan: { mat: 'foliage', build: (g, l, r) => { for (let i = 0; i < (l ? 2 : 5); i++) g.card(LEAF.fern, (r() - 0.5) * 0.8, -0.1, (r() - 0.5) * 0.8, 1.9, 1.7, [(r() - 0.5) * 0.4, r() * 3, 0], '#9a8a8a', '#ffffff', { pivot: true, sway: 0.22, normal: _v3(0, 1, 0.4) }); } },
  crater: { mat: 'solid', build: (g, l) => { g.lathe([[2.3, -0.25], [2.9, 0.15], [3.3, 0.85], [3.6, 0.9], [4.4, 0.3], [5.6, -0.3]], l ? 10 : 26, 0, 0, 0, '#75767c', { top: '#a2a3aa' }); g.cyl(2.6, 2.6, 0.1, l ? 10 : 26, 0, -0.25, 0, '#5b5c63'); } },
};

/** Досковидный корень тропического дерева */
function rootGeo() {
  const g = new BufferGeometry(); const t = 0.14;
  const v = [[-t, 0, 0], [t, 0, 0], [0, 0, 2.2], [0, 3.6, 0]];
  const f = [0, 2, 3, 2, 1, 3, 1, 0, 3];
  g.setAttribute('position', new Float32BufferAttribute(f.flatMap((i) => v[i]), 3)); g.computeVertexNormals(); return g;
}
