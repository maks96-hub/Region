import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// ---------- Процедурные текстуры (без внешних файлов) ----------

function makeCanvas(size, draw, setup) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  draw(g, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  setup?.(t);
  return t;
}

function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function shade(hex, k) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(k);
  return `#${c.getHexString()}`;
}

const cache = {};
function cached(key, fn) {
  return cache[key] || (cache[key] = fn());
}

// Ёлочка/палубная доска: 1 повтор = 1 метр
export const textures = {
  parquet: () =>
    cached('parquet', () =>
      makeCanvas(512, (g, s) => {
        const r = rng(7);
        const plankW = s / 6;
        const plankL = s / 1.5;
        for (let i = 0; i < 6; i++) {
          let y = -r() * plankL;
          while (y < s) {
            const k = 0.85 + r() * 0.3;
            g.fillStyle = shade('#b98a5e', k);
            g.fillRect(i * plankW, y, plankW, plankL);
            for (let l = 0; l < 6; l++) {
              g.strokeStyle = `rgba(80,50,20,${0.05 + r() * 0.06})`;
              g.beginPath();
              const xx = i * plankW + r() * plankW;
              g.moveTo(xx, y);
              g.lineTo(xx + (r() - 0.5) * 6, y + plankL);
              g.stroke();
            }
            g.fillStyle = 'rgba(60,35,15,0.35)';
            g.fillRect(i * plankW, y, plankW, 2);
            y += plankL;
          }
          g.fillStyle = 'rgba(60,35,15,0.35)';
          g.fillRect(i * plankW, 0, 2, s);
        }
      })
    ),
  parquetDark: () =>
    cached('parquetDark', () =>
      makeCanvas(512, (g, s) => {
        const r = rng(11);
        const n = 8;
        const w = s / n;
        for (let i = 0; i < n; i++)
          for (let j = 0; j < n; j++) {
            g.fillStyle = shade('#8a6446', 0.85 + r() * 0.3);
            g.fillRect(i * w, j * w, w, w);
            g.fillStyle = 'rgba(40,25,10,0.25)';
            if ((i + j) % 2) g.fillRect(i * w, j * w + w / 2, w, 1.5);
            else g.fillRect(i * w + w / 2, j * w, 1.5, w);
            g.strokeStyle = 'rgba(40,25,10,0.4)';
            g.strokeRect(i * w, j * w, w, w);
          }
      })
    ),
  tiles: () =>
    cached('tiles', () =>
      makeCanvas(256, (g, s) => {
        const r = rng(3);
        const n = 4;
        const w = s / n;
        g.fillStyle = '#9aa3a8';
        g.fillRect(0, 0, s, s);
        for (let i = 0; i < n; i++)
          for (let j = 0; j < n; j++) {
            g.fillStyle = shade('#d4d9dc', 0.94 + r() * 0.08);
            g.fillRect(i * w + 2, j * w + 2, w - 4, w - 4);
          }
      })
    ),
  kitchenTiles: () =>
    cached('kitchenTiles', () =>
      makeCanvas(256, (g, s) => {
        const r = rng(5);
        const n = 2;
        const w = s / n;
        g.fillStyle = '#8f8476';
        g.fillRect(0, 0, s, s);
        for (let i = 0; i < n; i++)
          for (let j = 0; j < n; j++) {
            g.fillStyle = shade('#d8cdbd', 0.93 + r() * 0.1);
            g.fillRect(i * w + 2, j * w + 2, w - 4, w - 4);
          }
      })
    ),
  deck: () =>
    cached('deck', () =>
      makeCanvas(256, (g, s) => {
        const r = rng(9);
        const n = 6;
        const w = s / n;
        for (let i = 0; i < n; i++) {
          g.fillStyle = shade('#9c7a58', 0.85 + r() * 0.25);
          g.fillRect(0, i * w, s, w - 3);
          g.fillStyle = '#4a3a2a';
          g.fillRect(0, i * w + w - 3, s, 3);
        }
      })
    ),
  wallTiles: () =>
    cached('wallTiles', () =>
      makeCanvas(256, (g, s) => {
        const r = rng(13);
        g.fillStyle = '#b9c3c7';
        g.fillRect(0, 0, s, s);
        const cols = 4;
        const rows = 8;
        const w = s / cols;
        const h = s / rows;
        for (let j = 0; j < rows; j++)
          for (let i = 0; i < cols; i++) {
            g.fillStyle = shade('#ffffff', 0.93 + r() * 0.07);
            g.fillRect(i * w + 1, j * h + 1, w - 2, h - 2);
          }
      }, (t) => t.repeat.set(2.5, 2.5))
    ),
  grass: () =>
    cached('grass', () =>
      makeCanvas(256, (g, s) => {
        const r = rng(21);
        g.fillStyle = '#6f9a4f';
        g.fillRect(0, 0, s, s);
        for (let i = 0; i < 3000; i++) {
          g.fillStyle = shade('#6f9a4f', 0.8 + r() * 0.4);
          g.fillRect(r() * s, r() * s, 2, 2);
        }
      })
    ),
  paving: () =>
    cached('paving', () =>
      makeCanvas(256, (g, s) => {
        const r = rng(33);
        g.fillStyle = '#8d8a85';
        g.fillRect(0, 0, s, s);
        const n = 4;
        const w = s / n;
        for (let j = 0; j < n * 2; j++)
          for (let i = -1; i < n; i++) {
            const off = j % 2 ? w / 2 : 0;
            g.fillStyle = shade('#c4bfb6', 0.88 + r() * 0.16);
            g.fillRect(i * w + off + 1.5, (j * w) / 2 + 1.5, w - 3, w / 2 - 3);
          }
      })
    ),
  facade: () =>
    cached('facade', () =>
      makeCanvas(256, (g, s) => {
        const r = rng(41);
        g.fillStyle = '#efebe4';
        g.fillRect(0, 0, s, s);
        for (let i = 0; i < 2500; i++) {
          g.fillStyle = `rgba(120,110,100,${r() * 0.06})`;
          g.fillRect(r() * s, r() * s, 2, 2);
        }
        g.fillStyle = 'rgba(120,110,100,0.18)';
        g.fillRect(0, 0, s, 2);
        g.fillRect(0, 0, 2, s);
      })
    ),
};

