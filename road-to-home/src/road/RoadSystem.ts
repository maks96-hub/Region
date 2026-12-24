import * as THREE from 'three';
import type { LocationManager } from '../location/LocationManager';
import { lookOf } from '../location/LocationManager';
import { grassMat, roadMat, structMat, terrainMat } from '../engine/materials';
import { getProp, type PropModel } from '../environment/props/library';
import { clamp, lerp, noise2, rng } from '../core/math';
import type { QualityProfile } from '../engine/quality';
import { GOAL } from '../config/route';
import { CHUNK, ROWS, RoadPath, STEP, type Feature } from './RoadPath';
import { ChunkBuilder, COLS, createBuffers, type Buffers } from './ChunkBuilder';

interface Chunk {
  idx: number; group: THREE.Group; buf: Buffers; terrain: THREE.Mesh; road: THREE.Mesh;
  struct: THREE.Mesh | null; signs: THREE.Mesh[]; props: Array<{ mesh: THREE.InstancedMesh; model: PropModel }>;
  grass: THREE.InstancedMesh | null; feats: Feature[]; lod: number;
}

/** Переиспользует InstancedMesh между чанками, чтобы за часы эфира не копить мусор в видеопамяти */
class InstancePool {
  private free = new Map<string, THREE.InstancedMesh[]>();
  created = 0;
  take(model: PropModel, n: number) {
    let cap = 16; while (cap < n) cap *= 2;
    const key = model.id + cap, list = this.free.get(key);
    let m = list?.pop();
    if (!m) {
      m = new THREE.InstancedMesh(model.near, model.mat, cap);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
      m.castShadow = model.shadow; m.receiveShadow = true; m.userData.key = key; this.created++;
    }
    m.count = n; m.visible = true;
    return m;
  }
  give(m: THREE.InstancedMesh) {
    m.removeFromParent();
    const key = m.userData.key as string, list = this.free.get(key) ?? [];
    if (list.length < 10) { list.push(m); this.free.set(key, list); } else m.dispose();
  }
  /** Локация сменилась — выкидываем то, чем давно не пользовались */
  trim() { for (const l of this.free.values()) while (l.length > 3) l.pop()!.dispose(); }
}

