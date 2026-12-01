import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Batcher, M, mat, texMat, planeTextures, roundBoxGeo, boxGeo, quality } from './materials.js';
import { BUILDING } from './data.js';

// Двор, парк, дорога и город вокруг дома.
// Возвращает группу и материалы, которые «загораются» вечером.

const HW = BUILDING.width / 2;
const HD = BUILDING.depth / 2;

function seeded(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

// ---------- простой шум для «живых» крон ----------
function hash3(x, y, z) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise3(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const u = (t) => t * t * (3 - 2 * t);
  let v = 0;
  for (let dx = 0; dx < 2; dx++)
    for (let dy = 0; dy < 2; dy++)
      for (let dz = 0; dz < 2; dz++) {
        const w = (dx ? u(fx) : 1 - u(fx)) * (dy ? u(fy) : 1 - u(fy)) * (dz ? u(fz) : 1 - u(fz));
        v += w * hash3(ix + dx, iy + dy, iz + dz);
      }
  return v;
}

// Крона: несколько «облаков» листвы с шумом и градиентом цвета (снизу темнее)
function canopyGeo(seed, colorA, colorB, blobs = 6, detail = 3) {
  const r = seeded(seed);
  const parts = [];
  for (let i = 0; i < blobs; i++) {
    const g = new THREE.IcosahedronGeometry(1, detail);
    const a = r() * Math.PI * 2;
    const rad = i === 0 ? 0 : 0.55 + r() * 0.35;
    const cx = Math.cos(a) * rad;
    const cz = Math.sin(a) * rad;
    const cy = i === 0 ? 0 : (r() - 0.3) * 0.7;
    const sc = i === 0 ? 1.05 : 0.6 + r() * 0.3;
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), y = p.getY(k), z = p.getZ(k);
      // два октава шума: крупные «облака» листвы + мелкие пучки
      const n = 0.74 + noise3(x * 2.3 + seed, y * 2.3 + i, z * 2.3) * 0.42 + noise3(x * 7 + i, y * 7 + seed, z * 7) * 0.16;
      p.setXYZ(k, cx + x * sc * n, cy + y * sc * n * 0.9, cz + z * sc * n);
    }
    parts.push(g);
  }
  let g = mergeGeometries(parts);
  g.deleteAttribute('uv');
  g = mergeVertices(g);
  g.computeVertexNormals();
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const A = new THREE.Color(colorA);
  const B = new THREE.Color(colorB);
  const c = new THREE.Color();
  for (let k = 0; k < p.count; k++) {
    const t = THREE.MathUtils.clamp((p.getY(k) + 1.1) / 2.2, 0, 1);
    c.copy(A).lerp(B, t);
    const j = (hash3(p.getX(k) * 9, p.getY(k) * 9, p.getZ(k) * 9) - 0.5) * 0.12;
    col[k * 3] = c.r + j;
    col[k * 3 + 1] = c.g + j;
    col[k * 3 + 2] = c.b + j * 0.5;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

function coniferGeo(seed) {
  const parts = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.ConeGeometry(1.1 - i * 0.18, 1.3, 14, 3);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const n = 0.85 + noise3(p.getX(k) * 3 + seed, p.getY(k) * 3 + i, p.getZ(k) * 3) * 0.3;
      p.setXYZ(k, p.getX(k) * n, p.getY(k) + i * 0.62, p.getZ(k) * n);
    }
    parts.push(g);
  }
  let g = mergeGeometries(parts);
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const A = new THREE.Color('#1f4a2c');
  const B = new THREE.Color('#3f7d47');
  const c = new THREE.Color();
  for (let k = 0; k < p.count; k++) {
    c.copy(A).lerp(B, Math.min(1, Math.hypot(p.getX(k), p.getZ(k)) * 0.9));
    col.set([c.r, c.g, c.b], k * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

function trunkGeo() {
  const g = new THREE.CylinderGeometry(0.11, 0.2, 3.2, 10, 4);
  const p = g.attributes.position;
  for (let k = 0; k < p.count; k++) {
    const y = p.getY(k);
    p.setX(k, p.getX(k) + Math.sin(y * 1.4) * 0.06);
  }
  g.translate(0, 1.6, 0);
  // две ветки
  const b1 = new THREE.CylinderGeometry(0.04, 0.08, 1.3, 6);
  b1.rotateZ(0.8);
  b1.translate(0.45, 2.7, 0);
  const b2 = new THREE.CylinderGeometry(0.04, 0.07, 1.1, 6);
  b2.rotateX(-0.8);
  b2.translate(0, 2.9, 0.4);
  const out = mergeGeometries([g, b1, b2]);
  out.computeVertexNormals();
  return out;
}

function barkTexture(birch) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const g = c.getContext('2d');
  const r = seeded(birch ? 5 : 9);
  g.fillStyle = birch ? '#ece8de' : '#5b4636';
  g.fillRect(0, 0, 64, 256);
  for (let i = 0; i < (birch ? 40 : 120); i++) {
    g.fillStyle = birch ? `rgba(30,30,30,${0.5 + r() * 0.4})` : `rgba(30,20,10,${r() * 0.5})`;
    if (birch) g.fillRect(r() * 64, r() * 256, 6 + r() * 16, 2 + r() * 3);
    else g.fillRect(r() * 64, r() * 256, 1 + r() * 2, 10 + r() * 30);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Пучок травы: несколько изогнутых травинок с градиентом
function tuftGeo() {
  const parts = [];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + i;
    const h = 0.22 + (i % 3) * 0.07;
    const g = new THREE.BufferGeometry();
    const w = 0.025;
    const lean = 0.08;
    const v = [-w, 0, 0, w, 0, 0, -w * 0.5, h * 0.55, lean * 0.4, w * 0.5, h * 0.55, lean * 0.4, 0, h, lean];
    const idx = [0, 1, 2, 1, 3, 2, 2, 3, 4];
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setIndex(idx);
    g.rotateY(a);
    g.translate(Math.cos(a) * 0.04, 0, Math.sin(a) * 0.04);
    parts.push(g.toNonIndexed());
  }
  const g = mergeGeometries(parts);
  g.computeVertexNormals();
  // нормали травинок смотрят вверх — так трава освещается ровнее
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.3, 0.95, n.getZ(i) * 0.3);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / 0.36;
    col.set([0.18 + t * 0.25, 0.32 + t * 0.32, 0.1 + t * 0.08], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

function textTexture(text, bg, fg, w = 512, h = 128) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.fillStyle = fg;
  g.font = `700 ${Math.round(h * 0.5)}px "Manrope", "Segoe UI", Arial, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2 + 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildOutdoor() {
  const group = new THREE.Group();
  const night = []; // { material, day, night } — интенсивность свечения
  const rnd = seeded(42);
  const high = quality.high;

  // ---------- Земля ----------
  const grass = planeTextures('grass', 800, 800);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(400, 64), new THREE.MeshStandardMaterial({ ...grass, roughness: 0.95, color: '#ffffff' }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  const flat = (kind, w, d, x, z, y = 0.01, color = '#ffffff', rough = 0.9) => {
    const t = planeTextures(kind, w, d);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ ...t, roughness: rough, color }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    group.add(m);
    return m;
  };
  // плаза вокруг дома
  flat('paving', 34, 30, 0, -1, 0.012);
  // дорожки парка
  flat('paving', 4, 46, 0, 38, 0.011, '#e8e0d0');
  flat('paving', 70, 3.5, 0, 46, 0.012, '#e8e0d0');
  flat('paving', 3, 30, -26, 30, 0.011, '#e8e0d0');
  flat('paving', 3, 30, 26, 30, 0.011, '#e8e0d0');
  // тротуары и дорога
  flat('paving', 400, 4, 0, -19.5, 0.13, '#d8d2c8');
  flat('paving', 400, 4, 0, -36.5, 0.13, '#d8d2c8');
  flat('asphalt', 400, 13, 0, -28, 0.02);
  // парковка
  flat('asphalt', 60, 5.5, 0, -24.3, 0.025, '#b8b8b8');

  const b = new Batcher();
  const white = mat('#eeeeea', { roughness: 0.6 });
  const curb = mat('#b7b2a8', { roughness: 0.8 });
  // бордюры
  b.box(400, 0.15, 0.25, 0, 0.075, -21.5, curb);
  b.box(400, 0.15, 0.25, 0, 0.075, -34.5, curb);
  b.box(34.4, 0.12, 0.2, 0, 0.06, 14, curb);
  b.box(34.4, 0.12, 0.2, 0, 0.06, -16, curb);
  b.box(0.2, 0.12, 30, -17, 0.06, -1, curb);
  b.box(0.2, 0.12, 30, 17, 0.06, -1, curb);
  // разметка
  for (let x = -190; x < 190; x += 6) b.box(3, 0.005, 0.15, x, 0.025, -28, white, 0, 0);
  for (let i = 0; i < 8; i++) b.box(0.5, 0.005, 9, 36 + i * 1, 0.026, -28, white);
  for (let i = 0; i < 11; i++) b.box(0.08, 0.005, 5, -27 + i * 5.4, 0.03, -24.3, white);

  // ---------- Деревья (инстансы) ----------
  const trees = [];
  const okTree = (x, z) => !(Math.abs(x) < 20 && Math.abs(z) < 18) && !(z < -17 && z > -39) && !(Math.abs(x) < 3.5 && z > 14) && !(Math.abs(z - 46) < 2.5);
  for (let i = 0; i < 170; i++) {
    const ang = rnd() * Math.PI * 2;
    const r = 22 + Math.pow(rnd(), 0.7) * 120;
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    if (!okTree(x, z)) continue;
    trees.push({ x, z, s: 0.8 + rnd() * 0.7, kind: rnd() < 0.2 ? 'conifer' : rnd() < 0.35 ? 'birch' : 'leaf' });
  }
  // аллея вдоль дороги и парка
  for (let x = -60; x <= 60; x += 7) trees.push({ x, z: -18.6, s: 0.85, kind: 'leaf' });
  for (let z = 20; z <= 60; z += 6) {
    trees.push({ x: -4, z, s: 0.75, kind: 'birch' });
    trees.push({ x: 4, z, s: 0.75, kind: 'birch' });
  }

  const trunkG = trunkGeo();
  const variants = {
    leaf: [canopyGeo(1, '#1f3f1a', '#5f8f36'), canopyGeo(2, '#26461d', '#6e9a3d'), canopyGeo(3, '#1c3a18', '#557f2f')],
    birch: [canopyGeo(4, '#36561f', '#86a648', 7), canopyGeo(5, '#33521d', '#90ad4f', 7)],
  };
  const trunkMat = new THREE.MeshStandardMaterial({ map: barkTexture(false), roughness: 0.9 });
  const birchMat = new THREE.MeshStandardMaterial({ map: barkTexture(true), roughness: 0.8 });
  const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  const coniferG = coniferGeo(7);

  const groups = new Map();
  const push = (key, geo, material, m) => {
    if (!groups.has(key)) groups.set(key, { geo, material, list: [] });
    groups.get(key).list.push(m);
  };
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  for (const t of trees) {
    q.setFromAxisAngle(up, rnd() * Math.PI * 2);
    if (t.kind === 'conifer') {
      push('trunk', trunkG, trunkMat, new THREE.Matrix4().compose(new THREE.Vector3(t.x, 0, t.z), q, new THREE.Vector3(t.s * 0.8, t.s * 0.6, t.s * 0.8)));
      push('conifer', coniferG, leafMat, new THREE.Matrix4().compose(new THREE.Vector3(t.x, 1.2 * t.s, t.z), q, new THREE.Vector3(1.9 * t.s, 2.6 * t.s, 1.9 * t.s)));
      continue;
    }
    const birch = t.kind === 'birch';
    push(birch ? 'birchTrunk' : 'trunk', trunkG, birch ? birchMat : trunkMat, new THREE.Matrix4().compose(new THREE.Vector3(t.x, 0, t.z), q, new THREE.Vector3(t.s * (birch ? 0.7 : 1), t.s * (birch ? 1.3 : 1), t.s * (birch ? 0.7 : 1))));
    const vs = variants[birch ? 'birch' : 'leaf'];
    const vi = Math.floor(rnd() * vs.length);
    const cs = birch ? 1.5 : 2.3;
    push(`${t.kind}${vi}`, vs[vi], leafMat, new THREE.Matrix4().compose(new THREE.Vector3(t.x, (birch ? 4.8 : 4.3) * t.s, t.z), q, new THREE.Vector3(cs * t.s, cs * t.s * (birch ? 1.4 : 1), cs * t.s)));
  }
  for (const { geo, material, list } of groups.values()) {
    const im = new THREE.InstancedMesh(geo, material, list.length);
    list.forEach((m, i) => im.setMatrixAt(i, m));
    im.castShadow = true;
    im.receiveShadow = true;
    group.add(im);
  }

  // ---------- Трава пучками ----------
  if (high) {
    const tuft = tuftGeo();
    const count = 14000;
    const im = new THREE.InstancedMesh(tuft, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), count);
    const m = new THREE.Matrix4();
    let n = 0;
    for (let i = 0; i < count * 3 && n < count; i++) {
      const x = (rnd() - 0.5) * 120;
      const z = (rnd() - 0.5) * 120;
      if (Math.abs(x) < 17.5 && Math.abs(z + 1) < 15.5) continue;
      if (z < -16.5 && z > -39) continue;
      if (Math.abs(x) < 2.3 && z > 14) continue;
      if (Math.abs(z - 46) < 2) continue;
      const s = 0.7 + rnd() * 0.9;
      m.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(up, rnd() * 6.28), new THREE.Vector3(s, s, s));
      im.setMatrixAt(n++, m);
    }
    im.count = n;
    im.receiveShadow = true;
    group.add(im);
  }

  // ---------- Живые изгороди и клумбы ----------
  const hedgeMat = texMat('grass', '#4b7a35', { roughness: 0.9 });
  const hedge = (w, d, x, z) => b.add(roundBoxGeo(w, 0.9, d, 0.3), hedgeMat, new THREE.Matrix4().setPosition(x, 0.45, z));
  hedge(12, 0.9, -10, 14.6);
  hedge(12, 0.9, 10, 14.6);
  hedge(0.9, 12, -17.6, 6);
  hedge(0.9, 12, 17.6, 6);
  hedge(0.9, 10, -17.6, -9);
  hedge(0.9, 10, 17.6, -9);
  const flowerCols = ['#e94f64', '#f7c948', '#ffffff', '#b06ab3', '#ff8c42'];
  const bed = (x, z, w, d) => {
    b.box(w + 0.3, 0.35, d + 0.3, x, 0.175, z, mat('#8f8a82', { roughness: 0.8 }), 0, 0);
    b.box(w, 0.36, d, x, 0.18, z, mat('#4a3626', { roughness: 1 }), 0, 0);
    for (let i = 0; i < w * d * 14; i++) {
      const fx = x + (rnd() - 0.5) * w;
      const fz = z + (rnd() - 0.5) * d;
      const s = 0.07 + rnd() * 0.05;
      b.add(new THREE.IcosahedronGeometry(1, 0), mat(rnd() < 0.4 ? '#3f6e2f' : flowerCols[Math.floor(rnd() * 5)], { roughness: 0.7 }), new THREE.Matrix4().compose(new THREE.Vector3(fx, 0.4 + rnd() * 0.08, fz), q, new THREE.Vector3(s, s * 0.8, s)));
    }
  };
  bed(-5.5, 12.4, 4, 1.4);
  bed(5.5, 12.4, 4, 1.4);
  bed(-13, -12.6, 5, 1.2);
  bed(13, -12.6, 5, 1.2);

  // ---------- Скамейки, фонари, урны ----------
  const lampGlow = new THREE.MeshStandardMaterial({ color: '#fff5e0', emissive: '#ffd59a', emissiveIntensity: 0.15 });
  night.push({ material: lampGlow, day: 0.15, night: 3.2 });
  const bench = (x, z, ry) => {
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
    const add = (w, h, d, px, py, pz, material) => b.add(roundBoxGeo(w, h, d, 0.01), material, m.clone().multiply(new THREE.Matrix4().setPosition(px, py, pz)));
    for (let i = 0; i < 4; i++) add(1.8, 0.04, 0.1, 0, 0.45, -0.18 + i * 0.12, M.woodLight);
    for (let i = 0; i < 3; i++) add(1.8, 0.1, 0.03, 0, 0.62 + i * 0.12, -0.28, M.woodLight);
    for (const sx of [-0.8, 0.8]) {
      add(0.06, 0.45, 0.5, sx, 0.225, 0, M.darkFrame);
      add(0.06, 0.45, 0.04, sx, 0.68, -0.3, M.darkFrame);
    }
  };
  const lamp = (x, z) => {
    b.add(new THREE.CylinderGeometry(0.06, 0.09, 4.2, 12), M.darkFrame, new THREE.Matrix4().setPosition(x, 2.1, z));
    b.add(new THREE.CylinderGeometry(0.16, 0.2, 0.3, 12), M.darkFrame, new THREE.Matrix4().setPosition(x, 0.15, z));
    b.add(new THREE.CylinderGeometry(0.24, 0.12, 0.12, 16), M.darkFrame, new THREE.Matrix4().setPosition(x, 4.35, z));
    b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16), lampGlow, new THREE.Matrix4().setPosition(x, 4.27, z));
    b.add(new THREE.SphereGeometry(0.09, 12, 8), lampGlow, new THREE.Matrix4().setPosition(x, 4.2, z));
  };
  const bin = (x, z) => {
    b.add(new THREE.CylinderGeometry(0.22, 0.2, 0.75, 16), M.darkFrame, new THREE.Matrix4().setPosition(x, 0.375, z));
    b.add(new THREE.CylinderGeometry(0.23, 0.23, 0.04, 16), M.metal, new THREE.Matrix4().setPosition(x, 0.77, z));
  };
  for (let i = 0; i < 5; i++) {
    const x = -24 + i * 12;
    bench(x, 44, 0);
    bench(x + 6, 48, Math.PI);
    lamp(x + 3, 44.2);
    bin(x + 1.3, 44);
  }
  for (let z = 20; z <= 40; z += 10) {
    bench(-2.6, z, Math.PI / 2);
    bench(2.6, z + 5, -Math.PI / 2);
    lamp(-2.4, z + 5);
    lamp(2.4, z);
  }
  for (let x = -60; x <= 60; x += 15) {
    lamp(x, -21.1);
    lamp(x + 7.5, -34.9);
  }
  for (const [x, z] of [[-15, 12], [15, 12], [-15, -14], [15, -14]]) lamp(x, z);
  bench(-9, 12.8, Math.PI);
  bench(9, 12.8, Math.PI);

  // ---------- Фонтан ----------
  {
    const cx = 0;
    const cz = 32;
    const stone = mat('#cfc6b8', { roughness: 0.6 });
    const ring = new THREE.LatheGeometry([[3.6, 0], [3.9, 0], [3.95, 0.5], [3.7, 0.55], [3.55, 0.45], [3.55, 0.1]].map(([r, y]) => new THREE.Vector2(r, y)), 48);
    b.add(ring, stone, new THREE.Matrix4().setPosition(cx, 0, cz));
    const water = new THREE.Mesh(
      new THREE.CircleGeometry(3.6, 48),
      new THREE.MeshPhysicalMaterial({ color: '#3d7d8f', roughness: 0.03, metalness: 0.1, transmission: 0, clearcoat: 1, envMapIntensity: 1.6 })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(cx, 0.38, cz);
    group.add(water);
    b.add(new THREE.CylinderGeometry(0.35, 0.6, 1.4, 20), stone, new THREE.Matrix4().setPosition(cx, 0.7, cz));
    b.add(new THREE.CylinderGeometry(1.2, 0.5, 0.3, 32), stone, new THREE.Matrix4().setPosition(cx, 1.5, cz));
    const jet = new THREE.MeshStandardMaterial({ color: '#e8f6fb', transparent: true, opacity: 0.55, roughness: 0.1, emissive: '#bfe9ff', emissiveIntensity: 0.1 });
    night.push({ material: jet, day: 0.1, night: 1.5 });
    b.add(new THREE.CylinderGeometry(0.04, 0.1, 2.2, 12), jet, new THREE.Matrix4().setPosition(cx, 2.7, cz));
    b.add(new THREE.SphereGeometry(0.22, 16, 10), jet, new THREE.Matrix4().compose(new THREE.Vector3(cx, 3.8, cz), new THREE.Quaternion(), new THREE.Vector3(1, 0.6, 1)));
    // струи по кругу, бьющие к центру
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(cx + Math.cos(a) * 3.4, 0.45, cz + Math.sin(a) * 3.4),
        new THREE.Vector3(cx + Math.cos(a) * 2.4, 2.1, cz + Math.sin(a) * 2.4),
        new THREE.Vector3(cx + Math.cos(a) * 1.3, 0.4, cz + Math.sin(a) * 1.3)
      );
      b.add(new THREE.TubeGeometry(curve, 16, 0.035, 6), jet, null);
    }
  }

  // ---------- Детская площадка ----------
  {
    const px = -18;
    const pz = 30;
    flat('kitchenTiles', 12, 9, px, pz, 0.02, '#d9714b', 0.9);
    const blue = mat('#2f80c4', { roughness: 0.4 });
    const yellow = mat('#f4c430', { roughness: 0.4 });
    const red = mat('#e04f3c', { roughness: 0.4 });
    // горка с домиком
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.add(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 10), blue, new THREE.Matrix4().setPosition(px + dx * 0.8, 1.4, pz + dz * 0.8));
    b.add(roundBoxGeo(1.8, 0.1, 1.8, 0.03), M.woodLight, new THREE.Matrix4().setPosition(px, 1.5, pz));
    b.add(new THREE.ConeGeometry(1.4, 0.9, 4), red, new THREE.Matrix4().makeRotationY(Math.PI / 4).setPosition(px, 3.2, pz));
    b.add(roundBoxGeo(0.9, 0.06, 2.8, 0.02), yellow, new THREE.Matrix4().makeRotationX(-0.55).setPosition(px, 0.8, pz + 2.1));
    // качели
    const sx = px + 4;
    for (const d of [-1.2, 1.2]) {
      b.add(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), blue, new THREE.Matrix4().makeRotationZ(0.2).setPosition(sx + d - 0.13, 1.25, pz - 0.6));
      b.add(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), blue, new THREE.Matrix4().makeRotationZ(-0.2).setPosition(sx + d + 0.13, 1.25, pz - 0.6));
    }
    b.add(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), blue, new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(sx, 2.5, pz - 0.6));
    for (const d of [-0.6, 0.6]) {
      for (const e of [-0.2, 0.2]) b.add(new THREE.CylinderGeometry(0.008, 0.008, 1.9, 4), M.metal, new THREE.Matrix4().setPosition(sx + d + e, 1.55, pz - 0.6));
      b.add(roundBoxGeo(0.5, 0.05, 0.25, 0.02), red, new THREE.Matrix4().setPosition(sx + d, 0.6, pz - 0.6));
    }
    // песочница
    b.add(roundBoxGeo(3, 0.3, 3, 0.05), M.woodLight, new THREE.Matrix4().setPosition(px - 3.5, 0.15, pz + 2));
    b.add(new THREE.BoxGeometry(2.7, 0.31, 2.7), mat('#e6d3a3', { roughness: 1 }), new THREE.Matrix4().setPosition(px - 3.5, 0.155, pz + 2));
  }

  // ---------- Машины ----------
  const carColors = ['#b8312f', '#f2f2f0', '#22313f', '#7f8c8d', '#2a6fb0', '#16a085', '#1c1c1c', '#c7a26d'];
  const glass = mat('#1b2631', { roughness: 0.05, metalness: 0.6 });
  const tire = mat('#151515', { roughness: 0.9 });
  const rim = mat('#c9ccd0', { roughness: 0.25, metalness: 0.9 });
  const headlight = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff3d0', emissiveIntensity: 0.2 });
  const tail = new THREE.MeshStandardMaterial({ color: '#7a0d0d', emissive: '#ff2a1a', emissiveIntensity: 0.2 });
  night.push({ material: headlight, day: 0.2, night: 2.5 });
  night.push({ material: tail, day: 0.2, night: 1.5 });
  const car = (x, z, ry, color) => {
    const base = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
    const add = (g, m, px, py, pz, rx = 0, rz = 0) => b.add(g, m, base.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz)).setPosition(px, py, pz)));
    const paint = mat(color, { roughness: 0.18, metalness: 0.7, envMapIntensity: 1.4 });
    add(roundBoxGeo(4.3, 0.62, 1.82, 0.22), paint, 0, 0.62, 0);
    add(roundBoxGeo(2.3, 0.6, 1.62, 0.22), paint, -0.25, 1.15, 0);
    add(roundBoxGeo(2.24, 0.48, 1.66, 0.18), glass, -0.25, 1.17, 0);
    for (const dx of [-1.35, 1.35])
      for (const dz of [-0.84, 0.84]) {
        add(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 20), tire, dx, 0.34, dz, Math.PI / 2);
        add(new THREE.CylinderGeometry(0.21, 0.21, 0.25, 16), rim, dx, 0.34, dz, Math.PI / 2);
      }
    for (const dz of [-0.6, 0.6]) {
      add(roundBoxGeo(0.06, 0.12, 0.34, 0.03), headlight, 2.15, 0.72, dz);
      add(roundBoxGeo(0.06, 0.1, 0.36, 0.03), tail, -2.15, 0.75, dz);
    }
  };
  for (let i = 0; i < 11; i++) {
    if (i === 5 || i === 8) continue;
    car(-24.3 + i * 5.4, -24.3, Math.PI / 2 + (rnd() - 0.5) * 0.06, carColors[i % carColors.length]);
  }
  car(-40, -26, 0, '#f2f2f0');
  car(18, -30.2, Math.PI, '#2a6fb0');
  car(70, -26, 0, '#b8312f');

  // ---------- Люди (стилизованные) ----------
  const skin = ['#e8c4a4', '#c99a76', '#8d5a3b', '#f1d3b8'];
  const shirts = ['#2a6fb0', '#e04f3c', '#f4c430', '#2f2f2f', '#ffffff', '#16a085', '#8e44ad'];
  const person = (x, z, ry, s = 1) => {
    const base = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
    const add = (g, m, px, py, pz) => b.add(g, m, base.clone().multiply(new THREE.Matrix4().setPosition(px, py, pz)));
    const pants = mat(rnd() > 0.5 ? '#2c3e50' : '#5d4e3c', { roughness: 0.8 });
    const shirt = mat(shirts[Math.floor(rnd() * shirts.length)], { roughness: 0.8 });
    for (const sx of [-0.09, 0.09]) add(new THREE.CapsuleGeometry(0.07 * s, 0.7 * s, 4, 8), pants, sx * s, 0.45 * s, 0);
    add(new THREE.CapsuleGeometry(0.17 * s, 0.45 * s, 4, 10), shirt, 0, 1.18 * s, 0);
    for (const sx of [-0.23, 0.23]) add(new THREE.CapsuleGeometry(0.05 * s, 0.5 * s, 4, 8), shirt, sx * s, 1.17 * s, 0);
    add(new THREE.SphereGeometry(0.12 * s, 16, 12), mat(skin[Math.floor(rnd() * skin.length)], { roughness: 0.6 }), 0, 1.68 * s, 0);
    add(new THREE.SphereGeometry(0.125 * s, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(rnd() > 0.5 ? '#3b2a1e' : '#c9a15b', { roughness: 0.8 }), 0, 1.7 * s, -0.01);
  };
  const spots = [[-1, 22], [1.2, 27], [0.5, 40], [-9, 45], [-8.2, 45.2], [12, 46.5], [20, 44], [-4, 12.5], [6, -18.8], [-12, -19.6], [22, -19.3], [-18.5, 26], [-15, 32.5], [-13.8, 33.1], [3.2, 35.6], [-2.8, 30.5]];
  spots.forEach(([x, z], i) => person(x, z, rnd() * Math.PI * 2, i === 12 || i === 13 ? 0.6 : 0.95 + rnd() * 0.1));

  // ---------- Соседние дома ----------
  const nbColors = ['#efe6d6', '#e6d3bd', '#f1e9dc', '#d9c2a8', '#e9dccb', '#cbb59b'];
  const nb = [];
  for (let i = 0; i < 44; i++) {
    const ang = (i / 44) * Math.PI * 2 + rnd() * 0.06;
    const r = 135 + rnd() * 140;
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    const w = 16 + rnd() * 22;
    const h = 12 + Math.floor(rnd() * 9) * 3;
    nb.push({ x, z, w, d: 12 + rnd() * 6, h, ry: -ang + Math.PI / 2, c: nbColors[i % nbColors.length] });
  }
  // ближний квартал за дорогой
  for (let i = 0; i < 5; i++) nb.push({ x: -64 + i * 32, z: -82, w: 24, d: 14, h: 18 + (i % 3) * 6, ry: 0, c: nbColors[(i + 2) % nbColors.length] });
  for (const n of nb) {
    const m = texMat('windows', n.c, { roughness: 0.8 });
    b.add(boxGeo(n.w, n.h, n.d), m, new THREE.Matrix4().makeRotationY(n.ry).setPosition(n.x, n.h / 2, n.z));
    b.add(boxGeo(n.w + 0.6, 0.6, n.d + 0.6), mat('#8c8780'), new THREE.Matrix4().makeRotationY(n.ry).setPosition(n.x, n.h + 0.3, n.z));
  }
  const built = b.build();
  built.traverse((o) => {
    if (o.isMesh) o.receiveShadow = true;
  });
  group.add(built);

  // холмы на горизонте
  const hills = new THREE.Mesh(
    new THREE.CylinderGeometry(390, 395, 40, 64, 1, true),
    new THREE.MeshLambertMaterial({ color: '#8fa595', side: THREE.BackSide, emissive: '#1a2230' })
  );
  const hp = hills.geometry.attributes.position;
  for (let i = 0; i < hp.count; i++) if (hp.getY(i) > 0) hp.setY(i, hp.getY(i) - 20 + Math.sin(i * 0.7) * 10 + Math.sin(i * 0.23) * 14);
  hills.position.y = 0;
  group.add(hills);

  return { group, night };
}

export { textTexture };
