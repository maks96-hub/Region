import * as THREE from 'three';
import { BUILDING, SLOTS, STATUS } from './data.js';
import { Batcher, M, mat, addWall, wallFrame, textures } from './materials.js';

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
  out[2].push({ bottom: 0.85, top: 2.35, from: HD - 0.7, to: HD + 0.7, type: 'window' });
  out[3].push({ bottom: 0.85, top: 2.35, from: HD - 0.7, to: HD + 0.7, type: 'window' });
  // лестничная клетка — витраж на всю высоту (задний фасад)
  out[1].push({ bottom: 0, top: FH, from: HW - -0.2, to: HW - -2.8, type: 'stair' });
  return out;
}

function addFacadeWindow(b, f, o, y) {
  // рама + стекло в нише фасада
  const frame = f.frame(y);
  const put = (w, h, d, u, yy, z, m) => {
    b.add(new THREE.BoxGeometry(w, h, d), m, frame.clone().multiply(new THREE.Matrix4().makeTranslation(u, yy, z)));
  };
  const w = o.to - o.from;
  const cu = (o.from + o.to) / 2;
  const h = o.top - o.bottom;
  const cy = (o.bottom + o.top) / 2;
  put(w, h, 0.02, cu, cy, 0.08, M.facadeGlass);
  const fw = 0.06;
  put(w, fw, 0.08, cu, o.bottom + fw / 2, 0.1, M.darkFrame);
  put(w, fw, 0.08, cu, o.top - fw / 2, 0.1, M.darkFrame);
  put(fw, h, 0.08, o.from + fw / 2, cy, 0.1, M.darkFrame);
  put(fw, h, 0.08, o.to - fw / 2, cy, 0.1, M.darkFrame);
  const n = Math.max(1, Math.round(w / 0.8));
  for (let i = 1; i < n; i++) put(0.05, h, 0.06, o.from + (w / n) * i, cy, 0.1, M.darkFrame);
  if (o.type === 'balconyDoor') put(w, 0.05, 0.06, cu, 1.0, 0.1, M.darkFrame);
  if (o.type === 'window') put(w + 0.1, 0.05, 0.22, cu, o.bottom - 0.025, 0.3, mat('#c9c3b8'));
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

  const facadeMat = mat('#ece7df', { map: textures.facade(), roughness: 0.85 });
  const accentMat = mat('#b5653f', { roughness: 0.7 });
  const bandMat = mat('#cfc8bc', { roughness: 0.8 });
  const stoneMat = mat('#4b4f55', { roughness: 0.6 });

  // ---- жилые этажи ----
  for (let f = 2; f <= BUILDING.floors; f++) {
    const y = floorY(f);
    FACADES.forEach((fac, fi) => {
      const len = fac.axis === 'z' ? BUILDING.width : BUILDING.depth;
      addWall(b, facadeMat, fac.frame(y), len, FH, 0, 0.3, ops[fi]);
      for (const o of ops[fi]) if (o.type !== 'stair') addFacadeWindow(b, fac, o, y);
    });
    // межэтажный пояс
    b.box(BUILDING.width + 0.75, 0.32, BUILDING.depth + 0.75, 0, y - 0.05, 0, bandMat);
  }
  // углы
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) b.box(0.6, TOP - GH + 0.4, 0.6, sx * (HW + 0.15), GH + (TOP - GH) / 2 + 0.2, sz * (HD + 0.15), facadeMat);
  // терракотовые пилоны-акценты на фасадах
  for (const x of [-HW + 0.3, SLOTS[1].x0]) b.box(0.5, TOP - GH + 1.2, 0.5, x, GH + (TOP - GH) / 2 + 0.6, HD + 0.32, accentMat);
  for (const x of [-2.8, -0.2]) b.box(0.4, TOP - GH + 1.2, 0.5, x, GH + (TOP - GH) / 2 + 0.6, -HD - 0.32, accentMat);
  b.box(0.5, TOP - GH + 1.2, 0.5, -HW - 0.32, GH + (TOP - GH) / 2 + 0.6, 0, accentMat);
  b.box(0.5, TOP - GH + 1.2, 0.5, HW + 0.32, GH + (TOP - GH) / 2 + 0.6, 0, accentMat);

  // витраж лестничной клетки
  const stairX0 = -2.8;
  const stairX1 = -0.2;
  b.box(stairX1 - stairX0, TOP - GH, 0.05, (stairX0 + stairX1) / 2, GH + (TOP - GH) / 2, -HD - 0.1, M.facadeGlass);
  for (let f = 2; f <= BUILDING.floors; f++) {
    b.box(stairX1 - stairX0, 0.08, 0.12, (stairX0 + stairX1) / 2, floorY(f) + 1.5, -HD - 0.14, M.darkFrame);
  }
  b.box(0.08, TOP - GH, 0.12, (stairX0 + stairX1) / 2, GH + (TOP - GH) / 2, -HD - 0.14, M.darkFrame);

  // ---- первый этаж: лобби и витрины ----
  b.box(BUILDING.width - 0.6, GH, BUILDING.depth - 0.6, 0, GH / 2, 0, M.facadeGlass);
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
  // козырёк входа
  b.box(6, 0.22, 2.6, 0, 3.3, HD + 1.2, M.darkFrame);
  for (const sx of [-1, 1]) b.box(0.12, 3.3, 0.12, sx * 2.8, 1.65, HD + 2.4, M.darkFrame);
  // двери входа
  b.box(2.4, 2.6, 0.08, 0, 1.7, HD - 0.25, mat('#2b3a46', { metalness: 0.6, roughness: 0.2 }));
  b.box(0.06, 2.6, 0.12, 0, 1.7, HD - 0.2, M.chrome);

  // ---- крыша ----
  b.box(BUILDING.width + 0.6, 0.3, BUILDING.depth + 0.6, 0, TOP + 0.15, 0, bandMat);
  const P = 1.1;
  b.box(BUILDING.width + 0.6, P, 0.25, 0, TOP + P / 2, HD + 0.17, facadeMat);
  b.box(BUILDING.width + 0.6, P, 0.25, 0, TOP + P / 2, -HD - 0.17, facadeMat);
  b.box(0.25, P, BUILDING.depth + 0.6, HW + 0.17, TOP + P / 2, 0, facadeMat);
  b.box(0.25, P, BUILDING.depth + 0.6, -HW - 0.17, TOP + P / 2, 0, facadeMat);
  b.box(BUILDING.width, 0.05, BUILDING.depth, 0, TOP + 0.32, 0, mat('#7d7a74'));
  b.box(5, 3, 5, -1.5, TOP + 1.8, 0, facadeMat);
  b.box(2.6, 1.4, 1.8, 5, TOP + 1.0, -4, M.metal);
  b.box(2.6, 1.4, 1.8, 5, TOP + 1.0, 3, M.metal);

  // ---- балконы ----
  const statusMats = Object.fromEntries(
    Object.entries(STATUS).map(([k, s]) => [k, mat(s.color, { emissive: s.color, emissiveIntensity: 0.9, roughness: 0.4 })])
  );
  const hitGroup = new THREE.Group();
  hitGroup.visible = false;
  const hitMat = new THREE.MeshBasicMaterial();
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
    b.box(0.12, FH, d, x0 - 0.06, y + FH / 2 - 0.1, cz, facadeMat);
    b.box(0.12, FH, d, x1 + 0.06, y + FH / 2 - 0.1, cz, facadeMat);
    // световая полоса статуса
    b.box(w + 0.04, 0.12, 0.06, cx, y - 0.14, outerZ + out * 0.02, statusMats[apt.status]);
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

    const hit = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, FH - 0.1, d + 0.4), hitMat);
    hit.position.set(cx, y + FH / 2 - 0.15, cz + out * 0.1);
    hit.userData.aptId = apt.id;
    hitGroup.add(hit);
    balconies.set(apt.id, {
      center: new THREE.Vector3(cx, y + 1.2, cz),
      outward: new THREE.Vector3(0, 0, out),
      size: new THREE.Vector3(w, FH, d),
      hit,
    });
  }

  root.add(b.build());
  root.add(hitGroup);

  // вывеска на крыше
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 1.7),
    new THREE.MeshStandardMaterial({ map: textSign('РЕГИОН'), emissive: '#ffffff', emissiveMap: textSign('РЕГИОН'), emissiveIntensity: 0.35, roughness: 0.4 })
  );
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

  return { root, hits: hitGroup.children, balconies, hover, top: TOP };
}

