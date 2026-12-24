import * as THREE from 'three';
import { clamp, curve, lerp } from '../core/math';
import type { SkinId, VehicleId } from '../core/types';
import { VEHICLES } from '../config/vehicles';
import { patch } from '../engine/materials';
import { GeoBuilder } from '../environment/props/GeoBuilder';
import { CAR_SPECS, type CarSpec } from './carSpecs';
import { CarPainter, type Ink, type Pt, type View } from './CarPainter';

/** Плоскость «сканера» при смене автомобиля: x — положение, y — какую сторону прятать */
export interface Reveal { value: THREE.Vector4 }

const REVEAL = (o: Reveal, inv: { value: THREE.Matrix4 }) => ({
  uniforms: { uReveal: o, uCarInv: inv },
  vHead: 'uniform mat4 uCarInv; varying vec3 vCar;', vBegin: 'vCar = (uCarInv * modelMatrix * vec4(transformed, 1.0)).xyz;',
  fHead: 'uniform vec4 uReveal; varying vec3 vCar;',
  fMap: 'if (uReveal.y != 0.0 && (vCar.z - uReveal.x) * uReveal.y > 0.0) discard;',
  fSurface: 'if (uReveal.y != 0.0) { float rd = abs(vCar.z - uReveal.x); vec2 gg = abs(fract(vCar.yz * 9.0) - 0.5); float gl = smoothstep(0.44, 0.5, max(gg.x, gg.y)); totalEmissiveRadiance += vec3(1.0, 0.72, 0.25) * (exp(-rd * 26.0) * 6.0 + gl * exp(-rd * 2.6) * 2.4); }',
});

const profile = (sp: CarSpec) => {
  const top = curve(sp.top), plan = curve(sp.plan), roof = curve(sp.roof), z0 = sp.roof[0][0], z1 = sp.roof[sp.roof.length - 1][0], hMax = Math.max(...sp.roof.map((p) => p[1]));
  const wheels = [sp.wheel.f, sp.wheel.b], ra = sp.wheel.r * 1.17;
  const bottom = (z: number) => { let y = sp.sill; for (const wz of wheels) { const d = Math.abs(z - wz); if (d < ra) y = Math.max(y, sp.wheel.r + Math.sqrt(ra * ra - d * d)); } return y; };
  const cabin = (z: number) => { const belt = top(z) + sp.crown * 0.3, y = Math.max(belt, roof(z)), k = clamp((y - belt) / (hMax - belt), 0, 1), wb = Math.min(sp.cabinW, plan(z) - 0.03); return { belt, y, wb, wt: wb * lerp(1, sp.tumble, k) }; };
  return { top, plan, roof, z0, z1, hMax, bottom, cabin, ra };
};

