import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// ---------------------------------------------------------------------------
// Процедурные текстуры: цвет + карта нормалей, вычисленная из яркости
// (тёмные швы, стыки и затирка превращаются в углубления).
// ---------------------------------------------------------------------------

export const quality = {
  // выставляется из main.js до построения сцен
  high: true,
  anisotropy: 8,
};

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

function canvasOf(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  return c;
}

function normalFromCanvas(src, strength) {
  const s = src.width;
  const data = src.getContext('2d').getImageData(0, 0, s, s).data;
  const h = new Float32Array(s * s);
  for (let i = 0; i < s * s; i++) h[i] = (data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11) / 255;
  const out = document.createElement('canvas');
  out.width = out.height = s;
  const g = out.getContext('2d');
  const img = g.createImageData(s, s);
  const at = (x, y) => h[((y + s) % s) * s + ((x + s) % s)];
  for (let y = 0; y < s; y++)
    for (let x = 0; x < s; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * s + x) * 4;
      img.data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  return out;
}

function toTexture(canvas, srgb) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = quality.anisotropy;
  return t;
}

const texCache = new Map();
// defs: size, draw, normal strength (0 — без нормалей), повторов на метр
const DEFS = {
  parquet: {
    size: 512, normal: 3, perMeter: 1 / 1.4,
    draw(g, s) {
      const r = rng(7);
      const cols = 8;
      const pw = s / cols;
      const pl = s / 1.6;
      for (let i = 0; i < cols; i++) {
        let y = -r() * pl;
        while (y < s) {
          const base = new THREE.Color('#b8875a').offsetHSL((r() - 0.5) * 0.02, (r() - 0.5) * 0.08, (r() - 0.5) * 0.09);
          g.fillStyle = base.getStyle();
          g.fillRect(i * pw, y, pw, pl);
          for (let l = 0; l < 14; l++) {
            g.strokeStyle = `rgba(70,40,15,${0.04 + r() * 0.08})`;
            g.lineWidth = 0.5 + r() * 1.2;
            g.beginPath();
            const xx = i * pw + r() * pw;
            g.moveTo(xx, y);
            g.bezierCurveTo(xx + (r() - 0.5) * 8, y + pl * 0.3, xx + (r() - 0.5) * 8, y + pl * 0.7, xx + (r() - 0.5) * 6, y + pl);
            g.stroke();
          }
          g.fillStyle = 'rgba(40,22,8,0.55)';
          g.fillRect(i * pw, y, pw, 2);
          y += pl;
        }
        g.fillStyle = 'rgba(40,22,8,0.55)';
        g.fillRect(i * pw, 0, 1.5, s);
      }
    },
  },
  parquetDark: {
    size: 512, normal: 3, perMeter: 1 / 1.2,
    draw(g, s) {
      // ёлочка
      const r = rng(11);
      g.fillStyle = '#3c2614';
      g.fillRect(0, 0, s, s);
      const w = s / 16;
      const L = w * 4;
      for (let row = -2; row < 20; row++)
        for (let col = -2; col < 10; col++) {
          const x = col * L * 0.7071 * 2;
          const y = row * w * 1.4142 + col * 0;
          for (const dir of [1, -1]) {
            g.save();
            g.translate(x + (dir < 0 ? L * 0.7071 : 0), y);
            g.rotate((dir * Math.PI) / 4);
            g.fillStyle = shade('#8a6142', 0.82 + r() * 0.32);
            g.fillRect(0, 0, L, w - 1.5);
            g.fillStyle = 'rgba(255,230,200,0.06)';
            g.fillRect(0, 0, L, 2);
            g.restore();
          }
        }
    },
  },
  tiles: {
    size: 256, normal: 5, perMeter: 1 / 1.2,
    draw(g, s) {
      const r = rng(3);
      g.fillStyle = '#8f989d';
      g.fillRect(0, 0, s, s);
      const n = 4;
      const w = s / n;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const gr = g.createLinearGradient(i * w, j * w, i * w + w, j * w + w);
          const c = shade('#d6dade', 0.95 + r() * 0.06);
          gr.addColorStop(0, c);
          gr.addColorStop(1, shade(c, 0.95));
          g.fillStyle = gr;
          g.fillRect(i * w + 2, j * w + 2, w - 4, w - 4);
          for (let k = 0; k < 6; k++) {
            g.strokeStyle = `rgba(120,130,140,${r() * 0.12})`;
            g.beginPath();
            g.moveTo(i * w + r() * w, j * w + r() * w);
            g.lineTo(i * w + r() * w, j * w + r() * w);
            g.stroke();
          }
        }
    },
  },
  kitchenTiles: {
    size: 256, normal: 5, perMeter: 1 / 1.2,
    draw(g, s) {
      const r = rng(5);
      g.fillStyle = '#7b7064';
      g.fillRect(0, 0, s, s);
      const n = 2;
      const w = s / n;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          g.fillStyle = shade('#d9cebd', 0.92 + r() * 0.1);
          g.fillRect(i * w + 2, j * w + 2, w - 4, w - 4);
          for (let k = 0; k < 300; k++) {
            g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '90,70,50'},${r() * 0.08})`;
            g.fillRect(i * w + r() * w, j * w + r() * w, 2, 2);
          }
        }
    },
  },
  wallTiles: {
    size: 256, normal: 4, perMeter: 1 / 1.2,
    draw(g, s) {
      const r = rng(13);
      g.fillStyle = '#b5bfc4';
      g.fillRect(0, 0, s, s);
      const cols = 4;
      const rows = 8;
      const w = s / cols;
      const h = s / rows;
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const gr = g.createLinearGradient(0, j * h, 0, j * h + h);
          const c = shade('#ffffff', 0.93 + r() * 0.06);
          gr.addColorStop(0, c);
          gr.addColorStop(1, shade(c, 0.96));
          g.fillStyle = gr;
          g.fillRect(i * w + 1, j * h + 1, w - 2, h - 2);
        }
    },
  },
  deck: {
    size: 256, normal: 4, perMeter: 1 / 0.9,
    draw(g, s) {
      const r = rng(9);
      const n = 6;
      const w = s / n;
      for (let i = 0; i < n; i++) {
        g.fillStyle = shade('#9c7a58', 0.85 + r() * 0.25);
        g.fillRect(0, i * w, s, w - 3);
        for (let k = 0; k < 10; k++) {
          g.fillStyle = `rgba(60,40,20,${r() * 0.12})`;
          g.fillRect(0, i * w + r() * w, s, 1);
        }
        g.fillStyle = '#3a2c1f';
        g.fillRect(0, i * w + w - 3, s, 3);
      }
    },
  },
  grass: {
    size: 512, normal: 2, perMeter: 1 / 4,
    draw(g, s) {
      const r = rng(21);
      g.fillStyle = '#5f8d3e';
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 40; i++) {
        const gr = g.createRadialGradient(r() * s, r() * s, 0, r() * s, r() * s, 40 + r() * 90);
        gr.addColorStop(0, `rgba(${r() > 0.5 ? '130,160,70' : '60,100,40'},0.35)`);
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.fillRect(0, 0, s, s);
      }
      for (let i = 0; i < 26000; i++) {
        g.strokeStyle = shade(r() > 0.5 ? '#6f9d45' : '#4f7a34', 0.75 + r() * 0.5);
        g.beginPath();
        const x = r() * s;
        const y = r() * s;
        g.moveTo(x, y);
        g.lineTo(x + (r() - 0.5) * 3, y - 2 - r() * 4);
        g.stroke();
      }
    },
  },
  paving: {
    size: 512, normal: 4, perMeter: 1 / 2,
    draw(g, s) {
      const r = rng(33);
      g.fillStyle = '#6f6c68';
      g.fillRect(0, 0, s, s);
      const n = 8;
      const w = s / n;
      for (let j = 0; j < n * 2; j++)
        for (let i = -1; i < n; i++) {
          const off = j % 2 ? w / 2 : 0;
          g.fillStyle = shade(r() > 0.85 ? '#b3a08a' : '#c2bdb4', 0.86 + r() * 0.16);
          g.fillRect(i * w + off + 1.5, (j * w) / 2 + 1.5, w - 3, w / 2 - 3);
        }
    },
  },
  asphalt: {
    size: 512, normal: 1.5, perMeter: 1 / 4,
    draw(g, s) {
      const r = rng(55);
      g.fillStyle = '#3f4246';
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 30000; i++) {
        g.fillStyle = shade('#3f4246', 0.6 + r() * 0.9);
        g.fillRect(r() * s, r() * s, 1.5, 1.5);
      }
    },
  },
  facade: {
    size: 512, normal: 2.5, perMeter: 1 / 3,
    draw(g, s) {
      const r = rng(41);
      g.fillStyle = '#efebe4';
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 9000; i++) {
        g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '110,100,90'},${r() * 0.07})`;
        g.fillRect(r() * s, r() * s, 2, 2);
      }
      // стыки панелей 1.5 × 1 м
      g.fillStyle = 'rgba(90,80,70,0.45)';
      for (let k = 0; k < 2; k++) g.fillRect((k * s) / 2, 0, 2, s);
      for (let k = 0; k < 3; k++) g.fillRect(0, (k * s) / 3, s, 2);
    },
  },
  brick: {
    size: 512, normal: 4, perMeter: 1 / 1.5,
    draw(g, s) {
      const r = rng(77);
      g.fillStyle = '#d9d2c6';
      g.fillRect(0, 0, s, s);
      const rows = 20;
      const h = s / rows;
      const w = h * 3.4;
      for (let j = 0; j < rows; j++)
        for (let x = (j % 2) * -w * 0.5; x < s; x += w) {
          g.fillStyle = new THREE.Color('#b0603f').offsetHSL((r() - 0.5) * 0.03, (r() - 0.5) * 0.1, (r() - 0.5) * 0.12).getStyle();
          g.fillRect(x + 1.5, j * h + 1.5, w - 3, h - 3);
        }
    },
  },
  fabric: {
    size: 256, normal: 2, perMeter: 3,
    draw(g, s) {
      const r = rng(61);
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < s; i += 2) {
        g.fillStyle = `rgba(0,0,0,${0.04 + r() * 0.04})`;
        g.fillRect(i, 0, 1, s);
        g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.03})`;
        g.fillRect(0, i, s, 1);
      }
    },
  },
  woodSlats: {
    // термодерево: вертикальные рейки
    size: 256, normal: 4, perMeter: 1 / 1.0,
    draw(g, s) {
      const r = rng(71);
      g.fillStyle = '#2a1a10';
      g.fillRect(0, 0, s, s);
      const n = 12;
      const w = s / n;
      for (let i = 0; i < n; i++) {
        const c = new THREE.Color('#a8703f').offsetHSL((r() - 0.5) * 0.02, (r() - 0.5) * 0.1, (r() - 0.5) * 0.12);
        g.fillStyle = c.getStyle();
        g.fillRect(i * w + 2, 0, w - 4, s);
        for (let k = 0; k < 8; k++) {
          g.fillStyle = `rgba(60,30,10,${r() * 0.18})`;
          g.fillRect(i * w + 2 + r() * (w - 6), 0, 1, s);
        }
      }
    },
  },
  plaster: {
    size: 256, normal: 0, perMeter: 1 / 1.5,
    draw(g, s) {
      const r = rng(17);
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 5000; i++) {
        g.fillStyle = `rgba(0,0,0,${r() * 0.012})`;
        g.beginPath();
        g.arc(r() * s, r() * s, 1 + r() * 3, 0, 7);
        g.fill();
      }
    },
  },
  windows: {
    // фасад соседнего дома: окна в сетке
    size: 256, normal: 0, perMeter: 1 / 12,
    draw(g, s) {
      const r = rng(91);
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, s, s);
      const n = 4;
      const w = s / n;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          g.fillStyle = r() > 0.8 ? '#7d8a96' : '#4c5a68';
          g.fillRect(i * w + w * 0.22, j * w + w * 0.2, w * 0.56, w * 0.55);
          g.fillStyle = 'rgba(255,255,255,0.25)';
          g.fillRect(i * w + w * 0.22, j * w + w * 0.2, w * 0.56, 3);
        }
    },
  },
};

function baseTex(kind) {
  if (!texCache.has(kind)) {
    const d = DEFS[kind];
    const c = canvasOf(d.size, d.draw);
    const map = toTexture(c, true);
    const normalMap = d.normal && quality.high ? toTexture(normalFromCanvas(c, d.normal), false) : null;
    texCache.set(kind, { map, normalMap, perMeter: d.perMeter });
  }
  return texCache.get(kind);
}

// Текстура для боксов с «мировыми» UV (1 повтор = 3 м, см. boxGeo)
export const textures = new Proxy(
  {},
  {
    get(_, kind) {
      return () => {
        const key = `world:${kind}`;
        if (!texCache.has(key)) {
          const b = baseTex(kind);
          const scale = 3 * b.perMeter;
          const map = b.map.clone();
          map.repeat.set(scale, scale);
          map.needsUpdate = true;
          let normalMap = null;
          if (b.normalMap) {
            normalMap = b.normalMap.clone();
            normalMap.repeat.set(scale, scale);
            normalMap.needsUpdate = true;
          }
          texCache.set(key, { map, normalMap });
        }
        return texCache.get(key);
      };
    },
  }
);

// Набор для плоскости размером w × d метров
export function planeTextures(kind, w, d) {
  const b = baseTex(kind);
  const map = b.map.clone();
  map.repeat.set(w * b.perMeter, d * b.perMeter);
  map.needsUpdate = true;
  let normalMap = null;
  if (b.normalMap) {
    normalMap = b.normalMap.clone();
    normalMap.repeat.copy(map.repeat);
    normalMap.needsUpdate = true;
  }
  return { map, normalMap };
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

// Материал с текстурой «мировых» UV
export function texMat(kind, color = '#ffffff', opts = {}) {
  const t = textures[kind]();
  return mat(color, { map: t.map, normalMap: t.normalMap, ...opts });
}

const once = new Map();
const one = (k, f) => (once.has(k) ? once.get(k) : (once.set(k, f()), once.get(k)));

export const M = {
  get white() { return mat('#f4f2ee', { roughness: 0.55 }); },
  get frame() { return mat('#f3f3f1', { roughness: 0.35 }); },
  get darkFrame() { return mat('#30343a', { roughness: 0.4, metalness: 0.6 }); },
  get metal() { return mat('#b9bec4', { roughness: 0.28, metalness: 0.9 }); },
  get chrome() { return mat('#e3e6e8', { roughness: 0.08, metalness: 1 }); },
  get brass() { return mat('#c8a165', { roughness: 0.25, metalness: 1 }); },
  get black() { return mat('#1d1f22', { roughness: 0.4 }); },
  get porcelain() { return mat('#fbfbfa', { roughness: 0.08, metalness: 0 }); },
  get ceramic() { return mat('#f3efe7', { roughness: 0.25 }); },
  get wood() { return mat('#a57b54', { roughness: 0.55 }); },
  get woodLight() { return mat('#d4b48a', { roughness: 0.5 }); },
  get oak() { return texMat('parquet', '#ffffff', { roughness: 0.5 }); },
  get woodDark() { return mat('#5b3f2c', { roughness: 0.5 }); },
  get linen() { return fabricMat('#f3efe6'); },
  get leaf() { return mat('#4f8a46', { roughness: 0.75 }); },
  get pot() { return mat('#c66b45', { roughness: 0.75 }); },
  get screen() { return mat('#0c0e12', { roughness: 0.08, metalness: 0.4, emissive: '#0b1c2e', emissiveIntensity: 0.35 }); },
  get mirror() { return mat('#eef3f5', { roughness: 0.02, metalness: 1 }); },
  get glass() {
    return one('glass', () =>
      new THREE.MeshPhysicalMaterial({
        color: '#dbeaf0', roughness: 0.02, metalness: 0, transparent: true, opacity: 0.16,
        depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6, specularIntensity: 1,
      })
    );
  },
  get clearGlass() {
    return one('clearGlass', () =>
      new THREE.MeshPhysicalMaterial({
        color: '#e8f3f5', roughness: 0.05, transparent: true, opacity: 0.35, depthWrite: false, envMapIntensity: 1.5,
      })
    );
  },
  get railGlass() {
    return one('railGlass', () =>
      new THREE.MeshPhysicalMaterial({
        color: '#cfe6ee', roughness: 0.04, transparent: true, opacity: 0.28,
        depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.8,
      })
    );
  },
  // стекло фасада: отражает небо; ночью часть окон светится (см. setEvening)
  get facadeGlass() {
    return one('facadeGlass', () =>
      new THREE.MeshPhysicalMaterial({ color: '#2b3e50', roughness: 0.04, metalness: 0.2, envMapIntensity: 2.2, clearcoat: 1, clearcoatRoughness: 0.05 })
    );
  },
  get litGlass() {
    return one('litGlass', () =>
      new THREE.MeshPhysicalMaterial({ color: '#33475a', roughness: 0.05, metalness: 0.15, envMapIntensity: 2.0, emissive: '#ffc983', emissiveIntensity: 0 })
    );
  },
};

export function fabricMat(color, rough = 0.95) {
  const t = textures.fabric();
  return mat(color, { map: t.map, normalMap: t.normalMap, roughness: rough });
}

// ---------- Батчер: собирает много геометрий в один меш на материал ----------

export class Batcher {
  constructor() {
    this.items = new Map(); // material -> geometries[]
  }

  add(geometry, material, matrix) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    if (matrix) g.applyMatrix4(matrix);
    for (const name of Object.keys(g.attributes)) {
      if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    }
    if (!g.attributes.uv) {
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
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
function worldUV(g, w, h, d) {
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
  return g;
}
export function boxGeo(w, h, d) {
  const key = `${w}|${h}|${d}`;
  if (!boxCache.has(key)) boxCache.set(key, worldUV(new THREE.BoxGeometry(w, h, d), w, h, d));
  return boxCache.get(key);
}

// Бокс со скруглёнными рёбрами (мебель выглядит «настоящей», а не кубиками)
const rCache = new Map();
export function roundBoxGeo(w, h, d, radius) {
  const r = Math.min(radius, Math.min(w, h, d) / 2 - 0.0005);
  if (r < 0.003 || !quality.high) return boxGeo(w, h, d);
  const key = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}|${r.toFixed(3)}`;
  if (!rCache.has(key)) rCache.set(key, worldUV(new RoundedBoxGeometry(w, h, d, 2, r), w, h, d));
  return rCache.get(key);
}

// ---------- Стена с проёмами ----------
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

export function wallFrame(x, y, z, dx, dz) {
  const angle = Math.atan2(-dz, dx);
  return new THREE.Matrix4().makeRotationY(angle).setPosition(x, y, z);
}
