import * as THREE from 'three';
import { BUILDING, SLOTS, STATUS } from './data.js';
import { Batcher, M, mat, texMat, addWall, wallFrame, boxGeo, roundBoxGeo } from './materials.js';
import { textTexture } from './outdoor.js';

let litSeed = 12345;
const litRnd = () => ((litSeed = (litSeed * 16807) % 2147483647) / 2147483647);

const near = (a, b) => Math.abs(a - b) < 1e-3;
const HW = BUILDING.width / 2;
const HD = BUILDING.depth / 2;
const C = BUILDING.corridor;
const FH = BUILDING.floorHeight;
const GH = BUILDING.groundHeight;
const TOP = GH + (BUILDING.floors - 1) * FH;

export const floorY = (f) => (f <= 1 ? 0 : GH + (f - 2) * FH);

// Перевод координат планировки в координаты дома
export function toBuilding(slot, layout, x, z) {
  if (slot.side === 'front') return [slot.x0 + x, C + z];
  return [slot.x0 + layout.W - x, -(C + z)];
}

const OPEN = {
  window: { bottom: 0.85, top: 2.35 },
  balconyDoor: { bottom: 0, top: 2.3 },
};

// Четыре фасада: линия, направление обхода (наружу смотрит локальный +Z)
const FACADES = [
  { axis: 'z', at: HD, frame: (y) => wallFrame(-HW, y, HD, 1, 0), u: (v) => v + HW },
  { axis: 'z', at: -HD, frame: (y) => wallFrame(HW, y, -HD, -1, 0), u: (v) => HW - v },
  { axis: 'x', at: -HW, frame: (y) => wallFrame(-HW, y, -HD, 0, 1), u: (v) => v + HD },
  { axis: 'x', at: HW, frame: (y) => wallFrame(HW, y, HD, 0, -1), u: (v) => HD - v },
];

function facadeOpenings(layoutsBySlot) {
  // для каждого фасада — список проёмов (в координате u фасада)
  const out = FACADES.map(() => []);
  SLOTS.forEach((slot, i) => {
    const L = layoutsBySlot[i];
    for (const o of L.openings) {
      if (!OPEN[o.type]) continue;
      const p0 = o.axis === 'z' ? toBuilding(slot, L, o.from, o.at) : toBuilding(slot, L, o.at, o.from);
      const p1 = o.axis === 'z' ? toBuilding(slot, L, o.to, o.at) : toBuilding(slot, L, o.at, o.to);
      FACADES.forEach((f, fi) => {
        const idx = f.axis === 'z' ? 1 : 0;
        if (near(p0[idx], f.at) && near(p1[idx], f.at)) {
          const along = f.axis === 'z' ? 0 : 1;
          const a = f.u(p0[along]);
          const b = f.u(p1[along]);
          out[fi].push({ ...OPEN[o.type], from: Math.min(a, b), to: Math.max(a, b), type: o.type });
        }
      });
    }
  });
  // окна общего коридора на торцах
  // торцы: добавляем ряды окон с французскими балконами, чтобы стена не была глухой
  for (const fi of [2, 3]) {
    for (const [from, to] of SIDE_COLUMNS) {
      if (out[fi].some((o) => o.from < to + 0.3 && o.to > from - 0.3)) continue;
      out[fi].push({ bottom: 0.15, top: 2.35, from, to, type: 'window', deco: true });
    }
  }
  // лестничная клетка — витраж на всю высоту (задний фасад)
  out[1].push({ bottom: 0, top: FH, from: HW - -0.2, to: HW - -2.8, type: 'stair' });
  return out;
}

// оси оконных колонн на торцах (координата u вдоль фасада)
const SIDE_COLUMNS = [[1.35, 2.75], [4.5, 5.9], [12.9, 14.3], [16.0, 17.4]];