/** Лофтинг кузова: сечения вдоль длины машины с настоящими колёсными арками и скруглениями */
function loft(sp: CarSpec, painter: CarPainter, lod: number) {
  const P = profile(sp), L2 = sp.L / 2, pos: number[] = [], nor: number[] = [], uv: number[] = [];
  const emit = (ring: THREE.Vector3[][], pick: (a: THREE.Vector3, n: THREE.Vector3, zc: number) => View) => {
    const R = ring.length, N = ring[0].length, nrm = ring.map((r) => r.map(() => new THREE.Vector3())), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), fn = new THREE.Vector3();
    const tris: Array<[number, number, number, number, number, number]> = [];
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < N - 1; j++) { tris.push([i, j, i, j + 1, i + 1, j]); tris.push([i, j + 1, i + 1, j + 1, i + 1, j]); }
    for (const [a, b, c, d, e, f] of tris) { fn.crossVectors(e1.subVectors(ring[c][d], ring[a][b]), e2.subVectors(ring[e][f], ring[a][b])); for (const [q, w] of [[a, b], [c, d], [e, f]]) nrm[q][w].add(fn); }
    for (const r of nrm) for (const n of r) n.normalize();
    for (const [a, b, c, d, e, f] of tris) {
      const A = ring[a][b], B = ring[c][d], C = ring[e][f]; fn.crossVectors(e1.subVectors(B, A), e2.subVectors(C, A)); if (fn.lengthSq() < 1e-12) continue; fn.normalize();
      const v = pick(A, fn, (A.z + B.z + C.z) / 3);
      for (const [q, w] of [[a, b], [c, d], [e, f]]) { const p = ring[q][w], n = nrm[q][w]; pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(...(v === 'side' ? painter.uv('side', p.z, p.y) : v === 'top' ? painter.uv('top', p.z, p.x) : painter.uv(v, p.x, p.y))); }
    }
  };
  const byNormal = (_a: THREE.Vector3, n: THREE.Vector3): View => { const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z); return x > y * 0.75 && x > z * 0.9 ? 'side' : z > y * 1.05 ? (n.z < 0 ? 'front' : 'rear') : 'top'; };

  // — нижний кузов: сначала бока и верх, потом днище отдельной поверхностью —
  const zs = new Set<number>(), n = lod ? 22 : 54; for (let i = 0; i <= n; i++) zs.add(-L2 + sp.round + ((sp.L - sp.round * 2) * i) / n);
  for (const wz of [sp.wheel.f, sp.wheel.b]) for (let i = 0; i <= (lod ? 6 : 14); i++) zs.add(wz - P.ra * Math.cos((i / (lod ? 6 : 14)) * Math.PI));
  const stations = [...zs].sort((a, b) => a - b).map((z) => ({ z, k: 0 })), cap = lod ? 2 : 5;
  const nose = Array.from({ length: cap }, (_, i) => (i / cap) * (Math.PI / 2));
  const all = [...nose.map((a) => ({ z: -L2 + sp.round * (1 - Math.sin(a)), k: 1 - Math.cos(Math.PI / 2 - a) })), ...stations, ...nose.slice().reverse().map((a) => ({ z: L2 - sp.round * (1 - Math.sin(a)), k: 1 - Math.cos(Math.PI / 2 - a) }))];
  const section = (z: number, k: number) => {
    const yb0 = P.bottom(z), yt = P.top(z) - k * sp.round, yb = Math.min(yb0 + k * sp.round * 0.8, yt - 0.05), w = P.plan(z) - k * sp.round, ysh = Math.max(yb + (yt - yb) * 0.35, lerp(sp.sill, yt, sp.shoulder));
    const r: Pt[] = [[w * 0.965, yb], [w * 0.985, lerp(yb, ysh, 0.3)], [w, lerp(yb, ysh, 0.7)], [w * 0.997, ysh], [w * 0.975, lerp(ysh, yt, 0.45)], [w * 0.93, lerp(ysh, yt, 0.8)], [w * 0.86, yt - 0.004], [w * 0.7, yt + sp.crown * 0.4], [w * 0.36, yt + sp.crown * 0.85], [0, yt + sp.crown]];
    return { r, yb, w };
  };
  const ringTop: THREE.Vector3[][] = [], ringBot: THREE.Vector3[][] = [];
  for (const { z, k } of all) { const { r, yb, w } = section(z, k), v = r.map(([x, y]) => new THREE.Vector3(x, y, z)); ringTop.push([...v, ...v.slice(0, -1).reverse().map((p) => new THREE.Vector3(-p.x, p.y, p.z))]); ringBot.push([new THREE.Vector3(-w * 0.965, yb, z), new THREE.Vector3(-w * 0.5, yb, z), new THREE.Vector3(w * 0.5, yb, z), new THREE.Vector3(w * 0.965, yb, z)]); }
  emit(ringTop, byNormal);
  // торцы бампера
  for (const end of [0, 1]) { const r = ringTop[end ? ringTop.length - 1 : 0], v: View = end ? 'rear' : 'front', c = new THREE.Vector3(0, (r[0].y + r[9].y) / 2, r[0].z), nz = end ? 1 : -1; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; for (const p of end ? [c, a, b] : [c, b, a]) { pos.push(p.x, p.y, p.z); nor.push(0, 0, nz); uv.push(...painter.uv(v, p.x, p.y)); } } }
  // днище и колёсные арки — отдельная матово-чёрная поверхность без лака
  const u0 = pos.length; emit(ringBot, () => 'top'); const under = new THREE.BufferGeometry(), up = pos.splice(u0), un = nor.splice(u0); uv.length = (u0 / 3) * 2;
  under.setAttribute('position', new THREE.Float32BufferAttribute(up, 3)); under.setAttribute('normal', new THREE.Float32BufferAttribute(un, 3)); under.setAttribute('color', new THREE.Float32BufferAttribute(up.map(() => 0.008), 3)); under.setAttribute('aFx', new THREE.Float32BufferAttribute(new Float32Array((up.length / 3) * 2), 2)); under.computeBoundingSphere();

  // — кабина —
  const cz: number[] = [], m = lod ? 14 : 38; for (let i = 0; i <= m; i++) cz.push(lerp(P.z0, P.z1, i / m));
  const cab = cz.map((z) => { const c = P.cabin(z), h = c.y - c.belt, r: Pt[] = [[c.wb, c.belt - 0.05], [c.wb, c.belt], [lerp(c.wb, c.wt, 0.5), c.belt + h * 0.5], [c.wt, c.belt + h * 0.88], [c.wt * 0.955, c.belt + h * 0.965], [c.wt * 0.86, c.y], [c.wt * 0.5, c.y + 0.012 * (h > 0.1 ? 1 : 0)], [0, c.y + 0.018 * (h > 0.1 ? 1 : 0)]], v = r.map(([x, y]) => new THREE.Vector3(x, y, z)); return [...v, ...v.slice(0, -1).reverse().map((p) => new THREE.Vector3(-p.x, p.y, p.z))]; });
  emit(cab, (_a, nn, z) => { const x = Math.abs(nn.x); if (x > Math.abs(nn.y) * 0.8 && x > Math.abs(nn.z) * 0.8) return 'side'; if (z < sp.glassF[1] + 0.05) return 'top'; return sp.rearSteep && z > sp.glassR[0] - 0.02 ? 'rear' : 'top'; });

  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeBoundingSphere(); return { body: g, under };
}