export function floorTexture(kind, w, d) {
  const base = textures[kind]();
  const t = base.clone();
  t.needsUpdate = true;
  const scale = kind === 'tiles' ? 1.2 : kind === 'kitchenTiles' ? 0.9 : kind === 'deck' ? 0.9 : 0.7;
  t.repeat.set(w / scale, d / scale);
  return t;
}

// ---------- Общие материалы ----------

const matCache = new Map();
export function mat(color, opts = {}) {
  const key = color + Object.entries(opts).map(([k, v]) => `${k}:${v && v.isTexture ? v.uuid : v}`).join(',');
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...opts });
  matCache.set(key, m);
  return m;
}

export const M = {
  get white() { return mat('#f4f2ee', { roughness: 0.6 }); },
  get frame() { return mat('#f1f1ef', { roughness: 0.4 }); },
  get darkFrame() { return mat('#3b3f44', { roughness: 0.45, metalness: 0.4 }); },
  get metal() { return mat('#b9bec4', { roughness: 0.25, metalness: 0.9 }); },
  get chrome() { return mat('#dfe3e6', { roughness: 0.12, metalness: 1 }); },
  get black() { return mat('#1d1f22', { roughness: 0.4 }); },
  get porcelain() { return mat('#fbfbfa', { roughness: 0.15 }); },
  get wood() { return mat('#a57b54', { roughness: 0.6 }); },
  get woodLight() { return mat('#d2b48c', { roughness: 0.6 }); },
  get woodDark() { return mat('#5e4330', { roughness: 0.55 }); },
  get fabricGrey() { return mat('#8d9196', { roughness: 0.95 }); },
  get linen() { return mat('#f3efe6', { roughness: 0.95 }); },
  get leaf() { return mat('#4f8a46', { roughness: 0.8 }); },
  get pot() { return mat('#c66b45', { roughness: 0.8 }); },
  get screen() { return mat('#121418', { roughness: 0.15, metalness: 0.5, emissive: '#0a1a2a', emissiveIntensity: 0.4 }); },
  get glass() {
    return cached('m-glass', () =>
      new THREE.MeshPhysicalMaterial({
        color: '#bfd9e6', roughness: 0.05, metalness: 0, transmission: 0, transparent: true,
        opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.5,
      })
    );
  },
  get railGlass() {
    return cached('m-railGlass', () =>
      new THREE.MeshPhysicalMaterial({
        color: '#cfe6ee', roughness: 0.08, transparent: true, opacity: 0.32,
        depthWrite: false, side: THREE.DoubleSide,
      })
    );
  },
  get facadeGlass() {
    return cached('m-facadeGlass', () =>
      new THREE.MeshStandardMaterial({ color: '#33475a', roughness: 0.08, metalness: 0.85, envMapIntensity: 1.4 })
    );
  },
};

