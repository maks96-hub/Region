import * as THREE from 'three';
import { BUILDING, ROOM_TYPES, roomArea, roomName } from './data.js';
import { Batcher, M, mat, texMat, addWall, wallFrame, wallSegments, planeTextures, boxGeo, fabricMat } from './materials.js';
import { addFurniture, ceilingLamp } from './furniture.js';

const T = 0.06; // половина толщины межкомнатной стены
const SHELL = 0.25; // толщина наружной стены
const OPEN = {
  door: { bottom: 0, top: 2.1 },
  entrance: { bottom: 0, top: 2.1 },
  arch: { bottom: 0, top: 2.3 },
  balconyDoor: { bottom: 0, top: 2.3 },
  window: { bottom: 0.85, top: 2.35 },
};

const near = (a, b) => Math.abs(a - b) < 1e-3;

function roomEdges(r) {
  const [x0, z0, x1, z1] = r.rect;
  return [
    { axis: 'z', at: z0, a: x0, b: x1, frame: wallFrame(x0, 0, z0, 1, 0), u: (v) => v - x0 },
    { axis: 'z', at: z1, a: x0, b: x1, frame: wallFrame(x1, 0, z1, -1, 0), u: (v) => x1 - v },
    { axis: 'x', at: x0, a: z0, b: z1, frame: wallFrame(x0, 0, z1, 0, -1), u: (v) => z1 - v },
    { axis: 'x', at: x1, a: z0, b: z1, frame: wallFrame(x1, 0, z0, 0, 1), u: (v) => v - z0 },
  ];
}

function openingsOn(edge, openings) {
  return openings
    .filter((o) => o.axis === edge.axis && near(o.at, edge.at) && o.to > edge.a + 1e-3 && o.from < edge.b - 1e-3)
    .map((o) => {
      const u0 = edge.u(o.from);
      const u1 = edge.u(o.to);
      return { ...OPEN[o.type], from: Math.min(u0, u1), to: Math.max(u0, u1), src: o };
    });
}

function isExterior(edge, L) {
  return (edge.axis === 'z' && (near(edge.at, 0) || near(edge.at, L.D))) || (edge.axis === 'x' && (near(edge.at, 0) || near(edge.at, L.W)));
}

// Толщина стены по нормали: [s0, s1] относительно линии
function wallSpan(o, L) {
  const max = o.axis === 'z' ? L.D : L.W;
  if (near(o.at, 0)) return [-SHELL, T];
  if (near(o.at, max)) return [-T, SHELL];
  return [-T, T];
}

// Поставить бокс, заданный вдоль линии проёма: u — вдоль стены, n — по нормали
function placeAlong(batch, material, o, u0, u1, y0, y1, n0, n1) {
  const w = u1 - u0;
  const h = y1 - y0;
  const d = n1 - n0;
  const cu = (u0 + u1) / 2;
  const cn = o.at + (n0 + n1) / 2;
  if (o.axis === 'z') batch.box(w, h, d, cu, y0 + h / 2, cn, material);
  else batch.box(d, h, w, cn, y0 + h / 2, cu, material);
}

