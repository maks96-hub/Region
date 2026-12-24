import * as THREE from 'three';
import { LEAF } from '../../engine/textures';
import { noise2 } from '../../core/math';

export interface PrimOpts {
  /** Цвет верха, если нужен вертикальный градиент */
  top?: string;
  /** Свечение: 0..1 — только ночью, >1 — всегда, <0 — «окно» (днём стекло, ночью тёплый свет) */
  e?: number;
  sway?: number;
  smooth?: boolean;
  r?: [number, number, number];
  s?: [number, number, number];
  /** Неровность поверхности, м */
  jitter?: number;
  spin?: [number, number, number];
  /** Флаг «на этой грани есть окна» для небоскрёбов */
  win?: number;
}

const _c = new THREE.Color(), _c2 = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const _v = new THREE.Vector3(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3();

const cellUV = (cell: number, u: number, v: number): [number, number] => [((cell % 4) + u) / 4, 1 - (Math.floor(cell / 4) + 1 - v) / 2];
const SOLID_UV = cellUV(LEAF.solid, 0.5, 0.5);

/** Собирает модель из примитивов в одну геометрию: один объект — один вызов отрисовки */
export class GeoBuilder {
  pos: number[] = []; nor: number[] = []; col: number[] = []; fx: number[] = []; uv: number[] = []; spin: number[] = [];
  private hasSpin = false;
  private base = new THREE.Matrix4();

  /** Все следующие примитивы рисуются относительно этой точки */
  at(x: number, y: number, z: number, ry = 0, scale = 1, fn?: (g: this) => void) {
    const prev = this.base.clone();
    _e.set(0, ry, 0);
    this.base.multiply(_m.compose(_v.set(x, y, z), _q.setFromEuler(_e), _s.setScalar(scale)));
    if (fn) { fn(this); this.base.copy(prev); }
    return this;
  }

  geo(g: THREE.BufferGeometry, x: number, y: number, z: number, color: string, o: PrimOpts = {}) {
    let src = g.index && !o.smooth ? g.toNonIndexed() : g;
    if (o.jitter) {
      src = src.clone();
      const p = src.attributes.position;
      for (let i = 0; i < p.count; i++) {
        _v.fromBufferAttribute(p, i);
        const k = 1 + (noise2(_v.x * 1.7 + _v.y * 3.1 + 40, _v.z * 1.7 - _v.y * 2.3 + 40) - 0.5) * o.jitter;
        p.setXYZ(i, _v.x * k, _v.y * k, _v.z * k);
      }
      src.computeVertexNormals();
    } else if (!o.smooth) src.computeVertexNormals();
    const P = src.attributes.position, N = src.attributes.normal, idx = src.index;
    _e.set(...(o.r ?? [0, 0, 0]));
    _m.compose(_v.set(x, y, z), _q.setFromEuler(_e), _s.set(...(o.s ?? [1, 1, 1])));
    _m.premultiply(this.base);
    _nm.getNormalMatrix(_m);
    src.computeBoundingBox();
    const bb = src.boundingBox!, span = bb.max.y - bb.min.y || 1;
    _c.set(color); _c2.set(o.top ?? color);
    const n = idx ? idx.count : P.count;
    for (let k = 0; k < n; k++) {
      const i = idx ? idx.getX(k) : k;
      _v.fromBufferAttribute(P, i);
      const t = (_v.y - bb.min.y) / span;
      _p.copy(_v).applyMatrix4(_m); _n.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize();
      this.pos.push(_p.x, _p.y, _p.z); this.nor.push(_n.x, _n.y, _n.z);
      this.col.push(_c.r + (_c2.r - _c.r) * t, _c.g + (_c2.g - _c.g) * t, _c.b + (_c2.b - _c.b) * t);
      this.fx.push(o.e ?? 0, o.win ?? (o.sway ? o.sway * _p.y : 0));
      this.uv.push(...SOLID_UV);
      if (o.spin) { this.hasSpin = true; this.spin.push(o.spin[0], o.spin[1], 0, o.spin[2]); } else this.spin.push(0, 0, 0, 0);
    }
    return this;
  }

  /** Коробка: y — низ */
  box(w: number, h: number, d: number, x: number, y: number, z: number, c: string, o?: PrimOpts) {
    return this.geo(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, c, o);
  }
  cyl(rt: number, rb: number, h: number, seg: number, x: number, y: number, z: number, c: string, o: PrimOpts = {}) {
    return this.geo(new THREE.CylinderGeometry(rt, rb, h, seg, 1), x, y + h / 2, z, c, { smooth: seg > 7, ...o });
  }
  ball(r: number, x: number, y: number, z: number, c: string, o: PrimOpts & { d?: number } = {}) {
    return this.geo(new THREE.IcosahedronGeometry(r, o.d ?? 1), x, y, z, c, o);
  }
  sphere(r: number, x: number, y: number, z: number, c: string, o: PrimOpts & { seg?: number; half?: boolean } = {}) {
    const s = o.seg ?? 14;
    return this.geo(new THREE.SphereGeometry(r, s, Math.max(5, s >> 1), 0, Math.PI * 2, 0, o.half ? Math.PI / 2 : Math.PI), x, y, z, c, { smooth: true, ...o });
  }
  torus(R: number, r: number, x: number, y: number, z: number, c: string, o: PrimOpts & { arc?: number; seg?: number } = {}) {
    return this.geo(new THREE.TorusGeometry(R, r, 6, o.seg ?? 24, o.arc ?? Math.PI * 2), x, y, z, c, { smooth: true, ...o });
  }
  lathe(pts: Array<[number, number]>, seg: number, x: number, y: number, z: number, c: string, o: PrimOpts = {}) {
    return this.geo(new THREE.LatheGeometry(pts.map(([a, b]) => new THREE.Vector2(a, b)), seg), x, y, z, c, { smooth: true, ...o });
  }
  /** Двускатная крыша, конёк вдоль X */
  gable(w: number, h: number, d: number, x: number, y: number, z: number, c: string, o?: PrimOpts) {
    const a = w / 2, b = d / 2;
    const v = [-a, 0, b, a, 0, b, a, h, 0, -a, 0, b, a, h, 0, -a, h, 0, a, 0, -b, -a, 0, -b, -a, h, 0, a, 0, -b, -a, h, 0, a, h, 0,
      a, 0, b, a, 0, -b, a, h, 0, -a, 0, -b, -a, 0, b, -a, h, 0, -a, 0, -b, a, 0, -b, a, 0, b, -a, 0, -b, a, 0, b, -a, 0, b];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
    return this.geo(g, x, y, z, c, o);
  }
  /** Окно: тонкая тёмная панель, ночью загорается */
  window(x: number, y: number, z: number, w: number, h: number, ry = 0, lit = 1) {
    return this.box(w, h, 0.08, x, y, z, '#26333d', { e: -lit, r: [0, ry, 0] });
  }

  /** Карточка с листвой. nx,ny,nz — «мягкая» нормаль для освещения */
  card(cell: number, x: number, y: number, z: number, w: number, h: number, rot: [number, number, number], color: string, top: string, o: { normal?: THREE.Vector3; sway?: number; glow?: number; pivot?: boolean; vary?: number } = {}) {
    // сначала наклон, потом разворот вокруг ствола — иначе все ветки лягут в одну сторону
    _e.set(rot[0], rot[1], rot[2], 'YXZ'); _m.compose(_v.set(x, y, z), _q.setFromEuler(_e), _s.set(1, 1, 1)).premultiply(this.base); _e.order = 'XYZ';
    _nm.getNormalMatrix(_m);
    _c.set(color); _c2.set(top);
    const k = 1 + (o.vary ?? 0);
    const y0 = o.pivot ? 0 : -h / 2;
    const q: Array<[number, number]> = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]];
    for (const [u, v] of q) {
      _p.set((u - 0.5) * w, y0 + v * h, 0).applyMatrix4(_m);
      if (o.normal) _n.copy(o.normal); else _n.set(0, 0, 1).applyMatrix3(_nm).normalize();
      this.pos.push(_p.x, _p.y, _p.z); this.nor.push(_n.x, _n.y, _n.z);
      this.col.push((_c.r + (_c2.r - _c.r) * v) * k, (_c.g + (_c2.g - _c.g) * v) * k, (_c.b + (_c2.b - _c.b) * v) * k);
      this.fx.push(o.glow ?? 1, (o.sway ?? 0.1) * (o.pivot ? v : 1));
      this.uv.push(...cellUV(cell, 0.012 + u * 0.976, 0.012 + v * 0.976)); this.spin.push(0, 0, 0, 0);
    }
    return this;
  }

  /** Пышный шар листвы: карточки, разложенные по сфере, с объёмными нормалями */
  leafBall(cx: number, cy: number, cz: number, r: number, squash: number, n: number, size: number, dark: string, light: string, rand: () => number, sway = 0.1, cell: number = LEAF.broad) {
    const d = new THREE.Color(dark), l = new THREE.Color(light), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const y = 1 - ((i + 0.5) / n) * 2, a = i * 2.39996 + rand() * 0.6, q = Math.sqrt(1 - y * y);
      const dx = Math.cos(a) * q, dz = Math.sin(a) * q;
      const nrm = new THREE.Vector3(dx, y * 0.9 + 0.35, dz).normalize();
      const k = 0.7 + rand() * 0.16;
      const t = (y * 0.5 + 0.5) * 0.85 + rand() * 0.15;
      c.copy(d).lerp(l, t);
      const hex = '#' + c.getHexString();
      const c2 = '#' + c.lerp(l, 0.25).getHexString();
      const s = size * (0.85 + rand() * 0.4);
      this.card(cell, cx + dx * r * k, cy + y * r * squash * k, cz + dz * r * k, s, s,
        [Math.asin(-y) * 0.6 + (rand() - 0.5) * 0.9, Math.atan2(dx, dz) + (rand() - 0.5) * 0.9, rand() * 6.28], hex, c2, { normal: nrm, sway });
    }
    return this;
  }

  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aFx', new THREE.Float32BufferAttribute(this.fx, 2));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.hasSpin) g.setAttribute('aSpin', new THREE.Float32BufferAttribute(this.spin, 4));
    g.computeBoundingSphere();
    return g;
  }
}