const surroundMat = () => mat('#e2ddd4', { roughness: 0.5 });
function addFacadeWindow(b, f, o, y, floor = 5) {
  // рама + стекло в нише фасада
  const frame = f.frame(y);
  const put = (w, h, d, u, yy, z, m) => {
    b.add(boxGeo(w, h, d), m, frame.clone().multiply(new THREE.Matrix4().makeTranslation(u, yy, z)));
  };
  const w = o.to - o.from;
  const cu = (o.from + o.to) / 2;
  const h = o.top - o.bottom;
  const cy = (o.bottom + o.top) / 2;
  put(w, h, 0.02, cu, cy, 0.08, litRnd() < 0.42 ? M.litGlass : M.facadeGlass);
  // штора за стеклом (видна по краям окна)
  if (litRnd() < 0.5) put(Math.min(0.35, w * 0.3), h - 0.1, 0.01, o.from + 0.2, cy, 0.04, mat(['#e9dcc8', '#c9d3dc', '#efe6d8'][Math.floor(litRnd() * 3)], { roughness: 1 }));
  const fw = 0.06;
  put(w, fw, 0.08, cu, o.bottom + fw / 2, 0.1, M.darkFrame);
  put(w, fw, 0.08, cu, o.top - fw / 2, 0.1, M.darkFrame);
  put(fw, h, 0.08, o.from + fw / 2, cy, 0.1, M.darkFrame);
  put(fw, h, 0.08, o.to - fw / 2, cy, 0.1, M.darkFrame);
  const n = Math.max(1, Math.round(w / 0.8));
  for (let i = 1; i < n; i++) put(0.05, h, 0.06, o.from + (w / n) * i, cy, 0.1, M.darkFrame);
  if (o.type === 'balconyDoor') put(w, 0.05, 0.06, cu, 1.0, 0.1, M.darkFrame);
  if (o.type === 'window' && !o.deco) put(w + 0.1, 0.05, 0.22, cu, o.bottom - 0.025, 0.3, mat('#c9c3b8'));
  // объёмное обрамление окна (на кирпиче — светлое, на светлом фасаде — графитовое)
  if (o.type === 'window' && !o.deco) {
    const sm = floor <= 3 ? surroundMat() : mat('#3c4148', { roughness: 0.4, metalness: 0.4 });
    const t = 0.1;
    put(w + t * 2, t, 0.16, cu, o.top + t / 2, 0.36, sm);
    put(t, h + t, 0.16, o.from - t / 2, cy + t / 2, 0.36, sm);
    put(t, h + t, 0.16, o.to + t / 2, cy + t / 2, 0.36, sm);
  }
  if (o.deco) {
    // французский балкон: стеклянное ограждение с поручнем
    put(w + 0.1, 0.85, 0.02, cu, 0.6, 0.42, M.railGlass);
    put(w + 0.16, 0.05, 0.06, cu, 1.05, 0.42, M.darkFrame);
    put(w + 0.16, 0.04, 0.06, cu, 0.17, 0.42, M.darkFrame);
    put(0.04, 0.9, 0.04, o.from - 0.06, 0.6, 0.42, M.darkFrame);
    put(0.04, 0.9, 0.04, o.to + 0.06, 0.6, 0.42, M.darkFrame);
  }
}