// ---- Окружение: двор, парк, дорога, деревья, город вдали ----
export function buildSurroundings() {
  const group = new THREE.Group();
  const grassTex = textures.grass().clone();
  grassTex.needsUpdate = true;
  grassTex.repeat.set(80, 80);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(320, 64), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  const pav = textures.paving().clone();
  pav.needsUpdate = true;
  pav.repeat.set(20, 18);
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(40, 36), new THREE.MeshStandardMaterial({ map: pav, roughness: 0.9 }));
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(0, 0.01, 0);
  plaza.receiveShadow = true;
  group.add(plaza);

  const b = new Batcher();
  const asphalt = mat('#3d4146', { roughness: 0.95 });
  const white = mat('#e8e8e8');
  // дорога позади дома
  b.box(400, 0.02, 10, 0, 0.012, -28, asphalt);
  for (let x = -190; x < 190; x += 6) b.box(3, 0.022, 0.18, x, 0.014, -28, white);
  b.box(400, 0.15, 3, 0, 0.075, -21.5, mat('#b9b4ab'));
  b.box(400, 0.15, 3, 0, 0.075, -34.5, mat('#b9b4ab'));
  // дорожки в парке
  b.box(3, 0.02, 60, 0, 0.012, 48, mat('#cdbfa4'));
  b.box(70, 0.02, 3, 0, 0.012, 46, mat('#cdbfa4'));
  // площадка детская
  b.box(10, 0.03, 8, -14, 0.015, 30, mat('#d9824b'));
  b.box(3, 2.4, 0.1, -15, 1.2, 30, mat('#3e8ed0'));
  b.box(0.1, 2.4, 2.4, -16.5, 1.2, 30, mat('#3e8ed0'));
  b.box(2.6, 0.08, 0.6, -13.2, 1.1, 30, mat('#f1c40f'), 0.5);
  // скамейки и фонари
  const benchMat = M.woodLight;
  for (let i = 0; i < 6; i++) {
    const x = -15 + i * 6;
    b.box(1.8, 0.08, 0.5, x, 0.45, 43.8, benchMat);
    b.box(1.8, 0.4, 0.06, x, 0.75, 43.55, benchMat);
    b.box(0.08, 4.5, 0.08, x + 3, 2.25, 44, M.darkFrame);
    b.box(0.5, 0.12, 0.3, x + 3, 4.5, 44, mat('#fff3d6', { emissive: '#ffe7b0', emissiveIntensity: 0.6 }));
  }
  for (let i = 0; i < 8; i++) {
    const x = -24 + i * 7;
    b.box(0.08, 5, 0.08, x, 2.5, -22.5, M.darkFrame);
    b.box(0.9, 0.1, 0.25, x, 5, -22.8, M.darkFrame);
  }
  // машины на парковке у дороги
  const carColors = ['#c0392b', '#ecf0f1', '#2c3e50', '#7f8c8d', '#2980b9', '#16a085'];
  for (let i = 0; i < 9; i++) {
    const x = -26 + i * 6.2 + (i % 3) * 0.4;
    if (i === 4) continue;
    const cm = mat(carColors[i % carColors.length], { roughness: 0.25, metalness: 0.6 });
    b.box(4.2, 0.7, 1.8, x, 0.55, -24.8, cm);
    b.box(2.4, 0.6, 1.6, x - 0.2, 1.15, -24.8, mat('#22303c', { roughness: 0.1, metalness: 0.7 }));
    for (const dx of [-1.4, 1.3]) for (const dz of [-0.85, 0.85]) b.box(0.65, 0.65, 0.25, x + dx, 0.33, -24.8 + dz, M.black);
  }
  // деревья
  const rnd = (() => {
    let s = 42;
    return () => ((s = (s * 16807) % 2147483647) / 2147483647);
  })();
  const ico = new THREE.IcosahedronGeometry(1, 1);
  const leafMats = [mat('#4f7f3f', { flatShading: true }), mat('#5e9149', { flatShading: true }), mat('#3f6e36', { flatShading: true })];
  const placeTree = (x, z, s) => {
    b.box(0.35 * s, 3 * s, 0.35 * s, x, 1.5 * s, z, M.woodDark);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, 4 * s, z), new THREE.Quaternion(), new THREE.Vector3(2.2 * s, 2.6 * s, 2.2 * s));
    b.add(ico, leafMats[Math.floor(rnd() * 3)], m);
  };
  for (let i = 0; i < 90; i++) {
    const x = (rnd() - 0.5) * 140;
    const z = (rnd() - 0.5) * 140;
    if (Math.abs(x) < 24 && Math.abs(z) < 22) continue;
    if (z < -19 && z > -38) continue;
    if (Math.abs(x) < 3 && z > 18) continue;
    placeTree(x, z, 0.8 + rnd() * 0.7);
  }
  for (let x = -22; x <= 22; x += 5.5) placeTree(x, -19.2, 0.75);
  // кусты по периметру плазы
  for (let x = -19; x <= 19; x += 2.5) {
    if (Math.abs(x) < 4) continue;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, 0.4, 17.5), new THREE.Quaternion(), new THREE.Vector3(1, 0.6, 0.8));
    b.add(ico, leafMats[1], m);
  }
  // город вдали
  const colors = ['#d9d2c5', '#c9cfd4', '#e3d9c8', '#bfc6cc', '#d6c7b5', '#c7b8a6'];
  for (let i = 0; i < 40; i++) {
    const ang = (i / 40) * Math.PI * 2 + rnd() * 0.08;
    const r = 120 + rnd() * 110;
    const w = 14 + rnd() * 22;
    const h = 10 + rnd() * 50;
    b.box(w, h, w * 0.7, Math.cos(ang) * r, h / 2, Math.sin(ang) * r, mat(colors[i % colors.length], { roughness: 0.9 }), -ang);
  }
  const built = b.build();
  built.children.forEach((m) => {
    m.receiveShadow = true;
  });
  group.add(built);
  return group;
}
