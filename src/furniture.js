import * as THREE from 'three';
import { mat, M } from './materials.js';

// Мебель из примитивов. Локальные координаты предмета: начало — центр «пятна» на полу,
// лицевая сторона смотрит в +Z, спинка/стена — в -Z. Всё складывается в общий батчер,
// поэтому квартира рисуется за несколько draw-call'ов.

const geoCache = new Map();
function geo(key, make) {
  if (!geoCache.has(key)) geoCache.set(key, make());
  return geoCache.get(key);
}
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _v = new THREE.Vector3();
const _s = new THREE.Vector3();

class Kit {
  constructor(batch, base, upper = null) {
    this.batch = batch;
    this.base = base;
    this.upper = upper;
  }
  put(g, material, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const m = new THREE.Matrix4().compose(
      _v.set(x, y, z),
      _q.setFromEuler(_e.set(rx, ry, rz)),
      _s.set(sx, sy, sz)
    );
    const target = this.upper && y > 1.3 ? this.upper : this.batch;
    target.add(g, material, this.base.clone().multiply(m));
  }
  // бокс по центру
  box(w, h, d, x, y, z, material, ry = 0) {
    this.put(geo('b', () => new THREE.BoxGeometry(1, 1, 1)), material, x, y, z, 0, ry, 0, w, h, d);
  }
  // бокс, стоящий на y
  boxOn(w, h, d, x, y, z, material, ry = 0) {
    this.box(w, h, d, x, y + h / 2, z, material, ry);
  }
  cyl(r, h, x, y, z, material, rTop = r, seg = 20, rx = 0, rz = 0) {
    const k = `c${rTop / r}|${seg}`;
    this.put(geo(k, () => new THREE.CylinderGeometry(rTop / r, 1, 1, seg)), material, x, y, z, rx, 0, rz, r, h, r);
  }
  sphere(r, x, y, z, material, sx = 1, sy = 1, sz = 1) {
    this.put(geo('s', () => new THREE.SphereGeometry(1, 16, 12)), material, x, y, z, 0, 0, 0, r * sx, r * sy, r * sz);
  }
  legs(w, d, h, inset, r, material, y = 0) {
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) this.cyl(r, h, sx * (w / 2 - inset), y + h / 2, sz * (d / 2 - inset), material, r, 8);
  }
}

const fabric = (c) => mat(c, { roughness: 0.95 });

