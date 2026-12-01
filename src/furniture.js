import * as THREE from 'three';
import { mat, M, roundBoxGeo, boxGeo, fabricMat } from './materials.js';

// Мебель и предметы из примитивов. Локальные координаты предмета: начало — центр «пятна»
// на полу, лицевая сторона смотрит в +Z, спинка/стена — в -Z. Всё складывается в общий
// батчер, поэтому квартира рисуется за несколько десятков draw-call'ов.

const geoCache = new Map();
function geo(key, make) {
  if (!geoCache.has(key)) geoCache.set(key, make());
  return geoCache.get(key);
}
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _v = new THREE.Vector3();
const _s = new THREE.Vector3();
const D = Math.PI / 180;

class Kit {
  constructor(batch, base, upper = null) {
    this.batch = batch;
    this.base = base;
    this.upper = upper;
  }
  put(g, material, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const m = new THREE.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
    const target = this.upper && y > 1.3 ? this.upper : this.batch;
    target.add(g, material, this.base.clone().multiply(m));
  }
  sub(x, z, rotDeg = 0, y = 0) {
    return new Kit(this.batch, this.base.clone().multiply(new THREE.Matrix4().makeRotationY(rotDeg * D).setPosition(x, y, z)), this.upper);
  }
  // бокс по центру; рёбра слегка скруглены
  box(w, h, d, x, y, z, material, ry = 0, bevel = 0.006) {
    this.put(bevel ? roundBoxGeo(w, h, d, bevel) : boxGeo(w, h, d), material, x, y, z, 0, ry, 0);
  }
  boxOn(w, h, d, x, y, z, material, ry = 0, bevel = 0.006) {
    this.box(w, h, d, x, y + h / 2, z, material, ry, bevel);
  }
  // мягкий бокс (подушки, матрасы, обивка)
  soft(w, h, d, x, y, z, material, r = 0.05, rx = 0, ry = 0) {
    const g = roundBoxGeo(w, h, d, Math.min(r, Math.min(w, h, d) * 0.45));
    this.put(g, material, x, y, z, rx, ry, 0);
  }
  softOn(w, h, d, x, y, z, material, r = 0.05) {
    this.soft(w, h, d, x, y + h / 2, z, material, r);
  }
  cyl(r, h, x, y, z, material, rTop = r, seg = 24, rx = 0, rz = 0) {
    const k = `c${(rTop / r).toFixed(3)}|${seg}`;
    this.put(geo(k, () => new THREE.CylinderGeometry(rTop / r, 1, 1, seg)), material, x, y, z, rx, 0, rz, r, h, r);
  }
  sphere(r, x, y, z, material, sx = 1, sy = 1, sz = 1) {
    this.put(geo('s', () => new THREE.SphereGeometry(1, 20, 14)), material, x, y, z, 0, 0, 0, r * sx, r * sy, r * sz);
  }
  torus(R, r, x, y, z, material, arc = Math.PI * 2, rx = 0, ry = 0, rz = 0) {
    const k = `t${R}|${r}|${arc.toFixed(3)}`;
    this.put(geo(k, () => new THREE.TorusGeometry(R, r, 8, 24, arc)), material, x, y, z, rx, ry, rz);
  }
  // тело вращения по профилю [[радиус, высота], ...]
  lathe(points, x, y, z, material, scale = 1, seg = 28) {
    const k = `l${JSON.stringify(points)}|${seg}`;
    const g = geo(k, () => new THREE.LatheGeometry(points.map(([r, h]) => new THREE.Vector2(r, h)), seg));
    this.put(g, material, x, y, z, 0, 0, 0, scale, scale, scale);
  }
  legs(w, d, h, inset, r, material, y = 0, rTop = r) {
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) this.cyl(r, h, sx * (w / 2 - inset), y + h / 2, sz * (d / 2 - inset), material, rTop, 10);
  }
  plane(w, h, x, y, z, material, rx = 0, ry = 0) {
    this.put(geo('p', () => new THREE.PlaneGeometry(1, 1)), material, x, y, z, rx, ry, 0, w, h, 1);
  }
}

const fabric = (c) => fabricMat(c);
// светящиеся материалы ламп: вечером их яркость умножается (см. main.js)
export const glowMats = new Set();
const glow = (c, i = 1.2) => {
  const m = mat('#fff8ee', { emissive: c, emissiveIntensity: i, roughness: 0.6, side: THREE.DoubleSide });
  if (!glowMats.has(m)) {
    m.userData.base = i;
    glowMats.add(m);
  }
  return m;
};

// ---------- Картины: процедурная абстрактная живопись ----------
const artCache = new Map();
function artMaterial(v) {
  if (artCache.has(v)) return artCache.get(v);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const g = c.getContext('2d');
  let s = v * 7919 + 17;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const palettes = [
    ['#f2e9dc', '#d9895b', '#2f4858', '#e9c46a', '#86a397'],
    ['#efe7da', '#264653', '#2a9d8f', '#e76f51', '#f4a261'],
    ['#f5efe6', '#1d3557', '#a8dadc', '#e63946', '#457b9d'],
    ['#ece4d8', '#6b705c', '#a5a58d', '#cb997e', '#3d405b'],
    ['#f7f3ee', '#283618', '#606c38', '#dda15e', '#bc6c25'],
    ['#eef0f2', '#22223b', '#4a4e69', '#c9ada7', '#f2b5a0'],
  ];
  const p = palettes[v % palettes.length];
  g.fillStyle = p[0];
  g.fillRect(0, 0, 256, 320);
  const kind = v % 3;
  if (kind === 0) {
    for (let i = 0; i < 7; i++) {
      g.fillStyle = p[1 + Math.floor(r() * 4)];
      g.globalAlpha = 0.85;
      g.beginPath();
      g.arc(r() * 256, r() * 320, 30 + r() * 70, 0, Math.PI * (1 + r()));
      g.fill();
    }
  } else if (kind === 1) {
    let y = 40;
    while (y < 300) {
      const h = 20 + r() * 60;
      g.fillStyle = p[1 + Math.floor(r() * 4)];
      g.fillRect(30 + r() * 20, y, 180 - r() * 40, h);
      y += h + 8;
    }
  } else {
    // пейзаж: холмы и солнце
    g.fillStyle = p[3];
    g.beginPath();
    g.arc(170, 110, 34, 0, 7);
    g.fill();
    for (let l = 0; l < 4; l++) {
      g.fillStyle = p[1 + ((l + 1) % 4)];
      g.beginPath();
      g.moveTo(0, 320);
      for (let x = 0; x <= 256; x += 16) g.lineTo(x, 170 + l * 35 + Math.sin(x * 0.03 + l * 2 + v) * 22);
      g.lineTo(256, 320);
      g.fill();
    }
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 });
  artCache.set(v, m);
  return m;
}