function buildOpening(batch, o, L) {
  const spec = OPEN[o.type];
  const [s0, s1] = wallSpan(o, L);
  const casing = o.type === 'window' || o.type === 'balconyDoor' ? M.frame : M.white;
  const fw = 0.05;
  const depth0 = s0 - 0.01;
  const depth1 = s1 + 0.01;

  if (o.type !== 'arch') {
    // наличники / рама
    placeAlong(batch, casing, o, o.from, o.from + fw, spec.bottom, spec.top, depth0, depth1);
    placeAlong(batch, casing, o, o.to - fw, o.to, spec.bottom, spec.top, depth0, depth1);
    placeAlong(batch, casing, o, o.from, o.to, spec.top - fw, spec.top, depth0, depth1);
  }

  if (o.type === 'window' || o.type === 'balconyDoor') {
    // наружная/внутренняя ориентация: стекло ближе к наружной стороне
    const mid = (s0 + s1) / 2;
    const bottom = spec.bottom;
    placeAlong(batch, M.frame, o, o.from, o.to, bottom, bottom + fw, depth0, depth1);
    const n = Math.max(1, Math.round((o.to - o.from) / 0.8));
    for (let i = 1; i < n; i++) {
      const u = o.from + ((o.to - o.from) / n) * i;
      placeAlong(batch, M.frame, o, u - 0.03, u + 0.03, bottom, spec.top, mid - 0.04, mid + 0.04);
    }
    placeAlong(batch, M.glass, o, o.from + fw, o.to - fw, bottom + fw, spec.top - fw, mid - 0.005, mid + 0.005);
    if (o.type === 'window') {
      // подоконник со стороны комнаты
      const inward = near(o.at, 0) ? 1 : -1;
      const a = inward > 0 ? s1 : s0;
      placeAlong(batch, M.white, o, o.from - 0.05, o.to + 0.05, bottom - 0.03, bottom, inward > 0 ? mid : a - 0.18, inward > 0 ? a + 0.18 : mid);
      // радиатор
      placeAlong(batch, mat('#f4f4f2', { roughness: 0.4 }), o, o.from + 0.1, o.to - 0.1, 0.18, 0.68, inward > 0 ? a + 0.04 : a - 0.12, inward > 0 ? a + 0.12 : a - 0.04);
    } else {
      placeAlong(batch, M.frame, o, o.from, o.to, 1.0, 1.05, mid - 0.03, mid + 0.03);
    }
    return;
  }

  if (o.type === 'entrance') {
    const mid = (s0 + s1) / 2;
    placeAlong(batch, mat('#4a3b31', { roughness: 0.5 }), o, o.from + fw, o.to - fw, 0, spec.top - fw, mid - 0.03, mid + 0.03);
    placeAlong(batch, M.chrome, o, o.to - 0.2, o.to - 0.1, 1.0, 1.03, s0 - 0.04, s1 + 0.04);
    placeAlong(batch, M.chrome, o, o.from + 0.4, o.from + 0.45, 1.45, 1.48, s1, s1 + 0.02);
    return;
  }

  if (o.type === 'door') {
    const w = o.to - o.from - fw * 2;
    const h = spec.top - fw - 0.01;
    const sgn = o.swing === '-' ? -1 : 1;
    const a = (78 * Math.PI) / 180;
    const c = o.axis === 'z' ? [1, 0] : [0, 1];
    const nrm = o.axis === 'z' ? [0, 1] : [1, 0];
    const dir = [c[0] * Math.cos(a) + nrm[0] * sgn * Math.sin(a), c[1] * Math.cos(a) + nrm[1] * sgn * Math.sin(a)];
    const hinge = o.axis === 'z' ? [o.from + fw, o.at + sgn * T] : [o.at + sgn * T, o.from + fw];
    const rotY = Math.atan2(-dir[1], dir[0]);
    const cx = hinge[0] + (dir[0] * w) / 2;
    const cz = hinge[1] + (dir[1] * w) / 2;
    batch.box(w, h, 0.04, cx, h / 2 + 0.01, cz, mat('#f2efe9', { roughness: 0.5 }), rotY);
    const hx = hinge[0] + dir[0] * (w - 0.08);
    const hz = hinge[1] + dir[1] * (w - 0.08);
    batch.box(0.12, 0.02, 0.1, hx, 1.0, hz, M.chrome, rotY);
  }
}

function addBaseboards(batch, edge, len, ops) {
  for (const p of wallSegments(len, BUILDING.ceiling, ops)) {
    if (p.y0 > 0.001) continue;
    const w = p.x1 - p.x0;
    const local = new THREE.Matrix4().makeTranslation(p.x0 + w / 2, 0.04, T + 0.008);
    batch.add(boxGeo(w, 0.08, 0.016), M.white, edge.frame.clone().multiply(local));
  }
}