const BUILDERS = {
  bed(k, { w = 1.6 } = {}) {
    const L = 2.05;
    k.boxOn(w + 0.08, 0.3, L, 0, 0.05, 0, M.woodDark);
    k.legs(w, L, 0.05, 0.1, 0.03, M.black);
    k.boxOn(w, 0.22, L - 0.06, 0, 0.35, 0.01, M.linen);
    k.boxOn(w + 0.06, 0.06, L * 0.6, 0, 0.55, L * 0.2, fabric(w > 1.2 ? '#7d8fa1' : '#e0a458'));
    k.boxOn(w + 0.04, 0.03, 0.35, 0, 0.6, -L * 0.1, fabric(w > 1.2 ? '#6c7f92' : '#d08f3f'));
    const n = w > 1.2 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const x = n === 1 ? 0 : (i - 0.5) * (w / 2);
      k.boxOn(Math.min(0.6, w / n - 0.12), 0.13, 0.36, x, 0.57, -L / 2 + 0.3, M.linen);
    }
    k.boxOn(w + 0.14, 1.05, 0.09, 0, 0.05, -L / 2 + 0.0, fabric('#8d8478'));
  },
  nightstand(k) {
    k.boxOn(0.45, 0.5, 0.4, 0, 0, 0, M.wood);
    k.box(0.4, 0.01, 0.005, 0, 0.3, 0.2, M.woodDark);
    k.cyl(0.07, 0.03, 0.05, 0.515, -0.02, M.metal);
    k.cyl(0.012, 0.25, 0.05, 0.65, -0.02, M.metal);
    k.cyl(0.12, 0.17, 0.05, 0.85, -0.02, mat('#f7ecd5', { emissive: '#ffe2a8', emissiveIntensity: 0.6 }), 0.08);
  },
  wardrobe(k, { w = 1.6 } = {}) {
    k.boxOn(w, 2.25, 0.6, 0, 0, 0, M.white);
    const doors = Math.max(2, Math.round(w / 0.5));
    for (let i = 1; i < doors; i++) k.box(0.006, 2.15, 0.01, -w / 2 + (w / doors) * i, 1.15, 0.302, mat('#c9c6c0'));
    for (let i = 0; i < doors; i++) {
      const x = -w / 2 + (w / doors) * (i + (i % 2 ? 0.12 : 0.88));
      k.box(0.015, 0.35, 0.02, x, 1.1, 0.31, M.darkFrame);
    }
    k.box(w, 0.08, 0.58, 0, 0.04, 0.0, M.black);
  },
  sofa(k, { w = 2.2, color = '#6a7f8e' } = {}) {
    const f = fabric(color);
    const f2 = fabric(new THREE.Color(color).multiplyScalar(0.85).getStyle());
    k.boxOn(w, 0.25, 0.92, 0, 0.08, 0, f2);
    k.legs(w - 0.1, 0.8, 0.08, 0.05, 0.02, M.black);
    const seats = w > 2 ? 3 : 2;
    const sw = (w - 0.36) / seats;
    for (let i = 0; i < seats; i++) k.boxOn(sw - 0.02, 0.16, 0.66, -w / 2 + 0.18 + sw * (i + 0.5), 0.33, 0.09, f);
    k.boxOn(w, 0.55, 0.24, 0, 0.33, -0.34, f2);
    for (let i = 0; i < seats; i++) k.box(sw - 0.06, 0.4, 0.14, -w / 2 + 0.18 + sw * (i + 0.5), 0.72, -0.2, f, 0);
    for (const s of [-1, 1]) k.boxOn(0.18, 0.4, 0.92, s * (w / 2 - 0.09), 0.08, 0, f2);
    k.box(0.36, 0.34, 0.12, -w / 2 + 0.45, 0.66, -0.08, fabric('#e6c9a1'));
    k.box(0.36, 0.34, 0.12, w / 2 - 0.45, 0.66, -0.08, fabric('#d98e6b'));
  },
  armchair(k, { color = '#c9a46e' } = {}) {
    const f = fabric(color);
    k.legs(0.7, 0.7, 0.18, 0.06, 0.02, M.woodDark);
    k.boxOn(0.8, 0.2, 0.8, 0, 0.18, 0, f);
    k.boxOn(0.8, 0.55, 0.16, 0, 0.38, -0.32, f);
    for (const s of [-1, 1]) k.boxOn(0.12, 0.22, 0.8, s * 0.34, 0.38, 0, f);
    k.boxOn(0.56, 0.1, 0.6, 0, 0.38, 0.06, fabric('#d8b98a'));
  },
  coffeeTable(k) {
    k.boxOn(1.0, 0.04, 0.56, 0, 0.38, 0, M.woodLight);
    k.boxOn(0.92, 0.02, 0.48, 0, 0.12, 0, M.woodLight);
    k.legs(0.96, 0.52, 0.38, 0.03, 0.018, M.black);
    k.cyl(0.07, 0.1, 0.25, 0.47, 0.05, mat('#2f5d62'));
    k.boxOn(0.25, 0.04, 0.18, -0.2, 0.42, -0.05, mat('#c2493d'));
  },
  diningTable(k, { w = 0.9, d = 0.9, chairs = 2, round = false } = {}) {
    if (round) {
      k.cyl(w / 2, 0.04, 0, 0.74, 0, M.woodLight, w / 2, 32);
      k.cyl(0.04, 0.7, 0, 0.37, 0, M.black);
      k.cyl(0.22, 0.03, 0, 0.015, 0, M.black);
    } else {
      k.boxOn(w, 0.04, d, 0, 0.72, 0, M.woodLight);
      k.legs(w, d, 0.72, 0.05, 0.025, M.black);
    }
    const spots =
      d > 1
        ? [[w / 2 + 0.3, -d / 4, -90], [w / 2 + 0.3, d / 4, -90], [-w / 2 - 0.3, -d / 4, 90], [-w / 2 - 0.3, d / 4, 90]]
        : [[0, d / 2 + 0.3, 180], [0, -d / 2 - 0.3, 0], [w / 2 + 0.3, 0, -90], [-w / 2 - 0.3, 0, 90]];
    for (let i = 0; i < chairs; i++) {
      const [x, z, r] = spots[i];
      const sub = new Kit(k.batch, k.base.clone().multiply(new THREE.Matrix4().makeRotationY((r * Math.PI) / 180).setPosition(x, 0, z)));
      BUILDERS.chair(sub);
    }
    k.cyl(0.1, 0.02, 0, 0.77, 0, M.porcelain);
    k.sphere(0.035, 0.03, 0.8, 0.02, mat('#e0a030'));
    k.sphere(0.035, -0.03, 0.8, -0.02, mat('#c0392b'));
  },
  chair(k) {
    // стул смотрит в +Z, спинка сзади (-Z)
    k.legs(0.42, 0.42, 0.44, 0.03, 0.015, M.black);
    k.boxOn(0.44, 0.05, 0.44, 0, 0.44, 0, mat('#e8e2d6', { roughness: 0.9 }));
    k.boxOn(0.42, 0.36, 0.035, 0, 0.5, -0.2, M.woodLight);
  },
  tvUnit(k, { w = 1.6 } = {}) {
    k.boxOn(w, 0.42, 0.42, 0, 0.06, 0, M.woodDark);
    k.legs(w - 0.1, 0.36, 0.06, 0.04, 0.015, M.black);
    for (let i = 1; i < 3; i++) k.box(0.005, 0.38, 0.01, -w / 2 + (w / 3) * i, 0.27, 0.212, M.black);
    const tw = Math.min(1.5, w * 0.82);
    const th = tw * 0.57;
    k.box(tw, th, 0.035, 0, 1.25, -0.17, M.screen);
    k.box(tw + 0.02, th + 0.02, 0.02, 0, 1.25, -0.19, M.black);
    k.boxOn(0.5, 0.06, 0.1, 0, 0.48, 0.05, M.black);
  },
  tvWall(k, { w = 1.1 } = {}) {
    const th = w * 0.57;
    k.box(w, th, 0.035, 0, 1.3, 0.03, M.screen);
    k.box(w + 0.02, th + 0.02, 0.02, 0, 1.3, 0.01, M.black);
  },
  desk(k, { w = 1.2 } = {}) {
    k.boxOn(w, 0.035, 0.6, 0, 0.73, 0, M.woodLight);
    for (const s of [-1, 1]) k.boxOn(0.03, 0.73, 0.56, s * (w / 2 - 0.03), 0, 0, M.white);
    k.boxOn(0.4, 0.5, 0.5, w / 2 - 0.25, 0.2, 0, M.white);
    k.box(0.34, 0.01, 0.24, -0.1, 0.775, 0.05, M.darkFrame);
    k.box(0.34, 0.22, 0.01, -0.1, 0.885, -0.07, M.screen, 0);
    k.cyl(0.06, 0.02, -w / 2 + 0.15, 0.76, -0.15, M.metal);
    k.cyl(0.01, 0.35, -w / 2 + 0.15, 0.93, -0.15, M.metal);
    k.cyl(0.08, 0.1, -w / 2 + 0.15, 1.12, -0.1, mat('#f5f0e1', { emissive: '#ffe2a8', emissiveIntensity: 0.5 }), 0.05);
    const sub = new Kit(k.batch, k.base.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 0, 0.55)));
    BUILDERS.officeChair(sub);
  },
  officeChair(k) {
    k.cyl(0.25, 0.03, 0, 0.05, 0, M.black, 0.25, 5);
    k.cyl(0.025, 0.4, 0, 0.25, 0, M.metal);
    k.boxOn(0.46, 0.08, 0.46, 0, 0.45, 0, fabric('#2f3640'));
    k.boxOn(0.44, 0.5, 0.06, 0, 0.55, -0.22, fabric('#2f3640'));
  },
  dresser(k, { w = 1.0 } = {}) {
    k.boxOn(w, 0.82, 0.45, 0, 0.08, 0, M.white);
    k.legs(w - 0.06, 0.4, 0.08, 0.04, 0.02, M.woodDark);
    for (let i = 0; i < 3; i++) {
      k.box(w - 0.04, 0.005, 0.01, 0, 0.35 + i * 0.25, 0.227, mat('#c9c6c0'));
      k.box(0.22, 0.02, 0.02, 0, 0.22 + i * 0.25, 0.235, M.woodDark);
    }
    k.cyl(0.06, 0.25, -w / 2 + 0.2, 1.025, 0, mat('#3d6b73', { roughness: 0.3 }), 0.04);
    k.box(0.5, 0.65, 0.03, 0.12, 1.25, -0.2, mat('#d3c2a5'));
    k.box(0.42, 0.57, 0.01, 0.12, 1.25, -0.18, mat('#8fb3c9'));
  },
  bookshelf(k, { w = 1.2 } = {}) {
    const h = 1.9;
    k.boxOn(w, 0.03, 0.32, 0, 0, 0, M.woodDark);
    for (const s of [-1, 1]) k.boxOn(0.03, h, 0.32, s * (w / 2 - 0.015), 0, 0, M.woodDark);
    k.boxOn(w, 0.02, 0.32, 0, 0, -0.15, M.woodDark);
    k.box(w, h, 0.02, 0, h / 2, -0.15, M.woodDark);
    const colors = ['#b03a2e', '#2e4053', '#d4ac0d', '#1e8449', '#7d3c98', '#e5e0d5', '#a04000'];
    let ci = 0;
    for (let s = 0; s < 5; s++) {
      const y = 0.03 + s * 0.38;
      k.boxOn(w - 0.06, 0.02, 0.3, 0, y + 0.36, 0, M.woodDark);
      let x = -w / 2 + 0.06;
      while (x < w / 2 - 0.15) {
        const bw = 0.03 + ((ci * 7) % 5) * 0.01;
        const bh = 0.22 + ((ci * 3) % 4) * 0.03;
        if ((s + ci) % 9 === 0) x += 0.18;
        else k.boxOn(bw, bh, 0.22, x + bw / 2, y, 0, mat(colors[ci % colors.length]));
        x += bw + 0.005;
        ci++;
      }
    }
  },
  shelves(k, { w = 1.2, kids = false } = {}) {
    const h = kids ? 1.1 : 1.9;
    const n = kids ? 3 : 5;
    for (const s of [-1, 1]) k.boxOn(0.03, h, 0.4, s * (w / 2 - 0.015), 0, 0, kids ? M.white : M.metal);
    const colors = kids ? ['#e74c3c', '#f1c40f', '#3498db', '#2ecc71'] : ['#c8b68e', '#9c8a6a', '#e1d7c3'];
    for (let i = 0; i < n; i++) {
      const y = (h / n) * i + 0.02;
      k.boxOn(w, 0.02, 0.4, 0, y, 0, kids ? M.white : M.metal);
      for (let j = 0; j < 3; j++) {
        if ((i + j) % 3 === 2) continue;
        k.boxOn(w / 3 - 0.06, (h / n) * 0.6, 0.32, -w / 3 + (w / 3) * j, y + 0.02, 0, mat(colors[(i + j) % colors.length]));
      }
    }
  },
  kitchen(k, { len = 3.0 } = {}) {
    const front = mat('#5d7a6e', { roughness: 0.5 });
    const top = mat('#e7e2d8', { roughness: 0.3 });
    k.boxOn(len, 0.1, 0.55, 0, 0, -0.02, M.black);
    k.boxOn(len, 0.76, 0.6, 0, 0.1, 0, front);
    k.boxOn(len + 0.02, 0.04, 0.63, 0, 0.86, 0.01, top);
    const n = Math.round(len / 0.6);
    for (let i = 1; i < n; i++) k.box(0.006, 0.74, 0.01, -len / 2 + (len / n) * i, 0.48, 0.302, M.black);
    for (let i = 0; i < n; i++) k.box(0.3, 0.015, 0.02, -len / 2 + (len / n) * (i + 0.5), 0.8, 0.31, M.metal);
    // фартук
    k.box(len, 0.6, 0.01, 0, 1.2, -0.295, mat('#f2efe8', { roughness: 0.2 }));
    // верхние шкафы
    k.boxOn(len, 0.72, 0.34, 0, 1.52, -0.13, M.white);
    for (let i = 1; i < n; i++) k.box(0.006, 0.7, 0.01, -len / 2 + (len / n) * i, 1.88, 0.042, mat('#c9c6c0'));
    // мойка
    const sx = -len / 2 + 0.55;
    k.box(0.5, 0.02, 0.4, sx, 0.885, 0.02, M.chrome);
    k.box(0.42, 0.01, 0.32, sx, 0.89, 0.02, mat('#6c757d', { metalness: 0.8, roughness: 0.3 }));
    k.cyl(0.015, 0.3, sx, 1.03, -0.2, M.chrome);
    k.cyl(0.012, 0.18, sx, 1.17, -0.12, M.chrome, 0.012, 8, Math.PI / 2);
    // варочная панель и духовка
    const cx = len / 2 - 0.75;
    k.box(0.58, 0.01, 0.5, cx, 0.885, 0.02, M.black);
    for (const [dx, dz] of [[-0.14, -0.1], [0.14, -0.1], [-0.14, 0.12], [0.14, 0.12]])
      k.cyl(0.08, 0.004, cx + dx, 0.892, 0.02 + dz, mat('#3a3d42'), 0.08, 24);
    k.box(0.58, 0.55, 0.01, cx, 0.5, 0.305, M.black);
    k.box(0.4, 0.02, 0.02, cx, 0.72, 0.32, M.metal);
    // вытяжка
    k.boxOn(0.6, 0.08, 0.5, cx, 1.44, -0.05, M.metal);
    // мелочи
    k.cyl(0.08, 0.22, -len / 2 + 1.25, 0.99, -0.15, M.chrome);
    k.boxOn(0.3, 0.2, 0.2, len / 2 - 0.2, 0.88, -0.12, M.white);
    k.cyl(0.06, 0.18, len / 2 - 1.5, 0.97, -0.18, mat('#b03a2e'));
  },
  fridge(k) {
    const body = mat('#d7dbdf', { metalness: 0.6, roughness: 0.3 });
    k.boxOn(0.64, 1.92, 0.64, 0, 0, 0, body);
    k.box(0.62, 0.006, 0.01, 0, 1.25, 0.322, M.darkFrame);
    k.box(0.02, 0.5, 0.03, -0.25, 1.55, 0.335, M.darkFrame);
    k.box(0.02, 0.4, 0.03, -0.25, 0.9, 0.335, M.darkFrame);
  },
  toilet(k) {
    k.boxOn(0.38, 0.38, 0.18, 0, 0.42, -0.24, M.porcelain);
    k.cyl(0.08, 0.02, 0.0, 0.81, -0.24, M.chrome);
    k.cyl(0.13, 0.38, 0, 0.19, 0.02, M.porcelain, 0.19);
    k.put(new THREE.CylinderGeometry(1, 1, 1, 24), M.porcelain, 0, 0.4, 0.04, 0, 0, 0, 0.19, 0.05, 0.25);
    k.put(new THREE.CylinderGeometry(1, 1, 1, 24), mat('#e8eef0'), 0, 0.43, 0.04, 0, 0, 0, 0.17, 0.02, 0.23);
  },
  bathtub(k, { len = 1.7 } = {}) {
    k.boxOn(len, 0.56, 0.75, 0, 0, 0, M.porcelain);
    k.box(len - 0.14, 0.02, 0.6, 0, 0.5, 0, mat('#a9d3df', { roughness: 0.05, transparent: true, opacity: 0.85 }));
    k.boxOn(len - 0.1, 0.02, 0.65, 0, 0.555, 0, M.porcelain);
    k.cyl(0.02, 0.22, -len / 2 + 0.1, 0.67, -0.3, M.chrome);
    k.cyl(0.015, 0.14, -len / 2 + 0.16, 0.75, -0.3, M.chrome, 0.015, 8, 0, Math.PI / 2);
    k.box(0.12, 0.02, 0.06, len / 2 - 0.2, 0.585, -0.28, mat('#ffffff'));
    k.box(0.6, 0.015, 0.4, len / 2 - 0.45, 0.008, 0.62, fabric('#7fb3c8'));
  },
  vanity(k, { w = 0.6 } = {}) {
    k.boxOn(w, 0.45, 0.46, 0, 0.38, 0, M.woodLight);
    k.box(w - 0.04, 0.005, 0.01, 0, 0.6, 0.231, M.woodDark);
    k.boxOn(w + 0.02, 0.06, 0.48, 0, 0.83, 0.005, M.porcelain);
    k.box(w * 0.6, 0.01, 0.3, 0, 0.885, 0.03, mat('#dde4e6'));
    k.cyl(0.015, 0.18, 0, 0.97, -0.17, M.chrome);
    k.box(w, 0.75, 0.02, 0, 1.5, -0.22, mat('#d8e2e6', { metalness: 1, roughness: 0.03 }));
    k.box(w * 0.8, 0.03, 0.08, 0, 1.92, -0.18, mat('#fff7e6', { emissive: '#fff1d6', emissiveIntensity: 0.8 }));
    k.cyl(0.03, 0.15, w / 2 - 0.08, 0.935, -0.15, mat('#4b8bbe'));
  },
  sinkSmall(k) {
    k.boxOn(0.42, 0.12, 0.3, 0, 0.72, 0, M.porcelain);
    k.cyl(0.012, 0.12, 0, 0.9, -0.1, M.chrome);
    k.box(0.4, 0.5, 0.02, 0, 1.35, -0.14, mat('#d8e2e6', { metalness: 1, roughness: 0.03 }));
  },
  shower(k) {
    k.boxOn(0.9, 0.08, 0.9, 0, 0, 0, M.porcelain);
    const g = M.railGlass;
    k.box(0.9, 1.95, 0.01, 0, 1.06, 0.445, g);
    k.box(0.01, 1.95, 0.9, 0.445, 1.06, 0, g);
    k.box(0.9, 0.03, 0.03, 0, 2.04, 0.445, M.chrome);
    k.box(0.03, 0.03, 0.9, 0.445, 2.04, 0, M.chrome);
    k.cyl(0.012, 1.1, -0.35, 1.45, -0.42, M.chrome);
    k.cyl(0.1, 0.02, -0.35, 2.0, -0.32, M.chrome);
  },
  washer(k) {
    k.boxOn(0.6, 0.85, 0.58, 0, 0, 0, M.white);
    k.cyl(0.2, 0.03, 0, 0.45, 0.29, mat('#cfd6da', { metalness: 0.7, roughness: 0.2 }), 0.2, 24, Math.PI / 2);
    k.cyl(0.15, 0.035, 0, 0.45, 0.295, mat('#2b3138', { roughness: 0.1 }), 0.15, 24, Math.PI / 2);
    k.box(0.5, 0.08, 0.01, 0, 0.78, 0.292, mat('#e2e6e9'));
  },
  mirror(k) {
    k.box(0.64, 1.04, 0.03, 0, 1.45, 0.015, M.woodDark);
    k.box(0.58, 0.98, 0.01, 0, 1.45, 0.035, mat('#e6edf0', { metalness: 0.85, roughness: 0.08 }));
  },
  bench(k, { w = 1.0 } = {}) {
    k.boxOn(w, 0.38, 0.34, 0, 0.05, 0, M.woodLight);
    k.legs(w - 0.05, 0.3, 0.05, 0.03, 0.015, M.black);
    k.boxOn(w - 0.04, 0.06, 0.32, 0, 0.43, 0, fabric('#6b7b8c'));
    k.boxOn(0.28, 0.1, 0.12, -w / 2 + 0.2, 0.08, 0.06, mat('#3b2a20'));
  },
  console(k) {
    k.boxOn(0.9, 0.03, 0.3, 0, 0.8, 0, M.woodLight);
    k.legs(0.86, 0.26, 0.8, 0.02, 0.012, M.black);
    k.cyl(0.07, 0.28, -0.25, 0.97, 0, mat('#e5d3b3', { roughness: 0.3 }), 0.04);
  },
  rug(k, { w = 2, d = 1.4, color = '#b5a48b', round = false } = {}) {
    if (round) k.cyl(w / 2, 0.012, 0, 0.006, 0, fabric(color), w / 2, 40);
    else {
      k.box(w, 0.012, d, 0, 0.006, 0, fabric(color));
      k.box(w - 0.2, 0.013, d - 0.2, 0, 0.0065, 0, fabric(new THREE.Color(color).multiplyScalar(1.12).getStyle()));
    }
  },
  plant(k, { small = false } = {}) {
    const s = small ? 0.6 : 1;
    k.cyl(0.16 * s, 0.32 * s, 0, 0.16 * s, 0, M.pot, 0.2 * s);
    k.cyl(0.03 * s, 0.5 * s, 0, 0.55 * s, 0, M.woodDark);
    k.sphere(0.28 * s, 0, 0.85 * s, 0, M.leaf, 1, 1.1, 1);
    k.sphere(0.2 * s, 0.15 * s, 1.05 * s, 0.05 * s, mat('#5f9e55'));
    k.sphere(0.18 * s, -0.12 * s, 1.0 * s, -0.08 * s, mat('#3f7a3a'));
  },
  floorLamp(k) {
    k.cyl(0.16, 0.03, 0, 0.015, 0, M.black);
    k.cyl(0.015, 1.45, 0, 0.75, 0, M.black);
    k.cyl(0.22, 0.3, 0, 1.55, 0, mat('#f5ecd8', { emissive: '#ffd99a', emissiveIntensity: 0.7, side: THREE.DoubleSide }), 0.15);
  },
  balconySet(k) {
    k.cyl(0.3, 0.03, 0, 0.7, 0, M.woodLight, 0.3, 24);
    k.cyl(0.025, 0.68, 0, 0.34, 0, M.black);
    k.cyl(0.18, 0.02, 0, 0.01, 0, M.black);
    for (const s of [-1, 1]) {
      const sub = new Kit(k.batch, k.base.clone().multiply(new THREE.Matrix4().makeRotationY((s * Math.PI) / 2).setPosition(-s * 0.62, 0, 0)));
      BUILDERS.chair(sub);
    }
    k.cyl(0.04, 0.12, 0.1, 0.77, 0, mat('#ffffff'));
    k.cyl(0.05, 0.12, -0.1, 0.77, 0.05, M.pot);
    k.sphere(0.07, -0.1, 0.87, 0.05, M.leaf);
  },
  dryer(k) {
    for (const s of [-1, 1]) {
      k.cyl(0.01, 1.0, s * 0.45, 0.5, -0.15, M.metal, 0.01, 6, 0.3);
      k.cyl(0.01, 1.0, s * 0.45, 0.5, 0.15, M.metal, 0.01, 6, -0.3);
    }
    for (let i = 0; i < 6; i++) k.cyl(0.005, 0.9, 0, 0.95, -0.2 + i * 0.08, M.metal, 0.005, 6, 0, Math.PI / 2);
    k.box(0.4, 0.4, 0.01, -0.2, 0.75, -0.04, fabric('#d6e4f0'));
    k.box(0.3, 0.3, 0.01, 0.2, 0.8, 0.12, fabric('#f2c6b4'));
  },
  toys(k) {
    k.boxOn(0.5, 0.3, 0.35, 0, 0, 0, mat('#3498db'));
    k.boxOn(0.15, 0.15, 0.15, 0.4, 0, 0.1, mat('#e74c3c'));
    k.boxOn(0.12, 0.12, 0.12, 0.42, 0.15, 0.1, mat('#f1c40f'));
    k.sphere(0.1, -0.35, 0.1, 0.25, mat('#2ecc71'));
  },
};

const WALL_HUNG = new Set(['kitchen', 'vanity', 'sinkSmall', 'mirror']);

export function addFurniture(batch, item, upper) {
  const [type, x, z, rot, params] = item;
  const builder = BUILDERS[type];
  if (!builder) {
    console.warn('Нет мебели', type);
    return;
  }
  const base = new THREE.Matrix4().makeRotationY((rot * Math.PI) / 180).setPosition(x, 0, z);
  builder(new Kit(batch, base, WALL_HUNG.has(type) ? upper : null), params || {});
}

export function ceilingLamp(batch, x, z, h) {
  const k = new Kit(batch, new THREE.Matrix4().setPosition(x, 0, z));
  k.cyl(0.04, 0.02, 0, h - 0.01, 0, M.white);
  k.cyl(0.006, 0.4, 0, h - 0.2, 0, M.black);
  k.cyl(0.18, 0.12, 0, h - 0.45, 0, mat('#fff6e5', { emissive: '#ffe9c4', emissiveIntensity: 1.2, side: THREE.DoubleSide }), 0.06, 24);
}