// ---------- Мелкие предметы ----------
const P = {
  mug(k, x, y, z, color = '#ffffff') {
    k.cyl(0.04, 0.095, x, y + 0.0475, z, mat(color, { roughness: 0.25 }), 0.042);
    k.torus(0.026, 0.007, x + 0.045, y + 0.05, z, mat(color, { roughness: 0.25 }), Math.PI * 2, 0, 0, Math.PI / 2);
  },
  plate(k, x, y, z, r = 0.13) {
    k.lathe([[0, 0], [r * 0.6, 0], [r * 0.7, 0.008], [r, 0.02], [r * 0.98, 0.024], [r * 0.6, 0.012], [0, 0.012]], x, y, z, M.porcelain);
  },
  bowl(k, x, y, z, r = 0.12, color = '#f3efe7') {
    k.lathe([[0, 0], [r * 0.45, 0], [r * 0.8, r * 0.25], [r, r * 0.6], [r * 0.96, r * 0.62], [r * 0.75, r * 0.25], [0, r * 0.08]], x, y, z, mat(color, { roughness: 0.3 }));
  },
  fruit(k, x, y, z) {
    P.bowl(k, x, y, z, 0.13, '#d9c3a5');
    const cols = ['#d63c2f', '#f2a93b', '#97c24a', '#f2d23b', '#d63c2f'];
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3;
      k.sphere(0.035, x + Math.cos(a) * 0.05, y + 0.06 + (i % 2) * 0.02, z + Math.sin(a) * 0.05, mat(cols[i], { roughness: 0.35 }));
    }
    k.sphere(0.03, x, y + 0.08, z, mat('#7a3c8c', { roughness: 0.3 }), 1, 1.2, 1);
  },
  vase(k, x, y, z, color = '#3d6b73', flowers = true) {
    k.lathe([[0, 0], [0.05, 0], [0.065, 0.06], [0.06, 0.14], [0.035, 0.2], [0.04, 0.23], [0.032, 0.23]], x, y, z, mat(color, { roughness: 0.15 }));
    if (flowers) {
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05;
        const fx = x + Math.cos(a) * 0.06;
        const fz = z + Math.sin(a) * 0.06;
        k.cyl(0.003, 0.22, (x + fx) / 2, y + 0.3, (z + fz) / 2, mat('#4f7f3f'), 0.003, 5, Math.sin(a) * 0.3, -Math.cos(a) * 0.3);
        k.sphere(0.03, fx, y + 0.42 + (i % 3) * 0.03, fz, mat(['#f5f0e6', '#f2b5c4', '#f7d26a'][i % 3], { roughness: 0.7 }), 1, 0.8, 1);
      }
    }
  },
  books(k, x, y, z, n = 3, ry = 0) {
    const cols = ['#2e4053', '#b03a2e', '#e5e0d5', '#1e8449', '#d4ac0d'];
    let yy = y;
    for (let i = 0; i < n; i++) {
      const h = 0.025 + (i % 2) * 0.012;
      k.box(0.22 - i * 0.015, h, 0.16 - i * 0.01, x, yy + h / 2, z, mat(cols[(i + n) % cols.length], { roughness: 0.6 }), ry + i * 0.12, 0.003);
      yy += h;
    }
    return yy;
  },
  candle(k, x, y, z) {
    k.cyl(0.03, 0.08, x, y + 0.04, z, mat('#f4efe4', { roughness: 0.6 }));
    k.cyl(0.035, 0.005, x, y + 0.0025, z, M.brass);
  },
  bottle(k, x, y, z, color, h = 0.18) {
    k.lathe([[0, 0], [0.03, 0], [0.032, h * 0.7], [0.012, h * 0.85], [0.012, h], [0, h]], x, y, z, mat(color, { roughness: 0.2 }));
  },
  pot(k, x, y, z, r = 0.11, color = '#2f3338') {
    k.cyl(r, r * 1.1, x, y + r * 0.55, z, mat(color, { roughness: 0.3, metalness: 0.6 }));
    k.cyl(r * 1.02, 0.012, x, y + r * 1.11, z, mat(color, { roughness: 0.3, metalness: 0.6 }));
    k.sphere(0.015, x, y + r * 1.13, z, M.black);
    for (const s of [-1, 1]) k.box(0.05, 0.015, 0.02, x + s * (r + 0.02), y + r * 0.9, z, M.black, 0, 0.004);
  },
  pan(k, x, y, z, ry = 0) {
    k.cyl(0.12, 0.04, x, y + 0.02, z, mat('#25282c', { roughness: 0.35, metalness: 0.5 }), 0.13);
    k.box(0.2, 0.018, 0.035, x + Math.cos(ry) * 0.21, y + 0.035, z - Math.sin(ry) * 0.21, M.black, ry, 0.006);
  },
  kettle(k, x, y, z, color = '#e7e3dc') {
    const m = mat(color, { roughness: 0.2, metalness: color === '#c9ccd0' ? 0.9 : 0.05 });
    k.cyl(0.085, 0.02, x, y + 0.01, z, M.black);
    k.lathe([[0, 0], [0.085, 0], [0.095, 0.03], [0.094, 0.13], [0.07, 0.19], [0.035, 0.205], [0.035, 0.215], [0, 0.215]], x, y + 0.02, z, m);
    k.torus(0.065, 0.011, x - 0.02, y + 0.2, z, M.black, Math.PI, 0, Math.PI / 2, 0);
    k.cyl(0.014, 0.1, x + 0.11, y + 0.15, z, m, 0.01, 10, 0, -0.9);
    k.sphere(0.018, x, y + 0.24, z, M.black);
  },
  toaster(k, x, y, z) {
    k.soft(0.28, 0.19, 0.16, x, y + 0.095, z, mat('#c2493d', { roughness: 0.3, metalness: 0.2 }), 0.04);
    for (const s of [-1, 1]) k.box(0.18, 0.01, 0.03, x, y + 0.19, z + s * 0.035, M.black, 0, 0);
    k.box(0.02, 0.03, 0.02, x + 0.15, y + 0.12, z, M.black);
  },
  coffee(k, x, y, z) {
    k.softOn(0.22, 0.34, 0.34, x, y, z, mat('#26292d', { roughness: 0.3, metalness: 0.4 }), 0.02);
    k.box(0.16, 0.06, 0.12, x, y + 0.26, z + 0.12, M.chrome, 0, 0.01);
    k.box(0.16, 0.01, 0.12, x, y + 0.03, z + 0.12, M.chrome, 0, 0);
    P.mug(k, x, y + 0.035, z + 0.12, '#f1ede6');
    k.box(0.08, 0.05, 0.005, x, y + 0.3, z + 0.172, mat('#0e1a24', { emissive: '#4fc3f7', emissiveIntensity: 0.6 }), 0, 0);
  },
  board(k, x, y, z) {
    k.box(0.38, 0.02, 0.25, x, y + 0.01, z, mat('#c79a64', { roughness: 0.5 }), 0.1, 0.008);
    k.soft(0.2, 0.08, 0.1, x - 0.04, y + 0.06, z, mat('#c58a46', { roughness: 0.8 }), 0.04, 0, 0.1);
    k.box(0.2, 0.004, 0.025, x + 0.08, y + 0.025, z + 0.08, M.chrome, 0.4, 0);
  },
  utensils(k, x, y, z) {
    k.cyl(0.045, 0.14, x, y + 0.07, z, mat('#e9e5dd', { roughness: 0.3 }));
    for (let i = 0; i < 4; i++) k.cyl(0.006, 0.22, x + (i - 1.5) * 0.015, y + 0.2, z + (i % 2) * 0.01, i % 2 ? M.woodLight : M.black, 0.006, 6, (i - 1.5) * 0.08);
  },
  plantSmall(k, x, y, z, s = 1) {
    k.cyl(0.06 * s, 0.1 * s, x, y + 0.05 * s, z, M.pot, 0.07 * s);
    for (let i = 0; i < 5; i++) k.sphere(0.05 * s, x + Math.cos(i * 1.3) * 0.03 * s, y + (0.13 + (i % 2) * 0.04) * s, z + Math.sin(i * 1.3) * 0.03 * s, mat('#5e9149', { roughness: 0.8 }));
  },
  towel(k, x, y, z, w, h, color, ry = 0) {
    k.soft(w, h, 0.03, x, y, z, fabric(color), 0.012, 0, ry);
  },
};