function paint(sp: CarSpec, color: string, skin: SkinId, res: number, plate: string) {
  const base = skin === 'gold' ? { color: '#d99a1c', rough: 0.2, metal: 1 } : skin === 'chrome' ? { color: '#d9dfe3', rough: 0.07, metal: 1 } : skin === 'neon' ? { color: '#0c1116', rough: 0.25, metal: 0.4 } : { color, rough: 0.34, metal: 0.12 };
  const p = new CarPainter(sp.L, sp.W / 2 + 0.02, sp.H, base, res), P = profile(sp), neon = skin === 'neon';
  const ink = { dark: { color: '#15181a', rough: 0.7, metal: 0 }, chrome: { color: '#e3e7e9', rough: 0.12, metal: 1 }, line: neon ? { color: '#5af5e2', rough: 0.4, metal: 0, glow: '#22d8c4' } : { color: 'rgba(8,10,12,0.72)', rough: 0.8, metal: 0 }, glass: { color: '#0b1116', rough: 0.05, metal: 0 }, white: { color: '#f6f3e6', rough: 0.1, metal: 0, glow: '#fff2cf' }, red: { color: '#a3150d', rough: 0.18, metal: 0, glow: '#ff1f10' }, amber: { color: '#e8881c', rough: 0.25, metal: 0, glow: '#4a2400' } } satisfies Record<string, Ink>;
  sp.paint(p, base.color, ink);
  // остекление строится прямо из профиля кабины, поэтому всегда совпадает с формой
  if (sp.roofBlack) p.on('side').poly([...sampleZ(P.z0, P.z1, 40).map((z): Pt => [z, P.cabin(z).belt + 0.02]), ...sampleZ(P.z1, P.z0, 40).map((z): Pt => [z, P.cabin(z).y + 0.03])], { color: '#0b0f13', rough: 0.08, metal: 0 });
  const lower: Pt[] = [], upper: Pt[] = [];
  for (const z of sampleZ(sp.sideGlass[0], sp.sideGlass[1], 44)) { const c = P.cabin(z), rf = Math.min(P.cabin(z - 0.1).y, c.y, P.cabin(z + 0.1).y), top = c.belt + (rf - c.belt) * 0.86; if (top - c.belt > 0.06) { lower.push([z, c.belt + 0.03]); upper.push([z, Math.max(top, c.belt + 0.05)]); } }
  if (lower.length > 2) { const poly = [...lower, ...upper.reverse()]; p.on('side').line(poly, 0.035, sp.roofBlack ? ink.dark : ink.dark, true, 0.03).poly(poly, ink.glass, 0.035); for (const z of sp.pillars) p.poly([[z - 0.035, P.cabin(z).belt], [z + 0.035, P.cabin(z).belt], [z + 0.03, P.cabin(z).y - 0.02], [z - 0.02, P.cabin(z).y - 0.02]], ink.dark); }
  const glassTop = (a: number, b: number) => { const l = sampleZ(a, b, 14), f = (z: number) => P.cabin(z).wt * 0.955 - 0.055; const poly: Pt[] = [...l.map((z): Pt => [z, -f(z)]), ...l.reverse().map((z): Pt => [z, f(z)])]; p.on('top').line(poly, 0.03, ink.dark, true, 0.05).poly(poly, ink.glass, 0.06); };
  glassTop(...sp.glassF);
  if (sp.rearSteep) { const [a, b] = sp.glassR, c0 = P.cabin(a), c1 = P.cabin(b), y0 = c1.belt + 0.08, y1 = c0.y - 0.05; const poly: Pt[] = [[-c1.wb + 0.13, y0], [c1.wb - 0.13, y0], [c0.wt - 0.12, y1], [-c0.wt + 0.12, y1]]; p.on('rear').line(poly, 0.035, ink.dark, true, 0.05).poly(poly, ink.glass, 0.06); } else glassTop(...sp.glassR);
  if (sp.plate) { p.on('rear').rect(-0.26, sp.plate - 0.06, 0.52, 0.125, { color: '#f4f4ee', rough: 0.5, metal: 0, glow: '#2a2a26' }, 0.015).line([[-0.25, sp.plate - 0.05], [0.25, sp.plate - 0.05], [0.25, sp.plate + 0.055], [-0.25, sp.plate + 0.055]], 0.006, { color: '#15181a' }, true, 0.01).text(plate, 0, sp.plate - 0.002, 0.094, { color: '#15181a' }); p.on('front').rect(-0.24, sp.sill + 0.05, 0.48, 0.1, { color: '#f4f4ee', rough: 0.5, metal: 0 }, 0.012).text(plate, 0, sp.sill + 0.098, 0.078, { color: '#15181a' }); }
  if (skin === 'stock') p.grime(sp === CAR_SPECS.hatch || sp === CAR_SPECS.suv ? 0.42 : 0.14);
  // чёрное пятно под днище
  p.on('front').rect(-1.2, -0.02, 2.4, 0.022, { color: '#0a0b0c', rough: 0.95, metal: 0 });
  return p;
}
const sampleZ = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