// ---------- Батчер: собирает много боксов в один меш на материал ----------

export class Batcher {
  constructor() {
    this.items = new Map(); // material -> geometries[]
  }

  add(geometry, material, matrix) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    if (matrix) g.applyMatrix4(matrix);
    // нормализуем атрибуты, чтобы mergeGeometries не ругался
    for (const name of Object.keys(g.attributes)) {
      if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    }
    if (!this.items.has(material)) this.items.set(material, []);
    this.items.get(material).push(g);
  }

  box(w, h, d, x, y, z, material, rotY = 0) {
    const m = new THREE.Matrix4().makeRotationY(rotY).setPosition(x, y, z);
    this.add(boxGeo(w, h, d), material, m);
  }

  build({ castShadow = true, receiveShadow = true } = {}) {
    const group = new THREE.Group();
    for (const [material, geos] of this.items) {
      const merged = mergeGeometries(geos, false);
      geos.forEach((g) => g.dispose());
      const mesh = new THREE.Mesh(merged, material);
      const transparent = material.transparent;
      mesh.castShadow = castShadow && !transparent;
      mesh.receiveShadow = receiveShadow && !transparent;
      group.add(mesh);
    }
    this.items.clear();
    return group;
  }
}

const boxCache = new Map();
export function boxGeo(w, h, d) {
  const key = `${w}|${h}|${d}`;
  if (!boxCache.has(key)) {
    const g = new THREE.BoxGeometry(w, h, d);
    // мировые UV для коробок: 1 повтор текстуры = 1 м
    const uv = g.attributes.uv;
    const pos = g.attributes.position;
    const nrm = g.attributes.normal;
    for (let i = 0; i < uv.count; i++) {
      const nx = Math.abs(nrm.getX(i));
      const ny = Math.abs(nrm.getY(i));
      const px = pos.getX(i) + w / 2;
      const py = pos.getY(i) + h / 2;
      const pz = pos.getZ(i) + d / 2;
      if (nx > 0.5) uv.setXY(i, pz / 3, py / 3);
      else if (ny > 0.5) uv.setXY(i, px / 3, pz / 3);
      else uv.setXY(i, px / 3, py / 3);
    }
    boxCache.set(key, g);
  }
  return boxCache.get(key);
}

// ---------- Стена с проёмами ----------
// Стена идёт вдоль локальной оси X от 0 до length, высота от 0 до height,
// толщина по Z от z0 до z0 + thickness. openings: [{from, to, bottom, top}]
export function wallSegments(length, height, openings) {
  const ops = openings
    .map((o) => ({ ...o, from: Math.max(0, o.from), to: Math.min(length, o.to) }))
    .filter((o) => o.to - o.from > 0.01)
    .sort((a, b) => a.from - b.from);
  const parts = [];
  let cur = 0;
  for (const o of ops) {
    if (o.from > cur + 0.001) parts.push({ x0: cur, x1: o.from, y0: 0, y1: height });
    if (o.bottom > 0.001) parts.push({ x0: o.from, x1: o.to, y0: 0, y1: o.bottom });
    if (o.top < height - 0.001) parts.push({ x0: o.from, x1: o.to, y0: o.top, y1: height });
    cur = Math.max(cur, o.to);
  }
  if (cur < length - 0.001) parts.push({ x0: cur, x1: length, y0: 0, y1: height });
  return parts;
}

export function addWall(batch, material, frame, length, height, z0, thickness, openings) {
  for (const p of wallSegments(length, height, openings)) {
    const w = p.x1 - p.x0;
    const h = p.y1 - p.y0;
    const local = new THREE.Matrix4().makeTranslation(p.x0 + w / 2, p.y0 + h / 2, z0 + thickness / 2);
    batch.add(boxGeo(w, h, thickness), material, frame.clone().multiply(local));
  }
}

// Матрица «рамки» стены: начало (x, y, z), направление вдоль стены (dx, dz).
// Локальный +Z стены смотрит влево от направления (внутрь помещения при обходе против часовой).
export function wallFrame(x, y, z, dx, dz) {
  const angle = Math.atan2(-dz, dx);
  return new THREE.Matrix4().makeRotationY(angle).setPosition(x, y, z);
}