const BUILDERS = {
  bed(k, { w = 1.6, teddy = false } = {}) {
    const L = 2.05;
    const kid = w < 1.2;
    k.boxOn(w + 0.08, 0.28, L, 0, 0.08, 0, kid ? M.white : M.woodDark, 0, 0.02);
    k.legs(w, L, 0.08, 0.1, 0.025, M.black);
    k.softOn(w, 0.22, L - 0.06, 0, 0.34, 0.01, M.linen, 0.06);
    k.softOn(w + 0.06, 0.05, L * 0.6, 0, 0.55, L * 0.2, fabric(kid ? '#e0a458' : '#7d8fa1'), 0.025);
    k.soft(w + 0.04, 0.04, 0.3, 0, 0.62, -L * 0.1, fabric(kid ? '#d08f3f' : '#e7e0d3'), 0.02);
    k.soft(w + 0.1, 0.04, 0.5, 0, 0.6, L / 2 - 0.3, fabric(kid ? '#6aa7c8' : '#c9a46e'), 0.02);
    const n = kid ? 1 : 2;
    for (let i = 0; i < n; i++) {
      const x = n === 1 ? 0 : (i - 0.5) * (w / 2);
      k.soft(Math.min(0.62, w / n - 0.1), 0.15, 0.36, x, 0.65, -L / 2 + 0.3, M.linen, 0.07, -0.25);
    }
    if (!kid) {
      k.soft(0.42, 0.28, 0.12, -w / 4 + 0.05, 0.7, -L / 2 + 0.5, fabric('#b5654a'), 0.05, -0.3);
      k.soft(0.42, 0.28, 0.12, w / 4 - 0.05, 0.7, -L / 2 + 0.5, fabric('#c9b79c'), 0.05, -0.3);
    }
    k.softOn(w + 0.16, kid ? 0.75 : 1.1, 0.1, 0, 0.05, -L / 2, fabric(kid ? '#9cc1d9' : '#8d8478'), 0.04);
    if (teddy) BUILDERS.teddy(k.sub(0.1, -L / 2 + 0.55, 10, 0.56));
  },
  teddy(k) {
    const b = fabric('#a0714a');
    k.sphere(0.09, 0, 0.1, 0, b, 1, 1.1, 0.9);
    k.sphere(0.07, 0, 0.24, 0.01, b);
    for (const s of [-1, 1]) {
      k.sphere(0.028, s * 0.05, 0.3, 0, b);
      k.sphere(0.035, s * 0.07, 0.04, 0.05, b);
      k.sphere(0.03, s * 0.09, 0.14, 0.03, b);
      k.sphere(0.008, s * 0.024, 0.255, 0.065, M.black);
    }
    k.sphere(0.025, 0, 0.225, 0.065, fabric('#d8b58f'));
    k.sphere(0.008, 0, 0.235, 0.088, M.black);
  },
  nightstand(k, { books = true } = {}) {
    k.boxOn(0.46, 0.5, 0.4, 0, 0.06, 0, M.oak, 0, 0.01);
    k.legs(0.4, 0.34, 0.06, 0.03, 0.012, M.black);
    k.box(0.42, 0.005, 0.005, 0, 0.32, 0.201, M.woodDark, 0, 0);
    k.box(0.12, 0.012, 0.015, 0, 0.44, 0.205, M.brass, 0, 0.004);
    k.cyl(0.07, 0.03, -0.08, 0.575, -0.05, M.brass);
    k.lathe([[0, 0], [0.05, 0], [0.065, 0.12], [0.03, 0.2], [0, 0.2]], -0.08, 0.59, -0.05, mat('#e6dccd', { roughness: 0.3 }));
    k.cyl(0.13, 0.17, -0.08, 0.86, -0.05, glow('#ffd9a0', 0.9), 0.09);
    if (books) {
      const top = P.books(k, 0.1, 0.56, 0.04, 2);
      k.box(0.1, 0.012, 0.04, 0.1, top + 0.006, 0.04, M.black, 0.4, 0.004);
    }
  },
  wardrobe(k, { w = 1.6 } = {}) {
    k.boxOn(w, 2.25, 0.6, 0, 0, 0, M.white, 0, 0.01);
    const doors = Math.max(2, Math.round(w / 0.5));
    for (let i = 1; i < doors; i++) k.box(0.004, 2.15, 0.01, -w / 2 + (w / doors) * i, 1.15, 0.302, mat('#c9c6c0'), 0, 0);
    for (let i = 0; i < doors; i++) {
      const x = -w / 2 + (w / doors) * (i + (i % 2 ? 0.1 : 0.9));
      k.box(0.014, 0.5, 0.025, x, 1.1, 0.315, M.brass, 0, 0.005);
    }
    k.box(w, 0.08, 0.58, 0, 0.04, 0.0, M.black, 0, 0);
    // коробки сверху
    k.boxOn(0.4, 0.22, 0.35, -w / 4, 2.25, 0, mat('#d7c6a8'), 0, 0.01);
    k.boxOn(0.3, 0.16, 0.3, -w / 4 + 0.36, 2.25, 0, mat('#c4ae8a'), 0, 0.01);
  },
  sofa(k, { w = 2.2, color = '#6a7f8e' } = {}) {
    const f = fabric(color);
    const f2 = fabric(new THREE.Color(color).multiplyScalar(0.85).getStyle());
    k.softOn(w, 0.25, 0.92, 0, 0.1, 0, f2, 0.04);
    k.legs(w - 0.12, 0.78, 0.1, 0.05, 0.02, M.woodDark, 0, 0.014);
    const seats = w > 2 ? 3 : 2;
    const sw = (w - 0.36) / seats;
    for (let i = 0; i < seats; i++) k.softOn(sw - 0.02, 0.17, 0.68, -w / 2 + 0.18 + sw * (i + 0.5), 0.33, 0.09, f, 0.07);
    k.softOn(w, 0.52, 0.22, 0, 0.33, -0.35, f2, 0.06);
    for (let i = 0; i < seats; i++) k.soft(sw - 0.04, 0.44, 0.16, -w / 2 + 0.18 + sw * (i + 0.5), 0.74, -0.2, f, 0.08, -0.12);
    for (const s of [-1, 1]) k.softOn(0.18, 0.42, 0.92, s * (w / 2 - 0.09), 0.1, 0, f2, 0.07);
    k.soft(0.4, 0.38, 0.13, -w / 2 + 0.45, 0.7, -0.07, fabric('#e6c9a1'), 0.08, -0.25, 0.25);
    k.soft(0.4, 0.38, 0.13, w / 2 - 0.45, 0.7, -0.07, fabric('#d98e6b'), 0.08, -0.25, -0.2);
    // плед на подлокотнике
    k.soft(0.24, 0.05, 0.7, w / 2 - 0.09, 0.55, 0.02, fabric('#efe6d6'), 0.025);
    k.soft(0.05, 0.35, 0.7, w / 2 + 0.02, 0.38, 0.02, fabric('#efe6d6'), 0.025);
  },
  armchair(k, { color = '#c9a46e' } = {}) {
    const f = fabric(color);
    k.legs(0.66, 0.66, 0.2, 0.06, 0.02, M.woodDark, 0, 0.013);
    k.softOn(0.82, 0.2, 0.8, 0, 0.2, 0, f, 0.06);
    k.soft(0.8, 0.56, 0.18, 0, 0.66, -0.32, f, 0.08, -0.15);
    for (const s of [-1, 1]) k.softOn(0.13, 0.26, 0.78, s * 0.345, 0.38, 0, f, 0.05);
    k.softOn(0.56, 0.1, 0.62, 0, 0.38, 0.06, fabric('#d8b98a'), 0.05);
    k.soft(0.36, 0.3, 0.1, 0, 0.62, -0.18, fabric('#e9e2d4'), 0.06, -0.2);
  },
  coffeeTable(k) {
    k.soft(1.0, 0.04, 0.56, 0, 0.4, 0, M.oak, 0.02);
    k.box(0.92, 0.02, 0.48, 0, 0.13, 0, M.oak, 0, 0.005);
    k.legs(0.94, 0.5, 0.38, 0.03, 0.016, M.black);
    const t = P.books(k, -0.22, 0.42, 0.02, 3, 0.2);
    P.candle(k, -0.22, t, 0.02);
    P.vase(k, 0.26, 0.42, -0.08, '#3d6b73', false);
    k.box(0.05, 0.015, 0.16, 0.1, 0.43, 0.14, M.black, 0.5, 0.005);
    P.mug(k, 0.32, 0.42, 0.14, '#e9d8c4');
    P.books(k, 0.25, 0.15, 0.05, 2);
  },
  sideTable(k) {
    k.cyl(0.22, 0.03, 0, 0.55, 0, M.oak, 0.22, 32);
    k.cyl(0.02, 0.53, 0, 0.27, 0, M.black);
    k.cyl(0.16, 0.02, 0, 0.01, 0, M.black);
    k.cyl(0.05, 0.25, -0.05, 0.69, 0, mat('#e3d5bf', { roughness: 0.3 }), 0.06);
    k.cyl(0.13, 0.16, -0.05, 0.9, 0, glow('#ffd9a0', 0.9), 0.1);
    P.mug(k, 0.1, 0.565, 0.08, '#c66b45');
  },
  diningTable(k, { w = 0.9, d = 0.9, chairs = 2, round = false } = {}) {
    if (round) {
      k.cyl(w / 2, 0.035, 0, 0.74, 0, M.oak, w / 2, 40);
      k.cyl(0.04, 0.7, 0, 0.37, 0, M.black);
      k.cyl(0.22, 0.03, 0, 0.015, 0, M.black, 0.2);
    } else {
      k.soft(w, 0.035, d, 0, 0.74, 0, M.oak, 0.015);
      k.legs(w, d, 0.72, 0.05, 0.022, M.black, 0, 0.018);
    }
    const spots =
      d > 1
        ? [[w / 2 + 0.3, -d / 4, -90], [w / 2 + 0.3, d / 4, -90], [-w / 2 - 0.3, -d / 4, 90], [-w / 2 - 0.3, d / 4, 90]]
        : [[0, d / 2 + 0.3, 180], [0, -d / 2 - 0.3, 0], [w / 2 + 0.3, 0, -90], [-w / 2 - 0.3, 0, 90]];
    for (let i = 0; i < chairs; i++) {
      const [x, z, r] = spots[i];
      BUILDERS.chair(k.sub(x, z, r));
      // сервировка
      const px = x * 0.45;
      const pz = z * (d > 1 ? 1 : 0.45);
      const sx = d > 1 ? x * 0.55 : x * 0.5;
      const sz = d > 1 ? z : z * 0.5;
      k.box(0.3, 0.004, 0.22, sx, 0.76, sz, fabric('#d9cbb5'), (r * D) % Math.PI, 0);
      P.plate(k, sx, 0.762, sz, 0.11);
      if (i % 2 === 0) P.mug(k, px * 0.4 + sx * 0.6 + 0.08, 0.758, sz * 0.8, '#ffffff');
    }
    P.vase(k, 0, 0.758, 0, '#e8e2d8');
    // подвесной светильник над столом
    k.cyl(0.004, 0.95, 0, 2.22, 0, M.black, 0.004, 6);
    k.lathe([[0.02, 0.18], [0.06, 0.16], [0.17, 0.02], [0.18, 0], [0.17, 0], [0.06, 0.15], [0.02, 0.17]], 0, 1.56, 0, mat('#2d3a33', { roughness: 0.4, side: THREE.DoubleSide }));
    k.sphere(0.04, 0, 1.6, 0, glow('#ffe2b0', 2));
  },
  chair(k) {
    k.legs(0.42, 0.42, 0.44, 0.03, 0.014, M.oak, 0, 0.012);
    k.soft(0.45, 0.05, 0.45, 0, 0.465, 0, fabric('#e2dccf'), 0.02);
    k.soft(0.43, 0.3, 0.03, 0, 0.74, -0.21, M.oak, 0.012, -0.08);
    for (const s of [-1, 1]) k.cyl(0.012, 0.3, s * 0.18, 0.6, -0.2, M.oak, 0.012, 8);
  },
  tvUnit(k, { w = 1.6 } = {}) {
    k.boxOn(w, 0.42, 0.42, 0, 0.08, 0, M.oak, 0, 0.012);
    k.legs(w - 0.1, 0.36, 0.08, 0.04, 0.015, M.black);
    for (let i = 1; i < 3; i++) k.box(0.004, 0.38, 0.01, -w / 2 + (w / 3) * i, 0.29, 0.212, M.woodDark, 0, 0);
    const tw = Math.min(1.45, w * 0.82);
    const th = tw * 0.57;
    k.box(tw, th, 0.03, 0, 1.25, -0.17, M.screen, 0, 0.004);
    k.box(tw + 0.016, th + 0.016, 0.02, 0, 1.25, -0.19, M.black, 0, 0.006);
    k.box(w * 0.5, 0.06, 0.09, 0, 0.53, 0.02, M.black, 0, 0.02);
    P.plantSmall(k, -w / 2 + 0.15, 0.5, 0, 1.3);
    P.vase(k, w / 2 - 0.16, 0.5, -0.05, '#c9b79c', false);
    P.books(k, w / 2 - 0.4, 0.5, 0.02, 3);
  },
  tvWall(k, { w = 1.1 } = {}) {
    const th = w * 0.57;
    k.box(w, th, 0.03, 0, 1.3, 0.03, M.screen, 0, 0.004);
    k.box(w + 0.016, th + 0.016, 0.02, 0, 1.3, 0.01, M.black, 0, 0.006);
  },
  desk(k, { w = 1.2, kids = false } = {}) {
    k.soft(w, 0.03, 0.6, 0, 0.745, 0, kids ? M.white : M.oak, 0.01);
    for (const s of [-1, 1]) k.boxOn(0.03, 0.73, 0.56, s * (w / 2 - 0.03), 0, 0, M.white, 0, 0.005);
    k.boxOn(0.4, 0.5, 0.5, w / 2 - 0.25, 0.22, 0, M.white, 0, 0.008);
    for (let i = 0; i < 3; i++) k.box(0.12, 0.012, 0.012, w / 2 - 0.25, 0.3 + i * 0.16, 0.255, M.brass, 0, 0.004);
    // ноутбук
    k.box(0.33, 0.012, 0.23, -0.1, 0.768, 0.05, mat('#b9bcc1', { metalness: 0.8, roughness: 0.3 }), 0, 0.004);
    k.box(0.33, 0.22, 0.008, -0.1, 0.875, -0.065, mat('#b9bcc1', { metalness: 0.8, roughness: 0.3 }), 0, 0.003);
    k.box(0.3, 0.19, 0.002, -0.1, 0.875, -0.06, M.screen, 0, 0);
    // лампа
    k.cyl(0.06, 0.02, -w / 2 + 0.15, 0.77, -0.15, M.black);
    k.cyl(0.008, 0.36, -w / 2 + 0.15, 0.95, -0.15, M.black, 0.008, 6, 0, 0.2);
    k.cyl(0.07, 0.1, -w / 2 + 0.11, 1.13, -0.1, glow('#ffe2b0', 1.2), 0.03);
    P.mug(k, w / 2 - 0.35, 0.76, 0.15, '#2f6f8f');
    if (kids) {
      k.cyl(0.05, 0.012, w / 2 - 0.15, 0.766, -0.12, M.brass);
      k.cyl(0.005, 0.1, w / 2 - 0.15, 0.81, -0.12, M.brass);
      k.sphere(0.1, w / 2 - 0.15, 0.95, -0.12, mat('#3b82c4', { roughness: 0.4 }));
      k.torus(0.11, 0.004, w / 2 - 0.15, 0.95, -0.12, M.brass, Math.PI, 0, Math.PI / 2, 0.4);
    } else P.books(k, w / 2 - 0.15, 0.76, -0.12, 4);
    BUILDERS.officeChair(k.sub(0, 0.55, 180));
  },
  officeChair(k) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      k.box(0.28, 0.025, 0.04, Math.cos(a) * 0.14, 0.06, Math.sin(a) * 0.14, M.black, -a, 0.008);
      k.sphere(0.025, Math.cos(a) * 0.27, 0.025, Math.sin(a) * 0.27, M.black);
    }
    k.cyl(0.025, 0.36, 0, 0.25, 0, M.chrome);
    k.soft(0.48, 0.08, 0.46, 0, 0.47, 0, fabric('#2f3640'), 0.03);
    k.soft(0.44, 0.5, 0.07, 0, 0.8, -0.22, fabric('#2f3640'), 0.03, -0.1);
  },
  dresser(k, { w = 1.0 } = {}) {
    k.boxOn(w, 0.8, 0.45, 0, 0.1, 0, M.white, 0, 0.012);
    k.legs(w - 0.06, 0.4, 0.1, 0.04, 0.018, M.oak, 0, 0.012);
    for (let i = 0; i < 3; i++) {
      k.box(w - 0.04, 0.004, 0.01, 0, 0.36 + i * 0.25, 0.227, mat('#cfccc5'), 0, 0);
      k.box(0.2, 0.014, 0.02, 0, 0.24 + i * 0.25, 0.235, M.brass, 0, 0.005);
    }
    P.vase(k, -w / 2 + 0.2, 0.9, 0, '#3d6b73');
    P.candle(k, w / 2 - 0.15, 0.9, 0.05);
    P.books(k, w / 2 - 0.2, 0.9, -0.08, 2);
    // круглое зеркало над комодом
    k.torus(0.32, 0.018, 0, 1.55, -0.2, M.brass);
    k.cyl(0.31, 0.01, 0, 1.55, -0.21, M.mirror, 0.31, 40, Math.PI / 2);
  },
  bookshelf(k, { w = 1.2 } = {}) {
    const h = 1.9;
    const wood = M.oak;
    k.boxOn(w, 0.03, 0.32, 0, 0, 0, wood, 0, 0.004);
    for (const s of [-1, 1]) k.boxOn(0.03, h, 0.32, s * (w / 2 - 0.015), 0, 0, wood, 0, 0.004);
    k.box(w, h, 0.02, 0, h / 2, -0.15, M.white, 0, 0);
    const colors = ['#b03a2e', '#2e4053', '#d4ac0d', '#1e8449', '#7d3c98', '#e5e0d5', '#a04000', '#34495e'];
    let ci = 0;
    for (let s = 0; s < 5; s++) {
      const y = 0.03 + s * 0.38;
      k.boxOn(w - 0.06, 0.02, 0.3, 0, y + 0.36, 0, wood, 0, 0.003);
      let x = -w / 2 + 0.06;
      while (x < w / 2 - 0.12) {
        const bw = 0.025 + ((ci * 7) % 5) * 0.008;
        const bh = 0.2 + ((ci * 3) % 4) * 0.03;
        if ((s + ci) % 9 === 0) {
          if (s % 2) P.vase(k, x + 0.06, y, 0, '#e3d5bf', false);
          else P.plantSmall(k, x + 0.06, y, 0, 1);
          x += 0.16;
        } else k.boxOn(bw, bh, 0.2 + (ci % 3) * 0.02, x + bw / 2, y, 0, mat(colors[ci % colors.length], { roughness: 0.6 }), 0, 0.003);
        x += bw + 0.004;
        ci++;
      }
    }
  },
  shelves(k, { w = 1.2, kids = false } = {}) {
    const h = kids ? 1.1 : 1.9;
    const n = kids ? 3 : 5;
    for (const s of [-1, 1]) k.boxOn(0.03, h, 0.4, s * (w / 2 - 0.015), 0, 0, kids ? M.white : M.metal, 0, 0.004);
    const colors = kids ? ['#e74c3c', '#f1c40f', '#3498db', '#2ecc71'] : ['#c8b68e', '#9c8a6a', '#e1d7c3'];
    for (let i = 0; i < n; i++) {
      const y = (h / n) * i + 0.02;
      k.boxOn(w, 0.02, 0.4, 0, y, 0, kids ? M.white : M.metal, 0, 0.004);
      for (let j = 0; j < 3; j++) {
        if ((i + j) % 3 === 2) continue;
        k.boxOn(w / 3 - 0.06, (h / n) * 0.6, 0.32, -w / 3 + (w / 3) * j, y + 0.02, 0, mat(colors[(i + j) % colors.length], { roughness: 0.7 }), 0, 0.01);
      }
    }
    if (kids) BUILDERS.teddy(k.sub(0.25, 0, 0, h + 0.02));
  },
  kitchen(k, { len = 3.0 } = {}) {
    const front = mat('#4f6f63', { roughness: 0.45 });
    const top = mat('#e9e4da', { roughness: 0.18 });
    k.boxOn(len, 0.1, 0.55, 0, 0, -0.02, M.black, 0, 0);
    k.boxOn(len, 0.76, 0.6, 0, 0.1, 0, front, 0, 0.004);
    k.soft(len + 0.02, 0.04, 0.63, 0, 0.88, 0.01, top, 0.008);
    const n = Math.round(len / 0.6);
    for (let i = 1; i < n; i++) k.box(0.004, 0.74, 0.01, -len / 2 + (len / n) * i, 0.48, 0.302, M.black, 0, 0);
    for (let i = 0; i < n; i++) k.box(0.28, 0.014, 0.022, -len / 2 + (len / n) * (i + 0.5), 0.8, 0.31, M.brass, 0, 0.005);
    // фартук-плитка
    k.box(len, 0.6, 0.01, 0, 1.2, -0.295, mat('#f4f1ea', { roughness: 0.15 }), 0, 0);
    // верхние шкафы + подсветка
    k.boxOn(len, 0.72, 0.34, 0, 1.52, -0.13, M.white, 0, 0.008);
    for (let i = 1; i < n; i++) k.box(0.004, 0.7, 0.01, -len / 2 + (len / n) * i, 1.88, 0.042, mat('#cfccc5'), 0, 0);
    k.box(len - 0.1, 0.012, 0.03, 0, 1.51, 0.0, glow('#fff1d6', 1.8), 0, 0);
    // мойка
    const sx = -len / 2 + 0.55;
    k.box(0.5, 0.012, 0.42, sx, 0.902, 0.02, M.chrome, 0, 0);
    k.box(0.42, 0.01, 0.32, sx, 0.904, 0.02, mat('#7d858c', { metalness: 0.85, roughness: 0.25 }), 0, 0);
    k.cyl(0.016, 0.32, sx, 1.06, -0.2, M.chrome);
    k.torus(0.08, 0.012, sx, 1.22, -0.12, M.chrome, Math.PI, 0, Math.PI / 2, 0);
    k.cyl(0.012, 0.06, sx, 1.19, -0.04, M.chrome);
    P.bottle(k, sx + 0.3, 0.9, -0.2, '#5aa36b', 0.2);
    // варочная панель, кастрюля и сковорода
    const cx = len / 2 - 0.75;
    k.box(0.58, 0.008, 0.5, cx, 0.904, 0.02, mat('#111214', { roughness: 0.05 }), 0, 0);
    for (const [dx, dz] of [[-0.14, -0.1], [0.14, -0.1], [-0.14, 0.12], [0.14, 0.12]]) k.torus(0.07, 0.003, cx + dx, 0.909, 0.02 + dz, mat('#5a5f66'), Math.PI * 2, Math.PI / 2);
    P.pot(k, cx - 0.14, 0.908, -0.08);
    P.pan(k, cx + 0.14, 0.908, 0.14, -0.6);
    // духовка
    k.box(0.58, 0.55, 0.01, cx, 0.5, 0.306, mat('#151619', { roughness: 0.05, metalness: 0.4 }), 0, 0);
    k.box(0.44, 0.016, 0.025, cx, 0.74, 0.33, M.chrome, 0, 0.006);
    P.towel(k, cx + 0.1, 0.62, 0.34, 0.16, 0.24, '#c2493d');
    // вытяжка
    k.boxOn(0.6, 0.06, 0.48, cx, 1.44, -0.06, M.chrome, 0, 0.01);
    // чайник, кофемашина, тостер, доска, приборы
    const mid = (sx + 0.25 + cx - 0.3) / 2;
    P.kettle(k, mid - 0.05, 0.9, -0.12);
    P.board(k, mid + 0.02, 0.9, 0.12);
    P.coffee(k, -len / 2 + 0.15, 0.9, -0.12);
    P.toaster(k, len / 2 - 0.2, 0.9, -0.12);
    P.utensils(k, cx - 0.42, 0.9, -0.2);
    // специи на полке
    k.box(0.6, 0.02, 0.1, mid, 1.32, -0.25, M.oak, 0, 0.004);
    for (let i = 0; i < 6; i++) {
      k.cyl(0.022, 0.08, mid - 0.25 + i * 0.1, 1.37, -0.25, M.clearGlass);
      k.cyl(0.023, 0.02, mid - 0.25 + i * 0.1, 1.42, -0.25, ['#b03a2e', '#d4ac0d', '#5d4037', '#2e7d32', '#e67e22', '#795548'][i] ? mat(['#b03a2e', '#d4ac0d', '#5d4037', '#2e7d32', '#e67e22', '#795548'][i]) : M.black);
    }
  },
  fridge(k) {
    const body = mat('#dfe3e6', { metalness: 0.75, roughness: 0.25 });
    k.boxOn(0.64, 1.92, 0.64, 0, 0, 0, body, 0, 0.02);
    k.box(0.62, 0.006, 0.01, 0, 1.25, 0.322, M.darkFrame, 0, 0);
    k.box(0.02, 0.5, 0.035, -0.25, 1.55, 0.34, M.chrome, 0, 0.008);
    k.box(0.02, 0.4, 0.035, -0.25, 0.9, 0.34, M.chrome, 0, 0.008);
    // магниты и рисунок
    k.box(0.15, 0.2, 0.004, 0.08, 1.55, 0.323, mat('#fdf6e3'), 0.1, 0);
    k.box(0.1, 0.07, 0.004, 0.15, 1.4, 0.323, mat('#f4c2c2'), -0.1, 0);
    k.sphere(0.015, 0.03, 1.66, 0.33, mat('#e74c3c'));
    k.sphere(0.015, 0.16, 1.45, 0.33, mat('#3498db'));
  },
  toilet(k) {
    k.softOn(0.38, 0.38, 0.18, 0, 0.42, -0.24, M.porcelain, 0.04);
    k.box(0.08, 0.012, 0.04, 0, 0.81, -0.24, M.chrome, 0, 0.004);
    k.lathe([[0.12, 0], [0.14, 0.05], [0.18, 0.3], [0.2, 0.4], [0, 0.4]], 0, 0, 0.0, M.porcelain);
    k.put(new THREE.CylinderGeometry(1, 1, 1, 32), M.porcelain, 0, 0.415, 0.04, 0, 0, 0, 0.19, 0.03, 0.25);
    k.put(new THREE.CylinderGeometry(1, 1, 1, 32), mat('#ffffff', { roughness: 0.1 }), 0, 0.44, 0.04, 0, 0, 0, 0.19, 0.02, 0.25);
    // держатель бумаги и ёршик
    k.cyl(0.008, 0.6, 0.34, 0.3, -0.12, M.chrome);
    k.cyl(0.1, 0.01, 0.34, 0.005, -0.12, M.chrome);
    k.cyl(0.055, 0.1, 0.34, 0.68, -0.07, mat('#ffffff', { roughness: 0.9 }), 0.055, 20, 0, Math.PI / 2);
    k.cyl(0.05, 0.36, 0.34, 0.2, 0.05, M.chrome, 0.045);
  },
  bathtub(k, { len = 1.7 } = {}) {
    k.softOn(len, 0.56, 0.75, 0, 0, 0, M.porcelain, 0.04);
    k.soft(len - 0.14, 0.4, 0.6, 0, 0.42, 0, mat('#eef3f4', { roughness: 0.05 }), 0.12);
    k.box(len - 0.16, 0.01, 0.58, 0, 0.48, 0, mat('#9fd0dc', { roughness: 0.02, transparent: true, opacity: 0.55 }), 0, 0);
    k.cyl(0.02, 0.25, -len / 2 + 0.1, 0.68, -0.3, M.chrome);
    k.cyl(0.015, 0.14, -len / 2 + 0.16, 0.78, -0.3, M.chrome, 0.015, 8, 0, Math.PI / 2);
    // душевая лейка и стеклянная шторка
    k.cyl(0.01, 1.2, -len / 2 + 0.1, 1.2, -0.33, M.chrome);
    k.cyl(0.09, 0.02, -len / 2 + 0.2, 1.85, -0.25, M.chrome);
    k.box(0.75, 1.3, 0.008, -len / 2 + 0.45, 1.21, 0.37, M.railGlass, 0, 0);
    // флаконы на бортике
    P.bottle(k, len / 2 - 0.12, 0.56, -0.3, '#f39c9c', 0.18);
    P.bottle(k, len / 2 - 0.2, 0.56, -0.31, '#8fc1e3', 0.15);
    P.bottle(k, len / 2 - 0.28, 0.56, -0.3, '#ffffff', 0.2);
    k.soft(0.1, 0.04, 0.07, len / 2 - 0.4, 0.58, -0.3, mat('#f6e6a8', { roughness: 0.6 }), 0.015);
    // коврик
    k.soft(0.6, 0.015, 0.4, len / 2 - 0.45, 0.008, 0.62, fabric('#7fb3c8'), 0.006);
  },
  vanity(k, { w = 0.6 } = {}) {
    k.boxOn(w, 0.45, 0.46, 0, 0.38, 0, M.oak, 0, 0.01);
    k.box(w - 0.04, 0.004, 0.01, 0, 0.6, 0.231, M.woodDark, 0, 0);
    k.softOn(w + 0.02, 0.05, 0.48, 0, 0.83, 0.005, M.porcelain, 0.02);
    k.lathe([[0, -0.08], [0.15, -0.075], [0.18, 0], [0.17, 0.005], [0, -0.07]], 0, 0.885, 0.04, M.porcelain);
    k.cyl(0.015, 0.2, 0, 0.98, -0.17, M.chrome);
    k.cyl(0.01, 0.08, 0, 1.07, -0.13, M.chrome, 0.01, 8, Math.PI / 2);
    // зеркало-шкаф с подсветкой
    k.boxOn(w, 0.72, 0.14, 0, 1.18, -0.16, M.white, 0, 0.008);
    k.box(w - 0.02, 0.7, 0.005, 0, 1.54, -0.088, M.mirror, 0, 0);
    k.box(w * 0.85, 0.025, 0.06, 0, 1.92, -0.15, glow('#fff1d6', 1.6), 0, 0.01);
    // стакан с щётками, мыло
    k.cyl(0.03, 0.1, w / 2 - 0.08, 0.905, -0.16, M.clearGlass);
    k.cyl(0.004, 0.18, w / 2 - 0.09, 0.98, -0.16, mat('#3498db'), 0.004, 6, 0, 0.15);
    k.cyl(0.004, 0.18, w / 2 - 0.07, 0.98, -0.16, mat('#e74c3c'), 0.004, 6, 0, -0.15);
    P.bottle(k, -w / 2 + 0.07, 0.855, -0.15, '#d9c3a5', 0.15);
    // полотенце сбоку
    P.towel(k, w / 2 + 0.03, 0.7, 0, 0.02, 0.4, '#ffffff', Math.PI / 2);
  },
  sinkSmall(k) {
    k.softOn(0.42, 0.12, 0.3, 0, 0.72, 0, M.porcelain, 0.04);
    k.cyl(0.012, 0.12, 0, 0.9, -0.1, M.chrome);
    k.box(0.4, 0.5, 0.02, 0, 1.35, -0.14, M.mirror, 0, 0.005);
    P.bottle(k, 0.14, 0.84, -0.08, '#8fc1e3', 0.12);
    P.towel(k, -0.3, 0.9, -0.12, 0.25, 0.35, '#c8dbe8');
  },
  shower(k) {
    k.boxOn(0.9, 0.06, 0.9, 0, 0, 0, M.porcelain, 0, 0.01);
    const g = M.railGlass;
    k.box(0.9, 1.95, 0.008, 0, 1.03, 0.445, g, 0, 0);
    k.box(0.008, 1.95, 0.9, 0.445, 1.03, 0, g, 0, 0);
    k.box(0.9, 0.025, 0.025, 0, 2.0, 0.445, M.chrome, 0, 0.006);
    k.box(0.025, 0.025, 0.9, 0.445, 2.0, 0, M.chrome, 0, 0.006);
    k.cyl(0.012, 1.1, -0.35, 1.45, -0.42, M.chrome);
    k.cyl(0.12, 0.015, -0.3, 2.0, -0.3, M.chrome);
    P.bottle(k, -0.3, 0.06, -0.38, '#f39c9c', 0.2);
    P.bottle(k, -0.2, 0.06, -0.39, '#ffffff', 0.17);
  },
  washer(k) {
    k.boxOn(0.6, 0.85, 0.58, 0, 0, 0, M.white, 0, 0.02);
    k.torus(0.18, 0.025, 0, 0.45, 0.3, mat('#cfd6da', { metalness: 0.8, roughness: 0.2 }));
    k.cyl(0.16, 0.02, 0, 0.45, 0.3, mat('#2b3138', { roughness: 0.05 }), 0.16, 32, Math.PI / 2);
    k.box(0.5, 0.08, 0.01, 0, 0.78, 0.292, mat('#e2e6e9'), 0, 0);
    k.cyl(0.025, 0.02, 0.18, 0.78, 0.3, M.chrome, 0.025, 16, Math.PI / 2);
    // корзина для белья сверху
    k.softOn(0.4, 0.22, 0.3, 0, 0.85, 0, mat('#d8c7a6', { roughness: 0.9 }), 0.03);
    P.towel(k, 0, 1.1, 0, 0.3, 0.06, '#f2c6b4');
  },
  towelRail(k) {
    for (const s of [-1, 1]) k.cyl(0.012, 0.8, s * 0.22, 1.2, 0.04, M.chrome);
    for (let i = 0; i < 5; i++) k.cyl(0.01, 0.44, 0, 0.85 + i * 0.17, 0.04, M.chrome, 0.01, 8, 0, Math.PI / 2);
    P.towel(k, 0, 1.25, 0.07, 0.4, 0.55, '#ffffff');
    P.towel(k, 0, 1.0, 0.09, 0.4, 0.2, '#7fb3c8');
  },
  laundry(k) {
    k.cyl(0.2, 0.5, 0, 0.25, 0, mat('#cbb68f', { roughness: 0.95 }), 0.22);
    k.soft(0.3, 0.1, 0.3, 0, 0.52, 0, fabric('#e8e3db'), 0.05);
  },
  mirror(k) {
    k.box(0.66, 1.06, 0.03, 0, 1.45, 0.015, M.oak, 0, 0.01);
    k.box(0.58, 0.98, 0.006, 0, 1.45, 0.033, M.mirror, 0, 0);
  },
  coatHooks(k) {
    k.box(1.0, 0.12, 0.03, 0, 1.75, 0.015, M.oak, 0, 0.006);
    for (let i = 0; i < 5; i++) k.cyl(0.012, 0.08, -0.4 + i * 0.2, 1.75, 0.06, M.brass, 0.012, 8, Math.PI / 2);
    const coats = [['#3d4f5c', -0.4], ['#a0522d', 0.0], ['#d8cbb5', 0.4]];
    for (const [c, x] of coats) {
      k.soft(0.4, 0.85, 0.14, x, 1.3, 0.1, fabric(c), 0.06);
      k.soft(0.24, 0.12, 0.12, x, 1.7, 0.1, fabric(c), 0.05);
    }
    k.torus(0.12, 0.03, -0.2, 1.72, 0.1, fabric('#7a2e2e'), Math.PI * 2, Math.PI / 2 - 0.2);
    // шляпа на полке
    k.box(1.0, 0.025, 0.25, 0, 1.92, 0.12, M.oak, 0, 0.006);
    k.cyl(0.16, 0.012, 0.25, 1.94, 0.12, fabric('#5d4b3a'));
    k.cyl(0.09, 0.1, 0.25, 1.99, 0.12, fabric('#5d4b3a'), 0.085);
  },
  shoes(k) {
    const pairs = [['#2b2b2b', -0.3], ['#e8e3db', 0], ['#8b5a2b', 0.3]];
    for (const [c, x] of pairs)
      for (const s of [-1, 1]) {
        k.soft(0.1, 0.08, 0.27, x + s * 0.06, 0.04, 0, mat(c, { roughness: 0.6 }), 0.035);
        k.box(0.1, 0.015, 0.27, x + s * 0.06, 0.008, 0.005, mat('#f2f2f2'), 0, 0.004);
      }
  },
  umbrella(k) {
    k.cyl(0.09, 0.45, 0, 0.225, 0, mat('#30343a', { roughness: 0.4, metalness: 0.5 }), 0.1);
    k.cyl(0.03, 0.75, 0.02, 0.6, 0, fabric('#1f4e79'), 0.012, 10, 0.05);
    k.torus(0.04, 0.008, 0.04, 1.0, 0, M.woodDark, Math.PI, 0, 0, 0);
  },
  bench(k, { w = 1.0 } = {}) {
    k.boxOn(w, 0.36, 0.34, 0, 0.06, 0, M.oak, 0, 0.012);
    k.legs(w - 0.05, 0.3, 0.06, 0.03, 0.015, M.black);
    k.softOn(w - 0.02, 0.07, 0.34, 0, 0.42, 0, fabric('#6b7b8c'), 0.03);
    k.soft(0.28, 0.1, 0.12, -w / 2 + 0.2, 0.12, 0.06, mat('#3b2a20', { roughness: 0.5 }), 0.04);
    k.soft(0.28, 0.1, 0.12, -w / 2 + 0.2, 0.12, -0.08, mat('#3b2a20', { roughness: 0.5 }), 0.04);
  },
  console(k) {
    k.soft(0.9, 0.03, 0.3, 0, 0.8, 0, M.oak, 0.01);
    k.legs(0.86, 0.26, 0.8, 0.02, 0.012, M.black);
    P.vase(k, -0.25, 0.815, 0, '#e5d3b3', true);
    P.bowl(k, 0.2, 0.815, 0, 0.09, '#2f3338');
    k.box(0.05, 0.01, 0.03, 0.2, 0.84, 0, M.brass, 0.6, 0.003);
  },
  rug(k, { w = 2, d = 1.4, color = '#b5a48b', round = false } = {}) {
    if (round) {
      k.cyl(w / 2, 0.014, 0, 0.007, 0, fabric(color), w / 2, 48);
      k.cyl(w / 2 - 0.15, 0.015, 0, 0.0075, 0, fabric(new THREE.Color(color).multiplyScalar(1.15).getStyle()), w / 2 - 0.15, 48);
    } else {
      k.soft(w, 0.014, d, 0, 0.007, 0, fabric(color), 0.006);
      k.box(w - 0.2, 0.015, d - 0.2, 0, 0.0075, 0, fabric(new THREE.Color(color).multiplyScalar(1.12).getStyle()), 0, 0);
      k.box(w - 0.4, 0.016, d - 0.4, 0, 0.008, 0, fabric(color), 0, 0);
    }
  },
  plant(k, { small = false, tall = false } = {}) {
    const s = small ? 0.6 : tall ? 1.35 : 1;
    k.lathe([[0, 0], [0.13 * s, 0], [0.17 * s, 0.3 * s], [0.18 * s, 0.32 * s], [0.15 * s, 0.32 * s], [0, 0.28 * s]], 0, 0, 0, mat(small ? '#c66b45' : '#e8e2d8', { roughness: 0.5 }));
    k.cyl(0.02 * s, 0.6 * s, 0, 0.6 * s, 0, M.woodDark);
    const lm = [mat('#4f8a46', { roughness: 0.7 }), mat('#5f9e55', { roughness: 0.7 }), mat('#3f7a3a', { roughness: 0.7 })];
    let r = 3;
    for (let i = 0; i < 14; i++) {
      r = (r * 16807) % 2147483647;
      const a = (r % 628) / 100;
      const h = 0.55 + ((r >> 4) % 60) / 100;
      const rad = 0.08 + ((r >> 8) % 12) / 100;
      k.sphere(0.13 * s, Math.cos(a) * rad * s, h * s, Math.sin(a) * rad * s, lm[i % 3], 1.15, 0.7, 1);
    }
  },
  floorLamp(k) {
    k.cyl(0.16, 0.025, 0, 0.0125, 0, M.black);
    k.cyl(0.012, 1.45, 0, 0.75, 0, M.brass);
    k.cyl(0.22, 0.3, 0, 1.55, 0, glow('#ffd99a', 1.0), 0.16);
  },
  balconySet(k) {
    k.cyl(0.3, 0.025, 0, 0.71, 0, M.oak, 0.3, 32);
    k.cyl(0.022, 0.68, 0, 0.35, 0, M.black);
    k.cyl(0.18, 0.02, 0, 0.01, 0, M.black);
    for (const s of [-1, 1]) BUILDERS.chair(k.sub(-s * 0.62, 0, s * 90));
    P.mug(k, 0.1, 0.722, 0, '#ffffff');
    P.mug(k, -0.12, 0.722, 0.08, '#e9d8c4');
    P.plantSmall(k, -0.05, 0.722, -0.12, 1);
    // фонарь-свеча
    k.box(0.14, 0.24, 0.14, 0.4, 0.12, 0.35, M.clearGlass, 0, 0.005);
    k.cyl(0.035, 0.08, 0.4, 0.05, 0.35, glow('#ffb560', 1.5));
    // плед на стуле
    k.soft(0.44, 0.05, 0.4, -0.62, 0.52, 0, fabric('#c9785d'), 0.02);
  },
  dryer(k) {
    for (const s of [-1, 1]) {
      k.cyl(0.01, 1.0, s * 0.45, 0.5, -0.15, M.metal, 0.01, 6, 0.3);
      k.cyl(0.01, 1.0, s * 0.45, 0.5, 0.15, M.metal, 0.01, 6, -0.3);
    }
    for (let i = 0; i < 6; i++) k.cyl(0.005, 0.9, 0, 0.95, -0.2 + i * 0.08, M.metal, 0.005, 6, 0, Math.PI / 2);
    k.soft(0.4, 0.4, 0.01, -0.2, 0.75, -0.04, fabric('#d6e4f0'), 0.003);
    k.soft(0.3, 0.3, 0.01, 0.2, 0.8, 0.12, fabric('#f2c6b4'), 0.003);
  },
  toys(k) {
    k.softOn(0.5, 0.3, 0.35, 0, 0, 0, mat('#3498db', { roughness: 0.5 }), 0.03);
    k.softOn(0.15, 0.15, 0.15, 0.4, 0, 0.1, mat('#e74c3c', { roughness: 0.5 }), 0.02);
    k.softOn(0.12, 0.12, 0.12, 0.42, 0.15, 0.1, mat('#f1c40f', { roughness: 0.5 }), 0.02);
    k.sphere(0.1, -0.35, 0.1, 0.25, mat('#2ecc71', { roughness: 0.4 }));
    // машинка
    k.soft(0.2, 0.07, 0.1, 0.1, 0.06, 0.35, mat('#e74c3c', { roughness: 0.3 }), 0.02);
    k.soft(0.1, 0.05, 0.08, 0.08, 0.11, 0.35, mat('#e74c3c', { roughness: 0.3 }), 0.02);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.cyl(0.025, 0.02, 0.1 + sx * 0.06, 0.025, 0.35 + sz * 0.05, M.black, 0.025, 12, Math.PI / 2);
    BUILDERS.teddy(k.sub(-0.1, 0.0, 20, 0.3));
  },
  // картина на стене (y — центр по высоте)
  art(k, { w = 0.6, h = 0.8, y = 1.55, v = 0 } = {}) {
    k.box(w + 0.05, h + 0.05, 0.03, 0, y, 0.015, v % 2 ? M.black : M.oak, 0, 0.006);
    k.box(w - 0.02, h - 0.02, 0.005, 0, y, 0.032, M.white, 0, 0);
    k.plane(w - 0.12, h - 0.12, 0, y, 0.036, artMaterial(v));
  },
  clock(k, { y = 1.95 } = {}) {
    k.cyl(0.16, 0.035, 0, y, 0.018, M.black, 0.16, 40, Math.PI / 2);
    k.cyl(0.145, 0.004, 0, y, 0.037, M.white, 0.145, 40, Math.PI / 2);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      k.box(0.006, 0.02, 0.003, Math.sin(a) * 0.12, y + Math.cos(a) * 0.12, 0.04, M.black, 0, 0);
    }
    k.box(0.006, 0.08, 0.003, 0.02, y + 0.03, 0.042, M.black, 0, 0);
    k.box(0.005, 0.11, 0.003, -0.03, y - 0.04, 0.043, M.black, 0, 0);
  },
  wallShelf(k, { w = 0.9, y = 1.6 } = {}) {
    k.box(w, 0.03, 0.22, 0, y, 0.11, M.oak, 0, 0.005);
    P.books(k, -w / 2 + 0.15, y + 0.015, 0.11, 3);
    P.plantSmall(k, 0.05, y + 0.015, 0.11, 1);
    P.vase(k, w / 2 - 0.12, y + 0.015, 0.11, '#3d6b73', false);
  },
  slippers(k) {
    for (const s of [-1, 1]) {
      k.soft(0.1, 0.04, 0.26, s * 0.07, 0.02, 0, fabric('#d9c8b4'), 0.02);
      k.soft(0.1, 0.03, 0.12, s * 0.07, 0.05, 0.06, fabric('#d9c8b4'), 0.015);
    }
  },
  stool(k) {
    k.cyl(0.17, 0.04, 0, 0.45, 0, M.oak, 0.17, 24);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      k.cyl(0.015, 0.45, Math.cos(a) * 0.11, 0.22, Math.sin(a) * 0.11, M.black, 0.015, 8, Math.sin(a) * 0.15, -Math.cos(a) * 0.15);
    }
  },
};