function addRailing(batch, edge, len) {
  const H = 1.05;
  const glass = M.railGlass;
  const make = (w, h, d, x, y, z, m) => {
    const local = new THREE.Matrix4().makeTranslation(x, y, z);
    batch.add(boxGeo(w, h, d), m, edge.frame.clone().multiply(local));
  };
  make(len, 0.12, 0.14, len / 2, 0.06, 0.07, mat('#d8d3ca'));
  make(len, 0.84, 0.012, len / 2, 0.12 + 0.42, 0.06, glass);
  make(len, 0.05, 0.07, len / 2, H, 0.06, M.darkFrame);
  const posts = Math.max(2, Math.round(len / 1.2) + 1);
  for (let i = 0; i < posts; i++) {
    const x = Math.min(len - 0.025, Math.max(0.025, (len / (posts - 1)) * i));
    make(0.04, H - 0.12, 0.04, x, 0.12 + (H - 0.12) / 2, 0.06, M.darkFrame);
  }
}

// Шторы: волнистая ткань по бокам окна + лёгкий тюль
const curtainGeoCache = new Map();
function curtainGeo(w, h, folds, depth = 0.035) {
  const key = `${w.toFixed(2)}|${h}|${folds}`;
  if (!curtainGeoCache.has(key)) {
    const g = new THREE.PlaneGeometry(w, h, Math.max(8, folds * 8), 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / w + 0.5) * folds * Math.PI * 2) * depth);
    g.computeVertexNormals();
    curtainGeoCache.set(key, g);
  }
  return curtainGeoCache.get(key);
}
const CURTAIN = { living: '#d9cbb5', bedroom: '#6f8296', kids: '#e3b35f', studio: '#cdbfa8', room: '#b9a48a', kitchen: null };

function addCurtains(batch, o, roomType) {
  if (!(roomType in CURTAIN)) return;
  const s = near(o.at, 0) ? 1 : -1;
  const n = o.at + s * (T + 0.11);
  const place = (g, material, u, y, nn) => {
    const m = new THREE.Matrix4();
    if (o.axis === 'z') m.makeRotationY(0).setPosition(u, y, nn);
    else m.makeRotationY(Math.PI / 2).setPosition(nn, y, u);
    batch.add(g, material, m);
  };
  const color = CURTAIN[roomType];
  const top = 2.55;
  if (color) {
    const cm = mat(color, { map: fabricMat(color).map, normalMap: fabricMat(color).normalMap, roughness: 1, side: THREE.DoubleSide });
    const pw = 0.5;
    place(curtainGeo(pw, top - 0.03, 4), cm, o.from - 0.08, (top - 0.03) / 2 + 0.02, n);
    place(curtainGeo(pw, top - 0.03, 4), cm, o.to + 0.08, (top - 0.03) / 2 + 0.02, n);
  }
  const tulle = mat('#ffffff', { roughness: 1, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false });
  const tw = o.to - o.from + 0.2;
  place(curtainGeo(tw, top - 0.06, Math.round(tw * 5), 0.02), tulle, (o.from + o.to) / 2, (top - 0.06) / 2 + 0.03, n - s * 0.05);
  // карниз
  const rod = new THREE.Matrix4();
  const len = o.to - o.from + 0.9;
  const cu = (o.from + o.to) / 2;
  if (o.axis === 'z') rod.makeRotationZ(Math.PI / 2).setPosition(cu, top + 0.02, n);
  else rod.makeRotationX(Math.PI / 2).setPosition(n, top + 0.02, cu);
  batch.add(new THREE.CylinderGeometry(0.012, 0.012, len, 10), M.brass, rod);
}