function grassGeometry() {
  const r = rng(5), pos: number[] = [], tip: number[] = [], nor: number[] = [];
  for (let i = 0; i < 6; i++) {
    const a = r() * 6.28, d = r() * 0.34, x = Math.cos(a) * d, z = Math.sin(a) * d, y = r() * 6.28, w = 0.045 + r() * 0.03, h = 0.65 + r() * 0.5, lean = 0.12 + r() * 0.3;
    const dx = Math.cos(y) * w, dz = Math.sin(y) * w, lx = -Math.sin(y) * lean, lz = Math.cos(y) * lean;
    const v = [[x - dx, 0, z - dz, 0], [x + dx, 0, z + dz, 0], [x - dx * 0.7 + lx * 0.35, h * 0.55, z - dz * 0.7 + lz * 0.35, 0.55], [x + dx * 0.7 + lx * 0.35, h * 0.55, z + dz * 0.7 + lz * 0.35, 0.55], [x + lx, h, z + lz, 1]];
    for (const k of [0, 1, 2, 1, 3, 2, 2, 3, 4]) { pos.push(v[k][0], v[k][1], v[k][2]); tip.push(v[k][3]); nor.push(0, 1, 0); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aTip', new THREE.Float32BufferAttribute(tip, 1));
  return g;
}

/** Бесконечная дорога: держит вокруг машины кольцо из участков по 160 м и достраивает их на ходу */
export class RoadSystem {
  readonly root = new THREE.Group();
  readonly path: RoadPath;
  private builder: ChunkBuilder;
  private chunks = new Map<number, Chunk>();
  private spare: Chunk[] = [];
  private pool = new InstancePool();
  private grassBase = grassGeometry();
  private grassFree: THREE.InstancedMesh[] = [];
  private us = new Float32Array(COLS);
  private lastCenter = NaN;
  private lastBiome = '';
  q: QualityProfile;
  ahead = 9;

  constructor(private loc: LocationManager, q: QualityProfile) {
    this.q = q; this.path = new RoadPath(loc); this.builder = new ChunkBuilder(this.path, loc);
    this.root.name = 'road';
  }

  get chunkCount() { return this.chunks.size; }
  get pooled() { return this.pool.created; }

  private make(): Chunk {
    const buf = createBuffers(), group = new THREE.Group();
    const terrain = new THREE.Mesh(buf.terrain, terrainMat), road = new THREE.Mesh(buf.road, roadMat);
    terrain.receiveShadow = true; terrain.castShadow = true; road.receiveShadow = true;
    group.add(terrain, road);
    return { idx: 0, group, buf, terrain, road, struct: null, signs: [], props: [], grass: null, feats: [], lod: -1 };
  }

  private build(idx: number) {
    const c = this.spare.pop() ?? this.make(), pc = this.path.chunk(idx), s0 = idx * CHUNK;
    c.idx = idx; c.lod = -1;
    c.feats = this.path.featuresBetween(s0 - 140, s0 + CHUNK + 140);
    this.builder.terrain(idx, pc, c.buf, c.feats);
    this.builder.road(idx, pc, c.buf);
    const st = this.builder.structures(idx, pc, c.feats);
    if (st.geo) { c.struct = new THREE.Mesh(st.geo, structMat); c.struct.castShadow = c.struct.receiveShadow = true; c.group.add(c.struct); }
    for (const m of st.signs) { m.castShadow = true; c.signs.push(m); c.group.add(m); }
    const placed = this.builder.scatter(idx, pc, c.buf.terrain.attributes.position.array as Float32Array, c.feats, this.q.density);
    for (const p of placed.values()) {
      const n = p.m.length / 16; if (!n) continue;
      const model = getProp(p.p), mesh = this.pool.take(model, n);
      (mesh.instanceMatrix.array as Float32Array).set(p.m); mesh.instanceMatrix.needsUpdate = true;
      (mesh.instanceColor!.array as Float32Array).set(p.tint); mesh.instanceColor!.needsUpdate = true;
      mesh.geometry = model.near; mesh.computeBoundingSphere();
      if (mesh.boundingSphere) mesh.boundingSphere.radius += 2;
      c.props.push({ mesh, model }); c.group.add(mesh);
    }
    c.group.position.set(pc.x[0], 0, pc.z[0]);
    c.group.updateMatrixWorld(true);
    this.chunks.set(idx, c); this.root.add(c.group);
  }

  private recycle(c: Chunk) {
    this.chunks.delete(c.idx); this.root.remove(c.group);
    for (const p of c.props) this.pool.give(p.mesh);
    c.props = [];
    if (c.struct) { c.struct.geometry.dispose(); c.group.remove(c.struct); c.struct = null; }
    for (const m of c.signs) { m.userData.dispose(); c.group.remove(m); }
    c.signs = [];
    this.dropGrass(c);
    if (this.spare.length < 4) this.spare.push(c); else { c.buf.terrain.dispose(); c.buf.road.dispose(); }
  }

  private dropGrass(c: Chunk) { if (c.grass) { c.group.remove(c.grass); this.grassFree.push(c.grass); c.grass = null; } }

  private buildGrass(c: Chunk) {
    const cap = this.q.grass; if (!cap) return;
    let mesh = this.grassFree.pop();
    if (!mesh || mesh.instanceMatrix.count < cap) {
      mesh?.geometry.dispose(); mesh?.dispose();
      const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'aTip']) g.setAttribute(n, this.grassBase.attributes[n]);
      g.setAttribute('aTint', new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3));
      mesh = new THREE.InstancedMesh(g, grassMat, cap); mesh.receiveShadow = true; mesh.frustumCulled = true;
    }
    const pc = this.path.chunk(c.idx), M = mesh.instanceMatrix.array as Float32Array, T = mesh.geometry.attributes.aTint.array as Float32Array, tp = c.buf.terrain.attributes.position.array as Float32Array;
    const r = rng(c.idx * 131 + 9), ox = pc.x[0], oz = pc.z[0]; let n = 0;
    for (let i = 0; i < cap; i++) {
      const row = r() * ROWS, k = Math.min(ROWS - 1, Math.floor(row)), t = row - k, s = c.idx * CHUNK + row * STEP, m = this.loc.mix(s), pick = r() < m.t ? m.b : m.a;
      const q = r(), side = r() < 0.66 ? -1 : 1, half = pc.half[k], u = side * (half + 0.95 + (side < 0 ? q * q * 46 : q * 13)), r1 = r(), r2 = r(), r3 = r();
      if (r1 > pick.grass.density * (0.45 + 0.9 * noise2(s / 9, u / 9))) continue;
      if (s > GOAL - 20 && Math.abs(u) < 30) continue;
      let bad = false; for (const f of c.feats) if (s > f.from - 6 && s < f.to + 6 && (f.type === 'bridge' || Math.abs(u) < half + 9)) { bad = true; break; }
      if (bad) continue;
      this.builder.columns(half, this.us);
      const y = ChunkBuilder.sample(tp, this.us, row, u); if (y < 1) continue;
      const h = lerp(pc.h[k], pc.h[k + 1], t), x = lerp(pc.x[k], pc.x[k + 1], t) - ox + Math.cos(h) * u, z = lerp(pc.z[k], pc.z[k + 1], t) - oz + Math.sin(h) * u;
      const sc = 0.8 + r2 * 0.6, hh = pick.grass.height * (0.7 + r3 * 0.8) * (side > 0 ? 0.62 : 1), a = r2 * 40, cs = Math.cos(a) * sc, sn = Math.sin(a) * sc, o = n * 16;
      M[o] = cs; M[o + 1] = 0; M[o + 2] = -sn; M[o + 3] = 0; M[o + 4] = 0; M[o + 5] = hh; M[o + 6] = 0; M[o + 7] = 0; M[o + 8] = sn; M[o + 9] = 0; M[o + 10] = cs; M[o + 11] = 0; M[o + 12] = x; M[o + 13] = y - 0.04; M[o + 14] = z; M[o + 15] = 1;
      const l = lookOf(pick.id), v = clamp(noise2(s / 14 + 50, u / 14) * 1.3 - 0.15 + (r1 % 0.1) * 2, 0, 1);
      T[n * 3] = lerp(l.grassA.r, l.grassB.r, v); T[n * 3 + 1] = lerp(l.grassA.g, l.grassB.g, v); T[n * 3 + 2] = lerp(l.grassA.b, l.grassB.b, v); n++;
    }
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true; mesh.geometry.attributes.aTint.needsUpdate = true;
    mesh.boundingSphere = c.buf.road.boundingSphere!.clone(); mesh.boundingSphere.radius += 50;
    c.grass = mesh; c.group.add(mesh);
  }

  /** Вызывается каждый кадр. Строит не больше одного участка за кадр, чтобы не было рывков */
  update(s: number, speed: number, budget = 1) {
    // вид сбоку: мир нужен по обе стороны от машины, с запасом в сторону движения
    const center = Math.floor(s / CHUNK), rev = speed < -5, side = Math.floor(this.ahead / 2), min = center - side - (rev ? 1 : 0), max = center + side + (rev ? 0 : 1);
    for (const c of [...this.chunks.values()]) if (c.idx < min || c.idx > max) this.recycle(c);
    let left = budget;
    const order: number[] = []; for (let d = 0; d <= max - center; d++) { order.push(center + d); if (d > 0 && center - d >= min) order.push(center - d); }
    for (const i of order) { if (left <= 0) break; if (!this.chunks.has(i)) { this.build(i); left--; } }
    let grassLeft = left > 0 || budget > 1 ? Math.max(1, left) : 0;
    for (const i of [center, center + 1, center - 1]) { const c = this.chunks.get(i); if (c && !c.grass && grassLeft > 0 && this.q.grass) { this.buildGrass(c); grassLeft--; } }
    if (center !== this.lastCenter) {
      this.lastCenter = center; this.path.prune(min - 2, max + 2);
      const b = this.loc.at(s).biome.id; if (b !== this.lastBiome) { this.lastBiome = b; this.pool.trim(); }
      for (const c of this.chunks.values()) if (c.grass && (c.idx < center - 1 || c.idx > center + 1)) this.dropGrass(c);
    }
    for (const c of this.chunks.values()) {
      const d = c.idx - center, lod = Math.abs(d) <= this.q.lodNear ? 0 : Math.abs(d) <= 3 ? 1 : 2;
      if (lod === c.lod) continue;
      c.lod = lod;
      for (const p of c.props) { p.mesh.geometry = lod === 0 ? p.model.near : p.model.far; p.mesh.visible = !(p.model.small && lod === 2); p.mesh.castShadow = p.model.shadow && lod < 2; }
    }
  }

  get ready() { return this.chunks.size >= Math.floor(this.ahead / 2) * 2 + 1; }
  /** Полностью перестраивает мир вокруг точки s: телепорт, старт, загрузка сохранения */
  teleport(s: number, sync = false) {
    for (const c of [...this.chunks.values()]) this.recycle(c);
    this.path.reset(); this.path.chunk(Math.floor(s / CHUNK)); this.lastCenter = NaN;
    if (sync) this.update(s, 0, 99);
  }
  /** Дорога впереди поменялась: выбрасываем участки начиная с метра s */
  rebuildFrom(s: number) {
    const idx = Math.floor(s / CHUNK); for (const c of [...this.chunks.values()]) if (c.idx >= idx) this.recycle(c);
    this.path.invalidateFrom(idx);
  }
  rebuildAll(s: number) { for (const c of [...this.chunks.values()]) this.recycle(c); for (const g of this.grassFree) { g.geometry.dispose(); g.dispose(); } this.grassFree = []; this.lastCenter = NaN; this.update(s, 0, 99); }

  shift(dx: number, dz: number) {
    this.path.shift(dx, dz);
    for (const c of this.chunks.values()) { c.group.position.x += dx; c.group.position.z += dz; c.group.updateMatrixWorld(true); }
  }

  /** Высота земли в точке (s, u) — нужна камере, животным и камням */
  groundAt(s: number, u: number) {
    const idx = Math.floor(s / CHUNK), c = this.chunks.get(idx); if (!c) return this.path.elevation(s);
    const row = (s - idx * CHUNK) / STEP, pc = this.path.chunk(idx); this.builder.columns(pc.half[Math.min(ROWS, Math.floor(row))], this.us);
    return ChunkBuilder.sample(c.buf.terrain.attributes.position.array as Float32Array, this.us, row, u);
  }
  /** Мировая точка на дороге со смещением вбок */
  point(s: number, u: number, out: THREE.Vector3) { const f = this.path.frame(s); return out.set(f.x + Math.cos(f.heading) * u, f.y, f.z + Math.sin(f.heading) * u); }
}