/** Колесо: шина точением, диск — по стилю машины. Ось вращения — X, наружу смотрит +X */
export function wheelGeometry(w: CarSpec['wheel'], lod = 0) {
  const g = new GeoBuilder(), { r, w: W } = w, R = r * 0.66, seg = lod ? 14 : 30, tyre = '#17191b', side: [number, number, number] = [0, 0, -Math.PI / 2];
  const knob = w.style === 'offroad';
  g.lathe([[R * 0.96, -W / 2 + 0.02], [r * 0.9, -W / 2], [r * 0.985, -W * 0.38], [r, -W * 0.2], [r, W * 0.2], [r * 0.985, W * 0.38], [r * 0.9, W / 2], [R * 0.96, W / 2 - 0.02]], seg, 0, 0, 0, tyre, { r: side });
  if (knob && !lod) for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; for (const s of [-1, 1]) g.box(W * 0.34, 0.035, 0.05, s * W * 0.27, 0, 0, tyre, { r: [a + s * 0.06, 0, 0], s: [1, 1, 1] }); }
  if (w.style === 'white') g.lathe([[r * 0.88, W / 2 + 0.004], [r * 0.7, W / 2 + 0.002]], seg, 0, 0, 0, '#f3eee2', { r: side });
  if (w.style === 'race') g.torus(r * 0.83, 0.008, W / 2 + 0.002, 0, 0, '#ffd23a', { r: [0, 1.5708, 0], seg: 30 });
  const deep = w.style === 'steel' || w.style === 'white' ? 0.03 : 0.07, x = W / 2 - deep;
  g.cyl(R, R, 0.02, seg, 0, 0, 0, '#101213', { r: side }); g.lathe([[R, W / 2 - 0.03], [R * 0.98, W / 2 - 0.012], [R * 0.86, x]], seg, 0, 0, 0, w.rim, { r: side });
  const spoke = (n: number, wd: number, tw = 0, inner = 0.1) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; g.geo(spokeGeo(R * inner, R * 0.95, wd, tw), x - 0.004, 0, 0, w.rim, { r: [a, 0, 0] }); } };
  if (w.style === 'steel') { g.lathe([[R * 0.88, x + 0.01], [R * 0.55, x], [R * 0.3, x + 0.025], [0.001, x + 0.02]], seg, 0, 0, 0, w.rim, { r: side }); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; g.cyl(0.02, 0.02, 0.01, 8, x + 0.012, Math.cos(a) * R * 0.68, Math.sin(a) * R * 0.68, '#15181a', { r: side }); } }
  else if (w.style === 'white') { g.sphere(R * 0.8, x - 0.02, 0, 0, w.rim, { s: [0.32, 1, 1], seg: 18 }); g.cyl(0.03, 0.03, 0.02, 10, x + R * 0.22, -0.01, 0, '#b3322a', { r: side }); }
  else if (w.style === 'offroad') { spoke(6, 0.07); g.cyl(R * 0.3, R * 0.34, 0.06, 12, x + 0.01, -0.03, 0, w.rim, { r: side }); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.ball(0.011, W / 2 - 0.008, Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.92, '#c9cdd0', { d: 0 }); } }
  else if (w.style === 'multi') { spoke(14, 0.016); g.cyl(R * 0.2, R * 0.2, 0.03, 14, x + 0.005, -0.015, 0, w.rim, { r: side }); }
  else if (w.style === 'five') { for (const o of [-0.1, 0.1]) for (let i = 0; i < 5; i++) g.geo(spokeGeo(R * 0.12, R * 0.95, 0.026, 0), x - 0.004, 0, 0, w.rim, { r: [(i / 5) * 6.283 + o, 0, 0] }); g.cyl(R * 0.2, R * 0.2, 0.03, 12, x, -0.015, 0, '#d8a520', { r: side }); }
  else if (w.style === 'aero') { g.lathe([[R * 0.86, x + 0.03], [R * 0.5, x + 0.05], [0.001, x + 0.045]], seg, 0, 0, 0, w.rim, { r: side }); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; g.geo(spokeGeo(R * 0.42, R * 0.84, 0.035, 0.4), x + 0.045, 0, 0, '#14191c', { r: [a, 0, 0] }); } g.torus(R * 0.36, 0.008, x + 0.05, 0, 0, '#48f0dc', { r: [0, 1.5708, 0], e: 1.6, seg: 20 }); }
  else if (w.style === 'race') { spoke(10, 0.022); g.cyl(R * 0.16, R * 0.2, 0.07, 6, x + 0.02, -0.035, 0, '#c8372a', { r: side }); }
  else { spoke(9, 0.032, 0.35); g.cyl(R * 0.18, R * 0.2, 0.05, 12, x + 0.005, -0.025, 0, '#c8372a', { r: side }); }
  return g.build();
}
/** Спица в плоскости YZ, twist закручивает её как лопатку турбины */
function spokeGeo(r0: number, r1: number, w: number, twist: number) {
  const v: number[] = [], t = 0.016, p = (r: number, s: number, x: number) => { const a = twist * ((r - r0) / (r1 - r0)); const y = r, z = s * w * (1.25 - 0.4 * ((r - r0) / (r1 - r0))); return [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]; };
  const n = twist ? 3 : 1; for (let i = 0; i < n; i++) { const a = lerp(r0, r1, i / n), b = lerp(r0, r1, (i + 1) / n), A = p(a, -1, t), B = p(a, 1, t), C = p(b, 1, t), D = p(b, -1, t), E = p(a, -1, -t), F = p(a, 1, -t), G = p(b, 1, -t), H = p(b, -1, -t); for (const q of [[A, D, C], [A, C, B], [B, C, G], [B, G, F], [E, H, D], [E, D, A]]) for (const k of q) v.push(...k); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}

/** Готовая машина: кузов, навеска, четыре колеса, свет */
export class CarModel {
  readonly root = new THREE.Group();
  readonly body = new THREE.Group();
  readonly wheels: THREE.Group[] = [];
  readonly spec: CarSpec;
  readonly reveal: Reveal = { value: new THREE.Vector4(0, 0, 0, 0) };
  private inv = { value: new THREE.Matrix4() };
  private tex: ReturnType<CarPainter['textures']>;
  private bodyMat: THREE.MeshPhysicalMaterial; private trimMat: THREE.MeshStandardMaterial; private brakeMat: THREE.MeshBasicMaterial; private revMat: THREE.MeshBasicMaterial;
  private geos: THREE.BufferGeometry[] = [];
  brake = 0; reverse = 0;

  constructor(readonly id: VehicleId, readonly skin: SkinId = 'stock', color?: string, lod = 0) {
    const sp = (this.spec = CAR_SPECS[id]), c = color ?? VEHICLES[id].paint, p = paint(sp, c, skin, lod ? 0.4 : 1, lod ? 'R 2 H' : 'ДОМ 001');
    this.tex = p.textures();
    this.bodyMat = patch(new THREE.MeshPhysicalMaterial({ map: this.tex.map, roughnessMap: this.tex.mr, metalnessMap: this.tex.mr, roughness: 1, metalness: 1, emissiveMap: this.tex.glow, emissive: 0xffffff, emissiveIntensity: 1, clearcoat: lod ? 0 : 0.85, clearcoatRoughness: 0.06, envMapIntensity: 1.15 }), REVEAL(this.reveal, this.inv));
    const rv = REVEAL(this.reveal, this.inv); this.trimMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.22 }), { fx: true, ...rv });
    this.brakeMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); this.revMat = this.brakeMat.clone();
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, shadow = true) => { this.geos.push(geo); const o = new THREE.Mesh(geo, m); o.castShadow = shadow; o.receiveShadow = shadow; parent.add(o); return o; };
    const shell = loft(sp, p, lod); add(shell.body, this.bodyMat, this.body); add(shell.under, this.trimMat, this.body);
    if (!lod) { const g = new GeoBuilder(); sp.extras(g, c); for (const [x, y] of sp.exhaust) g.cyl(0.045, 0.045, 0.14, 12, x, y - 0.07, sp.L / 2 + 0.02, '#9aa0a4', { r: [1.5708, 0, 0] }).cyl(0.034, 0.034, 0.145, 10, x, y - 0.0725, sp.L / 2 + 0.024, '#0a0a0a', { r: [1.5708, 0, 0] }); const tb = new THREE.Mesh(g.build(), this.trimMat); this.geos.push(tb.geometry); tb.castShadow = true; tb.receiveShadow = true; this.body.add(tb); }
    // глухая перегородка между колёсами: без неё сбоку сквозь арки видно траву
    const core = new GeoBuilder(), ra = sp.wheel.r * 1.17, inner = (sp.wheel.track - sp.wheel.w / 2 - 0.05) * 2; for (const z of [sp.wheel.f, sp.wheel.b]) core.box(inner, sp.wheel.r + ra - sp.sill - 0.02, ra * 2 + 0.04, 0, sp.sill + 0.01, z, '#050607'); add(core.build(), this.trimMat, this.body, false);
    const wg = wheelGeometry(sp.wheel, lod);
    for (const [z, front] of [[sp.wheel.f, 1], [sp.wheel.b, 0]] as const) for (const s of [-1, 1]) { const hub = new THREE.Group(), w = new THREE.Mesh(wg, this.trimMat); w.castShadow = w.receiveShadow = true; if (s < 0) w.rotation.y = Math.PI; hub.position.set(s * sp.wheel.track, sp.wheel.r, z); const spin = new THREE.Group(); spin.add(w); hub.add(spin); hub.userData = { front, side: s, spin }; this.wheels.push(hub); this.root.add(hub); }
    this.geos.push(wg);
    // стоп-сигналы и задний ход: светящиеся накладки, видны только когда нужны
    const lamp = (pts: Pt[], m: THREE.Material, mirror = true) => { for (const k of mirror ? [1, -1] : [1]) { const q = new GeoBuilder(), xs = pts.map((a) => a[0] * k), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...pts.map((a) => a[1])), y1 = Math.max(...pts.map((a) => a[1])); q.box(x1 - x0 + 0.03, y1 - y0 + 0.03, 0.02, (x0 + x1) / 2, y0 - 0.015, sp.L / 2 + 0.02, '#ffffff'); add(q.build(), m, this.body, false); } };
    lamp(sp.tail, this.brakeMat, sp.tail[0][0] > 0); const tx = Math.max(...sp.tail.map((a) => a[0])), ty = Math.min(...sp.tail.map((a) => a[1])); lamp([[tx - 0.24, ty - 0.12], [tx - 0.06, ty - 0.12], [tx - 0.06, ty - 0.06], [tx - 0.24, ty - 0.06]], this.revMat);
    this.root.add(this.body);
  }
  get headlights(): [number, number, number] { return [this.spec.W * 0.34, lerp(this.spec.sill, this.spec.top[0][1], 0.7), -this.spec.L / 2]; }
  get length() { return this.spec.L; }

  /** lights: 0 днём … 1 ночью */
  lights(k: number, dt: number, braking: number, reversing: number) {
    this.brake += (braking - this.brake) * Math.min(1, dt * 14); this.reverse += (reversing - this.reverse) * Math.min(1, dt * 14);
    this.bodyMat.emissiveIntensity = 0.35 + k * 2.6; this.brakeMat.color.setRGB(3.4 * this.brake, 0.16 * this.brake, 0.08 * this.brake); this.revMat.color.setRGB(2.4 * this.reverse, 2.3 * this.reverse, 2 * this.reverse);
  }
  syncReveal() { if (this.reveal.value.y !== 0) this.inv.value.copy(this.root.matrixWorld).invert(); }
  tint(c: THREE.ColorRepresentation) { this.bodyMat.color.set(c); }
  dispose() { CarPainter.dispose(this.tex); this.bodyMat.dispose(); this.trimMat.dispose(); this.brakeMat.dispose(); this.revMat.dispose(); for (const g of this.geos) g.dispose(); }
}