// Массив дома под квартирой и над ней (видно с балкона и из окон)
function addMassing(group, apt, L, ceilBatch) {
  const floorY = BUILDING.groundHeight + (apt.floor - 2) * BUILDING.floorHeight;
  const facadeMat = texMat('facade', '#ffffff', { roughness: 0.85 });
  const above = (BUILDING.floors - apt.floor) * BUILDING.floorHeight + 0.4;
  if (above > 0.5) ceilBatch.box(L.W + 0.5, above, 0.3, L.W / 2, BUILDING.floorHeight - 0.2 + above / 2, L.D + 0.1, facadeMat);
  const b = new Batcher();
  const below = floorY - 0.25;
  b.box(L.W + 0.5, below, L.D + 0.5, L.W / 2, -0.25 - below / 2, L.D / 2, facadeMat);
  for (let y = -0.25 - BUILDING.floorHeight; y > -floorY + 1; y -= BUILDING.floorHeight) {
    b.box(L.W + 0.7, 0.3, L.D + 0.7, L.W / 2, y, L.D / 2, mat('#cfc8bc'));
  }
  group.add(b.build({ castShadow: false, receiveShadow: true }));
}

export function buildApartment(apt) {
  const L = apt.layout;
  const H = BUILDING.ceiling;
  const root = new THREE.Group();
  const batch = new Batcher(); // пол, мебель, ограждения
  const walls = new Batcher(); // стены, окна, двери — «опускаются» в режиме плана
  const upper = new Batcher(); // навесные шкафы, зеркала — скрыты в режиме плана
  const ceilBatch = new Batcher();
  const ceilings = new THREE.Group();
  const facadeMat = texMat('facade', '#ffffff', { roughness: 0.85 });
  const windows = [];

  const rooms = L.rooms_.map((r) => {
    const [x0, z0, x1, z1] = r.rect;
    return {
      ...r,
      get name() {
        return roomName(r);
      },
      area: roomArea(r),
      center: new THREE.Vector3((x0 + x1) / 2, 0, (z0 + z1) / 2),
      links: [],
    };
  });

  // плита перекрытия под квартирой
  batch.box(L.W + SHELL * 2, 0.25, L.D + SHELL * 2, L.W / 2, -0.125, L.D / 2, mat('#9c9890'));

  for (const room of rooms) {
    const [x0, z0, x1, z1] = room.rect;
    const w = x1 - x0;
    const d = z1 - z0;
    const t = ROOM_TYPES[room.type];

    // пол
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshStandardMaterial({ ...planeTextures(t.floor, w, d), roughness: t.floor.includes('arquet') ? 0.38 : t.floor === 'deck' ? 0.7 : 0.22 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(room.center.x, 0.002, room.center.z);
    floor.receiveShadow = true;
    floor.userData.own = true;
    root.add(floor);

    // потолок (виден только внутри комнаты)
    if (room.type === 'balcony') {
      ceilBatch.box(w + 0.1, 0.2, d + 0.1, room.center.x, H + 0.3, room.center.z, mat('#d9d4cb'));
      batch.box(w, 0.2, d, room.center.x, -0.1, room.center.z, mat('#c8c2b8'));
    } else {
      ceilBatch.box(w, 0.02, d, room.center.x, H + 0.01, room.center.z, mat('#fbfaf7', { roughness: 0.9 }));
    }
    ceilingLamp(ceilBatch, room.center.x, room.center.z, room.type === 'balcony' ? H + 0.2 : H, room.type);

    const tiled = ['bath', 'toilet', 'wc'].includes(room.type);
    const wallMat = tiled ? texMat('wallTiles', t.wall, { roughness: 0.18 }) : texMat('plaster', t.wall, { roughness: 0.9 });
    for (const edge of roomEdges(room)) {
      const len = edge.b - edge.a;
      const ops = openingsOn(edge, L.openings);
      if (room.type === 'balcony') {
        if (!(edge.axis === 'z' && near(edge.at, L.D))) addRailing(batch, edge, len);
        continue;
      }
      addWall(walls, wallMat, edge.frame, len, H, 0, T, ops);
      addBaseboards(walls, edge, len, ops);
      // потолочный плинтус
      const cm = new THREE.Matrix4().makeTranslation(len / 2, H - 0.035, T + 0.025);
      ceilBatch.add(boxGeo(len, 0.07, 0.05), M.white, edge.frame.clone().multiply(cm));
      if (isExterior(edge, L)) addWall(walls, facadeMat, edge.frame, len, H + 0.25, -SHELL, SHELL, ops);
    }
  }

  // углы наружной оболочки
  for (const [x, z] of [[0, 0], [L.W, 0], [0, L.D], [L.W, L.D]]) {
    walls.box(SHELL, H + 0.25, SHELL, x + (x ? SHELL / 2 : -SHELL / 2), (H + 0.25) / 2, z + (z ? SHELL / 2 : -SHELL / 2), facadeMat);
  }

  // проёмы, двери, окна
  for (const o of L.openings) {
    buildOpening(walls, o, L);
    if (o.type !== 'window' && o.type !== 'balconyDoor') continue;
    const room = rooms.find((r) => r.type !== 'balcony' && roomEdges(r).some((e) => openingsOn(e, [o]).length));
    if (!room) continue;
    if (o.type === 'window') addCurtains(upper, o, room.type);
    const spec = OPEN[o.type];
    const sgn = near(o.at, 0) ? 1 : -1;
    const mid = (o.from + o.to) / 2;
    const nn = o.at + sgn * (T + 0.02);
    windows.push({
      room: room.id,
      pos: o.axis === 'z' ? new THREE.Vector3(mid, (spec.bottom + spec.top) / 2, nn) : new THREE.Vector3(nn, (spec.bottom + spec.top) / 2, mid),
      inward: o.axis === 'z' ? new THREE.Vector3(0, 0, sgn) : new THREE.Vector3(sgn, 0, 0),
      width: o.to - o.from,
      height: spec.top - spec.bottom,
    });
  }

  // связи между комнатами (для кнопок перехода)
  for (const o of L.openings) {
    if (!['door', 'arch', 'balconyDoor'].includes(o.type)) continue;
    const touching = rooms.filter((r) => roomEdges(r).some((e) => openingsOn(e, [o]).length));
    if (touching.length !== 2) continue;
    const mid = (o.from + o.to) / 2;
    const pos = o.axis === 'z' ? new THREE.Vector3(mid, 1.25, o.at) : new THREE.Vector3(o.at, 1.25, mid);
    const [a, b] = touching;
    a.links.push({ to: b.id, pos, axis: o.axis });
    b.links.push({ to: a.id, pos, axis: o.axis });
  }
  // входная дверь — точка входа в прихожую
  const ent = L.openings.find((o) => o.type === 'entrance');
  if (ent) {
    const mid = (ent.from + ent.to) / 2;
    const pos = ent.axis === 'z' ? new THREE.Vector3(mid, 1.25, ent.at) : new THREE.Vector3(ent.at, 1.25, mid);
    const hall = rooms.find((r) => roomEdges(r).some((e) => openingsOn(e, [ent]).length));
    if (hall) hall.entry = { pos, axis: ent.axis };
  }

  // мебель
  for (const item of L.furniture) addFurniture(batch, item, upper);

  root.add(batch.build());
  const wallsGroup = walls.build();
  root.add(wallsGroup);
  const upperGroup = upper.build();
  upperGroup.visible = false;
  root.add(upperGroup);
  const env = new THREE.Group();
  addMassing(env, apt, L, ceilBatch);
  root.add(env);
  const ceil = ceilBatch.build({ castShadow: false, receiveShadow: true });
  ceilings.add(ceil);
  root.add(ceilings);
  ceilings.visible = false;

  return {
    root,
    rooms,
    ceilings,
    walls: wallsGroup,
    upper: upperGroup,
    windows,
    center: new THREE.Vector3(L.W / 2, 0, L.D / 2 + 0.4),
    size: Math.max(L.W, L.D + 1.4),
  };
}