function textSign(text) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 192;
  const g = c.getContext('2d');
  g.fillStyle = '#1d2a35';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#ffffff';
  g.font = '600 120px "Inter", "Segoe UI", Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.letterSpacing = '24px';
  g.fillText(text, c.width / 2, c.height / 2 + 6);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function buildBuilding(apartments) {
  const root = new THREE.Group();
  const b = new Batcher();
  const layoutsBySlot = SLOTS.map((s, i) => apartments.find((a) => a.slot === i).layout);
  const ops = facadeOpenings(layoutsBySlot);

  const facadeMat = texMat('facade', '#ffffff', { roughness: 0.82 });
  const accentMat = texMat('brick', '#ffffff', { roughness: 0.85 });
  const bandMat = mat('#d3ccc0', { roughness: 0.7 });
  const stoneMat = texMat('tiles', '#55595f', { roughness: 0.45 });
  const woodMat = texMat('woodSlats', '#ffffff', { roughness: 0.6 });
  const crownMat = texMat('facade', '#4b5058', { roughness: 0.5, metalness: 0.3 });
  const bronze = mat('#6b5442', { roughness: 0.35, metalness: 0.75 });
  const night = [];
  const ledMat = new THREE.MeshStandardMaterial({ color: '#fff4e2', emissive: '#ffd79a', emissiveIntensity: 0.1 });
  night.push({ material: ledMat, day: 0.1, night: 3 });

  // ---- жилые этажи ----
  for (let f = 2; f <= BUILDING.floors; f++) {
    const y = floorY(f);
    FACADES.forEach((fac, fi) => {
      const len = fac.axis === 'z' ? BUILDING.width : BUILDING.depth;
      // трёхчастная композиция: кирпичный «цоколь» (2–3 этажи), светлый ствол, графитовая «корона»
      const wm = f <= 3 ? accentMat : f === BUILDING.floors ? crownMat : facadeMat;
      addWall(b, wm, fac.frame(y), len, FH, 0, 0.3, ops[fi]);
      for (const o of ops[fi]) if (o.type !== 'stair') addFacadeWindow(b, fac, o, y, f);
    });
    // межэтажный пояс (над цоколем и под короной — бронзовый)
    b.box(BUILDING.width + 0.75, 0.32, BUILDING.depth + 0.75, 0, y - 0.05, 0, f === 4 || f === BUILDING.floors ? bronze : bandMat);
  }
  // углы
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) b.box(0.62, TOP - GH + 0.4, 0.62, sx * (HW + 0.16), GH + (TOP - GH) / 2 + 0.2, sz * (HD + 0.16), accentMat);
  // терракотовые пилоны-акценты на фасадах
  for (const x of [-HW + 0.3, SLOTS[1].x0]) b.box(0.5, TOP - GH + 1.2, 0.5, x, GH + (TOP - GH) / 2 + 0.6, HD + 0.32, accentMat);
  for (const x of [-2.8, -0.2]) b.box(0.4, TOP - GH + 1.2, 0.5, x, GH + (TOP - GH) / 2 + 0.6, -HD - 0.32, accentMat);
  // торцы: кирпичная вставка вокруг окон коридора и тёмные вертикальные ламели у оконных колонн
  const H = TOP - GH + 1.2;
  const Y = GH + H / 2;
  const finMat = mat('#2c3036', { roughness: 0.45, metalness: 0.6 });
  for (const sx of [-1, 1]) {
    const toZ = (u) => (sx < 0 ? u - HD : HD - u);
    // сплошной кирпичный пояс по центру торца (выступает, чтобы не мерцать со стеной)
    b.box(0.34, H, 3.4, sx * (HW + 0.2), Y, toZ(9.4), accentMat);
    // ламели по краям каждой оконной колонны
    for (const [u0, u1] of SIDE_COLUMNS) {
      for (const u of [u0 - 0.25, u1 + 0.25]) b.box(0.42, H - 0.6, 0.1, sx * (HW + 0.21), Y - 0.3, toZ(u), finMat);
    }
    // вертикальная вывеска-название на торце
    const signTex = textTexture(BUILDING.short, '#20262d', '#f3e9da', 1024, 160);
    const sm = new THREE.MeshStandardMaterial({ map: signTex, emissive: '#ffffff', emissiveMap: signTex, emissiveIntensity: 0.2, roughness: 0.5 });
    night.push({ material: sm, day: 0.2, night: 1.6 });
    const vs = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.6), sm);
    vs.position.set(sx * (HW + 0.44), GH + 4.2 * FH, toZ(9.4));
    const vb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 10.3, 1.9), finMat);
    vb.position.set(sx * (HW + 0.38), GH + 4.2 * FH, toZ(9.4));
    root.add(vb);
    vs.rotation.set(0, (sx * Math.PI) / 2, (sx * Math.PI) / 2);
    root.add(vs);
  }

  // витраж лестничной клетки
  const stairX0 = -2.8;
  const stairX1 = -0.2;
  b.box(stairX1 - stairX0, TOP - GH, 0.05, (stairX0 + stairX1) / 2, GH + (TOP - GH) / 2, -HD - 0.1, M.facadeGlass);
  for (let f = 2; f <= BUILDING.floors; f++) {
    b.box(stairX1 - stairX0, 0.08, 0.12, (stairX0 + stairX1) / 2, floorY(f) + 1.5, -HD - 0.14, M.darkFrame);
  }
  b.box(0.08, TOP - GH, 0.12, (stairX0 + stairX1) / 2, GH + (TOP - GH) / 2, -HD - 0.14, M.darkFrame);

  // ---- первый этаж: лобби и витрины ----
  const lobbyGlass = new THREE.MeshPhysicalMaterial({ color: '#3a4b5a', roughness: 0.04, metalness: 0.2, envMapIntensity: 2, clearcoat: 1, emissive: '#ffd8a0', emissiveIntensity: 0.05 });
  night.push({ material: lobbyGlass, day: 0.05, night: 0.9 });
  b.box(BUILDING.width - 0.6, GH, BUILDING.depth - 0.6, 0, GH / 2, 0, lobbyGlass);
  b.box(BUILDING.width + 0.2, 0.4, BUILDING.depth + 0.2, 0, 0.2, 0, stoneMat);
  for (let x = -HW; x <= HW + 0.01; x += BUILDING.width / 8) {
    b.box(0.35, GH, 0.35, x, GH / 2, HD - 0.1, stoneMat);
    b.box(0.35, GH, 0.35, x, GH / 2, -HD + 0.1, stoneMat);
  }
  for (let z = -HD; z <= HD + 0.01; z += BUILDING.depth / 8) {
    b.box(0.35, GH, 0.35, -HW + 0.1, GH / 2, z, stoneMat);
    b.box(0.35, GH, 0.35, HW - 0.1, GH / 2, z, stoneMat);
  }
  b.box(BUILDING.width + 0.3, 0.5, BUILDING.depth + 0.3, 0, GH - 0.25, 0, stoneMat);
  // входной портал: каменная рама на два этажа, деревянный козырёк с подсветкой и название
  b.box(0.7, GH, 0.9, -3.4, GH / 2, HD + 0.3, stoneMat);
  b.box(0.7, GH, 0.9, 3.4, GH / 2, HD + 0.3, stoneMat);
  b.box(7.5, 0.75, 0.9, 0, GH - 0.375, HD + 0.3, stoneMat);
  b.box(6.6, 0.24, 2.8, 0, 3.3, HD + 1.3, bronze);
  b.box(6.4, 0.02, 2.6, 0, 3.17, HD + 1.3, woodMat);
  for (let i = 0; i < 4; i++) b.box(0.25, 0.02, 0.25, -2.25 + i * 1.5, 3.155, HD + 1.6, ledMat);
  for (const sx of [-1, 1]) b.box(0.12, 3.3, 0.12, sx * 3.0, 1.65, HD + 2.6, bronze);
  {
    const tex = textTexture(BUILDING.short, 'rgba(0,0,0,0)', '#d9b88a', 1024, 200);
    const nm = new THREE.MeshStandardMaterial({ map: tex, transparent: true, emissive: '#ffcf8a', emissiveMap: tex, emissiveIntensity: 0.1, roughness: 0.3, metalness: 0.6 });
    night.push({ material: nm, day: 0.1, night: 2 });
    const name = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.7), nm);
    name.position.set(0, GH - 0.375, HD + 0.76);
    root.add(name);
  }
  // подсветка фасада снизу (вечером)
  for (let x = -HW + 1.2; x < HW; x += 2.35) {
    for (const sz of [-1, 1]) b.box(0.18, 0.06, 0.18, x, 0.43, sz * (HD + 0.25), ledMat);
  }
  // двери входа
  b.box(2.4, 2.6, 0.08, 0, 1.7, HD - 0.25, mat('#2b3a46', { metalness: 0.6, roughness: 0.2 }));
  b.box(0.06, 2.6, 0.12, 0, 1.7, HD - 0.2, M.chrome);

  // вывески и маркизы магазинов первого этажа
  const shops = [
    ['КОФЕЙНЯ', '#2f4f3e', -6.5, HD, 0],
    ['ПЕКАРНЯ', '#8a4b2a', 6.5, HD, 0],
    ['АПТЕКА', '#1e7a5a', HW, 4.5, -Math.PI / 2],
    ['ЦВЕТЫ', '#b0476a', -HW, 4.5, Math.PI / 2],
    ['ПРОДУКТЫ', '#2a5c8a', 5, -HD, Math.PI],
  ];
  for (const [text, color, x, z, ry] of shops) {
    const tex = textTexture(text, color, '#ffffff');
    const sm = new THREE.MeshStandardMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.15, roughness: 0.5 });
    night.push({ material: sm, day: 0.15, night: 1.1 });
    const out = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), sm);
    sign.position.set(x + out.x * 0.33, GH - 0.85, z + out.z * 0.33);
    sign.rotation.y = ry;
    root.add(sign);
    // маркиза
    const awn = new THREE.Mesh(roundBoxGeo(4.4, 0.08, 1.4, 0.03), mat(color, { roughness: 0.8 }));
    awn.position.set(x + out.x * 0.95, GH - 1.55, z + out.z * 0.95);
    awn.rotation.y = ry;
    awn.rotateX(0.32);
    awn.castShadow = true;
    root.add(awn);
  }
  // кадки у входа
  for (const sx of [-4.7, 4.7]) {
    b.add(roundBoxGeo(0.9, 0.7, 0.9, 0.05), texMat('tiles', '#3d4146'), new THREE.Matrix4().setPosition(sx, 0.35, HD + 2.6));
    b.add(new THREE.IcosahedronGeometry(0.6, 2), mat('#3f7a3a', { roughness: 0.8 }), new THREE.Matrix4().compose(new THREE.Vector3(sx, 1.15, HD + 2.6), new THREE.Quaternion(), new THREE.Vector3(1, 1.3, 1)));
  }

  // ---- крыша ----
  b.box(BUILDING.width + 0.6, 0.3, BUILDING.depth + 0.6, 0, TOP + 0.15, 0, bandMat);
  const P = 1.1;
  b.box(BUILDING.width + 0.6, P, 0.25, 0, TOP + P / 2, HD + 0.17, facadeMat);
  b.box(BUILDING.width + 0.6, P, 0.25, 0, TOP + P / 2, -HD - 0.17, facadeMat);
  b.box(0.25, P, BUILDING.depth + 0.6, HW + 0.17, TOP + P / 2, 0, facadeMat);
  b.box(0.25, P, BUILDING.depth + 0.6, -HW - 0.17, TOP + P / 2, 0, facadeMat);
  b.box(BUILDING.width, 0.05, BUILDING.depth, 0, TOP + 0.32, 0, mat('#7d7a74'));
  // карниз-«корона» со световой линией
  b.box(BUILDING.width + 1.2, 0.35, BUILDING.depth + 1.2, 0, TOP + P + 0.17, 0, bronze);
  b.box(BUILDING.width + 1.22, 0.05, BUILDING.depth + 1.22, 0, TOP + P - 0.03, 0, ledMat);
  // выход на крышу
  b.box(5, 3, 5, -1.5, TOP + 1.8, 0, crownMat);
  b.box(5.3, 0.2, 5.3, -1.5, TOP + 3.4, 0, bronze);
  // эксплуатируемая кровля: настил, пергола, кадки с деревьями
  b.box(12, 0.08, 14, 3, TOP + 0.36, 0, woodMat);
  for (let i = 0; i <= 4; i++) {
    const z = -5 + i * 2.5;
    b.box(7, 0.14, 0.14, 4.5, TOP + 2.9, z, woodMat);
  }
  for (const x of [1.2, 7.8]) for (const z of [-5, 5]) b.box(0.16, 2.6, 0.16, x, TOP + 1.65, z, bronze);
  for (const x of [1.2, 7.8]) b.box(0.18, 0.18, 10.4, x, TOP + 2.8, 0, bronze);
  for (const [x, z] of [[-7.5, -7.5], [-7.5, 7.5], [8, -7.6], [8, 7.6], [-7.5, 0]]) {
    b.add(roundBoxGeo(1.4, 0.7, 1.4, 0.06), crownMat, new THREE.Matrix4().setPosition(x, TOP + 0.7, z));
    b.add(new THREE.IcosahedronGeometry(0.9, 2), mat('#3d6b34', { roughness: 0.8 }), new THREE.Matrix4().compose(new THREE.Vector3(x, TOP + 1.7, z), new THREE.Quaternion(), new THREE.Vector3(1, 1.2, 1)));
  }
  // лавки и столики на крыше
  for (const z of [-2.5, 2.5]) {
    b.add(roundBoxGeo(2.2, 0.45, 0.6, 0.04), woodMat, new THREE.Matrix4().setPosition(3, TOP + 0.62, z - 1));
    b.add(roundBoxGeo(1.0, 0.05, 0.7, 0.02), woodMat, new THREE.Matrix4().setPosition(3, TOP + 1.12, z));
  }

  // ---- балконы ----
  const statusMats = Object.fromEntries(
    Object.entries(STATUS).map(([k, s]) => [k, mat(s.color, { emissive: s.color, emissiveIntensity: 0.9, roughness: 0.4 })])
  );
  const hitGroup = new THREE.Group();
  hitGroup.visible = false;
  const hitMat = new THREE.MeshBasicMaterial();
  const matchMat = new THREE.MeshBasicMaterial({ color: '#2fbf71', transparent: true, opacity: 0.32, depthWrite: false });
  const balconies = new Map();

  for (const apt of apartments) {
    const slot = SLOTS[apt.slot];
    const L = apt.layout;
    const room = L.rooms_.find((r) => r.type === 'balcony');
    const [lx0, lz0, lx1, lz1] = room.rect;
    const a = toBuilding(slot, L, lx0, lz0);
    const c = toBuilding(slot, L, lx1, lz1);
    const x0 = Math.min(a[0], c[0]);
    const x1 = Math.max(a[0], c[0]);
    const z0 = Math.min(a[1], c[1]);
    const z1 = Math.max(a[1], c[1]);
    const out = slot.side === 'front' ? 1 : -1;
    const y = floorY(apt.floor);
    const w = x1 - x0;
    const d = z1 - z0;
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;
    const outerZ = out > 0 ? z1 : z0;

    // плита
    b.box(w, 0.2, d, cx, y - 0.1, cz, bandMat);
    // стекло ограждения: фронт и бока
    b.box(w, 0.9, 0.02, cx, y + 0.55, outerZ - out * 0.04, M.railGlass);
    b.box(0.02, 0.9, d, x0 + 0.04, y + 0.55, cz, M.railGlass);
    b.box(0.02, 0.9, d, x1 - 0.04, y + 0.55, cz, M.railGlass);
    b.box(w, 0.05, 0.07, cx, y + 1.05, outerZ - out * 0.04, M.darkFrame);
    b.box(0.07, 0.05, d, x0 + 0.04, y + 1.05, cz, M.darkFrame);
    b.box(0.07, 0.05, d, x1 - 0.04, y + 1.05, cz, M.darkFrame);
    for (const px of [x0 + 0.04, x1 - 0.04]) b.box(0.05, 1.05, 0.05, px, y + 0.52, outerZ - out * 0.04, M.darkFrame);
    // перегородки между этажами балконов (боковые стенки-экраны)
    b.box(0.12, FH, d, x0 - 0.06, y + FH / 2 - 0.1, cz, woodMat);
    b.box(0.12, FH, d, x1 + 0.06, y + FH / 2 - 0.1, cz, woodMat);
    // деревянный потолок балкона (низ плиты верхнего балкона) и светильник
    b.box(w - 0.05, 0.02, d - 0.05, cx, y + FH - 0.32, cz, woodMat);
    b.box(0.2, 0.02, 0.2, cx, y + FH - 0.34, cz, ledMat);
    // бронзовый торец плиты
    b.box(w + 0.02, 0.22, 0.04, cx, y - 0.1, outerZ + out * 0.005, bronze);
    // световая полоса статуса
    b.box(w + 0.04, 0.06, 0.06, cx, y - 0.24, outerZ + out * 0.03, statusMats[apt.status]);
    // немного жизни: растения и мебель
    if (apt.number % 3 !== 0) {
      b.box(0.3, 0.35, 0.3, x1 - 0.5, y + 0.18, outerZ - out * 0.4, M.pot);
      const crown = new THREE.Matrix4().compose(new THREE.Vector3(x1 - 0.5, y + 0.6, outerZ - out * 0.4), new THREE.Quaternion(), new THREE.Vector3(0.3, 0.35, 0.3));
      b.add(new THREE.IcosahedronGeometry(1, 1), M.leaf, crown);
    }
    if (apt.number % 2 === 0) {
      b.box(0.6, 0.04, 0.6, cx + 0.3, y + 0.7, cz, M.woodLight);
      b.box(0.05, 0.7, 0.05, cx + 0.3, y + 0.35, cz, M.black);
    }

    const match = new THREE.Mesh(roundBoxGeo(w + 0.25, FH - 0.25, d + 0.35, 0.08), matchMat);
    match.position.set(cx, y + FH / 2 - 0.2, cz + out * 0.08);
    match.visible = false;
    match.renderOrder = 4;
    root.add(match);

    const hit = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, FH - 0.1, d + 0.4), hitMat);
    hit.position.set(cx, y + FH / 2 - 0.15, cz + out * 0.1);
    hit.userData.aptId = apt.id;
    hitGroup.add(hit);
    balconies.set(apt.id, {
      center: new THREE.Vector3(cx, y + 1.2, cz),
      outward: new THREE.Vector3(0, 0, out),
      size: new THREE.Vector3(w, FH, d),
      hit,
      match,
    });
  }

  root.add(b.build());
  root.add(hitGroup);

  // вывеска на крыше
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 1.7),
    new THREE.MeshStandardMaterial({ map: textSign(BUILDING.short), emissive: '#ffffff', emissiveMap: textSign(BUILDING.short), emissiveIntensity: 0.35, roughness: 0.4 })
  );
  night.push({ material: sign.material, day: 0.35, night: 2.2 });
  sign.position.set(0, TOP + 1.95, HD + 0.32);
  root.add(sign);
  const signBack = new THREE.Mesh(new THREE.BoxGeometry(9.3, 1.9, 0.2), M.darkFrame);
  signBack.position.set(0, TOP + 1.95, HD + 0.2);
  root.add(signBack);
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.2, 0.1), M.darkFrame);
    leg.position.set(sx * 4, TOP + 0.8, HD + 0.2);
    root.add(leg);
  }

  // подсветка наведения/выбора
  const hover = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: '#ff9a5c', transparent: true, opacity: 0.38, depthWrite: false })
  );
  hover.visible = false;
  hover.renderOrder = 5;
  root.add(hover);
  const hoverEdges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: '#ff7a33' }));
  hover.add(hoverEdges);

  night.push({ material: M.litGlass, day: 0, night: 1.6 });
  return { root, hits: hitGroup.children, balconies, hover, top: TOP, night };
}