// Навесные предметы: части выше 1.3 м уходят в отдельную группу — она скрыта в режиме плана
const WALL_HUNG = new Set(['kitchen', 'vanity', 'sinkSmall', 'mirror', 'diningTable', 'art', 'clock', 'wallShelf', 'coatHooks', 'towelRail', 'dresser', 'bathtub']);

export function addFurniture(batch, item, upper) {
  const [type, x, z, rot, params] = item;
  const builder = BUILDERS[type];
  if (!builder) {
    console.warn('Нет мебели', type);
    return;
  }
  const base = new THREE.Matrix4().makeRotationY(rot * D).setPosition(x, 0, z);
  builder(new Kit(batch, base, WALL_HUNG.has(type) ? upper : null), params || {});
}

// Потолочные светильники разных типов
export function ceilingLamp(batch, x, z, h, type) {
  const k = new Kit(batch, new THREE.Matrix4().setPosition(x, 0, z));
  if (type === 'bath' || type === 'toilet' || type === 'wc' || type === 'hall' || type === 'pantry') {
    // точечные светильники
    const pts = type === 'hall' ? [[-0.8, 0], [0, 0], [0.8, 0]] : type === 'bath' || type === 'wc' ? [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]] : [[0, 0]];
    for (const [dx, dz] of pts) {
      k.cyl(0.045, 0.01, dx, h - 0.005, dz, M.chrome);
      k.cyl(0.032, 0.012, dx, h - 0.008, dz, glow('#fff4e0', 2.5));
    }
    return;
  }
  if (type === 'living' || type === 'studio') {
    // люстра-кольцо
    k.cyl(0.06, 0.02, 0, h - 0.01, 0, M.brass);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      k.cyl(0.003, 0.6, Math.cos(a) * 0.2, h - 0.3, Math.sin(a) * 0.2, M.brass, 0.003, 4, Math.sin(a) * 0.3, -Math.cos(a) * 0.3);
    }
    k.torus(0.4, 0.015, 0, h - 0.6, 0, M.brass, Math.PI * 2, Math.PI / 2);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      k.sphere(0.055, Math.cos(a) * 0.4, h - 0.56, Math.sin(a) * 0.4, glow('#ffe7c2', 2.2));
    }
    return;
  }
  if (type === 'balcony') {
    k.cyl(0.12, 0.05, 0, h - 0.025, 0, glow('#fff1d6', 1.4), 0.1);
    return;
  }
  // спальня / детская / кухня / комната — абажур-купол
  k.cyl(0.05, 0.02, 0, h - 0.01, 0, M.white);
  k.cyl(0.004, 0.45, 0, h - 0.23, 0, M.black, 0.004, 5);
  k.lathe([[0.03, 0.22], [0.12, 0.2], [0.26, 0.04], [0.27, 0], [0.26, 0], [0.12, 0.19], [0.03, 0.21]], 0, h - 0.68, 0, mat(type === 'kids' ? '#e9c46a' : '#f1ede6', { roughness: 0.6, side: THREE.DoubleSide }));
  k.sphere(0.05, 0, h - 0.56, 0, glow('#ffe7c2', 2.5));
}
