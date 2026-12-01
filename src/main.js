import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { BUILDING, STATUS, buildApartments } from './data.js';
import { buildBuilding, buildSurroundings } from './building.js';
import { buildApartment, makeSky } from './apartment.js';

// ---------------------------------------------------------------------------
// Базовая настройка
// ---------------------------------------------------------------------------
const $ = (id) => document.getElementById(id);
const coarse = matchMedia('(pointer: coarse)').matches;
const isNarrow = () => innerWidth <= 720;
const lowPower = coarse || innerWidth < 720;

const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, lowPower ? 1.75 : 2));
renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const labelRenderer = new CSS2DRenderer({ element: $('labels') });
labelRenderer.setSize(innerWidth, innerHeight);

const pmrem = new THREE.PMREMGenerator(renderer);
const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.03, 1200);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;

const fmt = new Intl.NumberFormat('ru-RU');
const fmtArea = (v) => v.toFixed(1).replace('.', ',');
const shadowSize = lowPower ? 1024 : 2048;

const apartments = buildApartments();
const byNumber = new Map(apartments.map((a) => [a.number, a]));
const byId = new Map(apartments.map((a) => [a.id, a]));

// ---------------------------------------------------------------------------
// Сцена дома
// ---------------------------------------------------------------------------
const buildingScene = new THREE.Scene();
buildingScene.environment = envTex;
buildingScene.environmentIntensity = 0.55;
buildingScene.fog = new THREE.Fog('#dcebf5', 160, 420);
buildingScene.add(makeSky(500));
buildingScene.add(buildSurroundings());
const building = buildBuilding(apartments);
buildingScene.add(building.root);

{
  const hemi = new THREE.HemisphereLight('#eaf4ff', '#8a7f6a', 1.1);
  buildingScene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff3df', 2.6);
  sun.position.set(38, 62, 46);
  sun.target.position.set(0, 10, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  const s = sun.shadow.camera;
  s.left = -42;
  s.right = 42;
  s.top = 42;
  s.bottom = -42;
  s.near = 10;
  s.far = 180;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  buildingScene.add(sun, sun.target);
}

// ---------------------------------------------------------------------------
// Сцена квартиры (пересобирается при входе)
// ---------------------------------------------------------------------------
const aptScene = new THREE.Scene();
aptScene.environment = envTex;
aptScene.environmentIntensity = 0.45;
aptScene.fog = new THREE.Fog('#dcebf5', 120, 380);
aptScene.add(makeSky(450));
const aptHemi = new THREE.HemisphereLight('#ffffff', '#b9a68a', 1.35);
aptScene.add(aptHemi);
const aptSun = new THREE.DirectionalLight('#fff1dc', 2.2);
aptSun.castShadow = true;
aptSun.shadow.mapSize.set(shadowSize, shadowSize);
aptSun.shadow.bias = -0.0004;
aptSun.shadow.normalBias = 0.03;
Object.assign(aptSun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60 });
aptScene.add(aptSun, aptSun.target);
const roomLight = new THREE.PointLight('#ffe7c2', 0, 9, 1.4);
aptScene.add(roomLight);

const PLAN_WALLS = 0.55; // высота стен в режиме плана (доля от полной)

// ---------------------------------------------------------------------------
// Состояние
// ---------------------------------------------------------------------------
const state = {
  mode: 'building', // building | apartment | room
  apt: null,
  view: null, // результат buildApartment
  room: null,
  busy: false,
  pending: null,
  scene: buildingScene,
  buildingPose: null,
  planLabels: [],
  doorLabels: [],
};

// ---------------------------------------------------------------------------
// Анимация камеры
// ---------------------------------------------------------------------------
const tweens = [];
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function tween(duration, fn) {
  return new Promise((resolve) => tweens.push({ t0: performance.now(), duration, fn, resolve }));
}
function flyTo(pos, target, duration = 900, fov, onK) {
  const p0 = camera.position.clone();
  const t0 = controls.target.clone();
  const f0 = camera.fov;
  return tween(duration, (k) => {
    onK?.(k);
    camera.position.lerpVectors(p0, pos, k);
    controls.target.lerpVectors(t0, target, k);
    if (fov) {
      camera.fov = f0 + (fov - f0) * k;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(controls.target);
  });
}
function setPose(pos, target) {
  camera.position.copy(pos);
  controls.target.copy(target);
  camera.lookAt(target);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function fade(on) {
  $('fade').classList.toggle('on', on);
  await wait(360);
}

// ---------------------------------------------------------------------------
// Ракурсы
// ---------------------------------------------------------------------------
function fitDistance(height, width) {
  const v = THREE.MathUtils.degToRad(camera.fov);
  const hd = height / (2 * Math.tan(v / 2));
  const wd = width / (2 * Math.tan(v / 2) * camera.aspect);
  return Math.max(hd, wd);
}
function buildingOverview() {
  camera.fov = isNarrow() ? 50 : 40;
  camera.updateProjectionMatrix();
  const target = new THREE.Vector3(0, building.top * 0.47, 0);
  const dist = fitDistance(building.top + 10, 34) * 1.02;
  const dir = new THREE.Vector3(0.62, 0.32, 1).normalize();
  return { pos: target.clone().addScaledVector(dir, dist), target };
}
function planPose(view) {
  const fov = isNarrow() ? 55 : 45;
  camera.fov = fov;
  camera.updateProjectionMatrix();
  const target = view.center.clone();
  // смещаем цель вниз по экрану, чтобы квартира не пряталась под карточкой
  target.z += view.size * (isNarrow() ? 0.2 : 0.16);
  const dist = fitDistance(view.size * 1.35, view.size * 1.1) * 1.05;
  const dir = new THREE.Vector3(0, 1.35, 0.85).normalize();
  return { pos: target.clone().addScaledVector(dir, dist), target, fov };
}

function configBuildingControls() {
  Object.assign(controls, {
    enabled: true,
    enableZoom: true,
    enablePan: false,
    enableRotate: true,
    rotateSpeed: 0.7,
    zoomSpeed: 0.9,
    minDistance: 16,
    maxDistance: 150,
    minPolarAngle: 0.15,
    maxPolarAngle: 1.5,
  });
}
function configPlanControls() {
  Object.assign(controls, {
    enabled: true,
    enableZoom: true,
    enablePan: true,
    enableRotate: true,
    rotateSpeed: 0.7,
    zoomSpeed: 1,
    minDistance: 3.5,
    maxDistance: 32,
    minPolarAngle: 0,
    maxPolarAngle: 1.25,
  });
  controls.screenSpacePanning = false;
}
function configRoomControls() {
  Object.assign(controls, {
    enabled: true,
    enableZoom: false,
    enablePan: false,
    enableRotate: true,
    rotateSpeed: -0.32,
    minDistance: 0.05,
    maxDistance: 0.05,
    minPolarAngle: 0.35,
    maxPolarAngle: 2.6,
  });
}

// ---------------------------------------------------------------------------
// Интерфейс
// ---------------------------------------------------------------------------
const icons = {
  enter: '<svg viewBox="0 0 24 24"><path d="M10 17l5-5-5-5M15 12H3M14 3h5a2 2 0 012 2v14a2 2 0 01-2 2h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrow: '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  hand: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M8 13V5.5a1.5 1.5 0 013 0V12m0-1.5v-2a1.5 1.5 0 013 0V12m0-1a1.5 1.5 0 013 0V12m0 0a1.5 1.5 0 013 0v3a6 6 0 01-6 6h-1.6a6 6 0 01-4.6-2.1L4.3 15.6a1.6 1.6 0 012.3-2.2L8 15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

function renderLegend() {
  $('legend').innerHTML = Object.values(STATUS)
    .map((s) => `<span><i style="background:${s.color}"></i>${s.label}</span>`)
    .join('');
}

let hintTimer;
function hint(text, autoHide = 0) {
  const el = $('hint');
  clearTimeout(hintTimer);
  if (!text) {
    el.classList.add('hide');
    return;
  }
  el.innerHTML = `${icons.hand}<span>${text}</span>`;
  el.classList.remove('hide');
  if (autoHide) hintTimer = setTimeout(() => el.classList.add('hide'), autoHide);
}

function toast(text) {
  const el = $('toast');
  el.textContent = text;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2600);
}

function setHeader() {
  document.body.dataset.mode = state.mode;
  const back = $('backBtn');
  const crumb = $('crumb');
  const title = $('title');
  if (state.mode === 'building') {
    back.hidden = true;
    title.textContent = BUILDING.name;
    crumb.textContent = 'Нажмите на балкон, чтобы открыть квартиру';
    $('legend').hidden = false;
  } else {
    back.hidden = false;
    $('legend').hidden = true;
    title.textContent = `Квартира № ${state.apt.number}`;
    crumb.textContent =
      state.mode === 'room'
        ? `${state.room.name} · ${fmtArea(state.room.area)} м²`
        : `${state.apt.floor} этаж · ${state.apt.layout.title} · ${fmtArea(state.apt.area)} м²`;
  }
}

function renderSheet(apt) {
  const s = STATUS[apt.status];
  const el = $('sheet');
  el.innerHTML = `
    <button class="sheet-grip" aria-label="Развернуть"></button>
    <div class="sheet-head">
      <div>
        <div class="kicker">Квартира № ${apt.number} · ${apt.floor} этаж из ${BUILDING.floors}</div>
        <h2>${apt.layout.title} · ${fmtArea(apt.area)} м²</h2>
      </div>
      <span class="badge ${apt.status}">${s.label}</span>
    </div>
    <div class="price-row">
      <div class="main"><small>Стоимость</small><b>${fmt.format(apt.price)} ₽</b></div>
      <div><small>Цена за м²</small><b>${fmt.format(apt.pricePerM)} ₽</b></div>
      <div class="area-box"><small>Площадь</small><b>${fmtArea(apt.area)} м²</b></div>
    </div>
    <dl class="specs">
      <div><dt>Общая площадь</dt><dd>${fmtArea(apt.area)} м²</dd></div>
      <div><dt>Жилая площадь</dt><dd>${fmtArea(apt.living)} м²</dd></div>
      <div><dt>Кухня</dt><dd>${apt.kitchen ? fmtArea(apt.kitchen) + ' м²' : 'Кухня-гостиная'}</dd></div>
      <div><dt>Балкон</dt><dd>${fmtArea(apt.balcony)} м²</dd></div>
      <div><dt>Комнат</dt><dd>${apt.layout.rooms || 'Студия'}</dd></div>
      <div><dt>Потолки</dt><dd>${fmtArea(BUILDING.ceiling)} м</dd></div>
      <div><dt>Вид из окон</dt><dd>${apt.view}</dd></div>
      <div><dt>Сдача</dt><dd>${BUILDING.delivery}</dd></div>
    </dl>
    <div class="actions">
      <button class="btn primary" data-act="request">${apt.status === 'sold' ? 'Похожие квартиры' : 'Оставить заявку'}</button>
      <button class="btn ghost" data-act="toggle"><span class="more">Подробнее</span><span class="less">Свернуть</span></button>
    </div>`;
  el.classList.add('open', 'collapsed');
}
$('sheet').addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  const sheet = $('sheet');
  if (e.target.closest('.sheet-grip') || (isNarrow() && e.target.closest('.sheet-head'))) {
    sheet.classList.toggle('collapsed');
    return;
  }
  if (act === 'toggle') sheet.classList.toggle('collapsed');
  if (act === 'request') {
    toast(state.apt?.status === 'sold' ? 'Подберём похожую квартиру — менеджер свяжется с вами' : `Заявка на квартиру № ${state.apt.number} отправлена!`);
  }
});
function hideSheet() {
  $('sheet').classList.remove('open');
}

function renderRoombar() {
  const bar = $('roombar');
  if (state.mode === 'building' || !state.view) {
    bar.hidden = true;
    return;
  }
  bar.hidden = false;
  bar.innerHTML = state.view.rooms
    .map(
      (r) =>
        `<button class="chip ${state.room?.id === r.id ? 'active' : ''}" data-room="${r.id}">${r.name}<small>${fmtArea(r.area)} м²</small></button>`
    )
    .join('');
  bar.querySelector('.chip.active')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
}
$('roombar').addEventListener('click', (e) => {
  const id = e.target.closest('[data-room]')?.dataset.room;
  if (id) go(`#kv-${state.apt.number}/${id}`);
});

$('backBtn').addEventListener('click', back);
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') back();
});

// ---------------------------------------------------------------------------
// Метки комнат и кнопки переходов
// ---------------------------------------------------------------------------
function clearLabels(list) {
  for (const l of list) l.removeFromParent();
  list.length = 0;
}
function makePlanLabels() {
  clearLabels(state.planLabels);
  for (const room of state.view.rooms) {
    if (room.area < 3) continue; // кладовка — только в списке комнат
    const el = document.createElement('div');
    el.className = 'room-label';
    el.innerHTML = `<span class="name">${room.name}<small>${fmtArea(room.area)} м²</small></span><button class="enter-btn">${icons.enter}Войти</button>`;
    el.querySelector('button').addEventListener('click', (e) => {
      e.stopPropagation();
      go(`#kv-${state.apt.number}/${room.id}`);
    });
    const obj = new CSS2DObject(el);
    obj.position.set(room.center.x, 1.0, room.center.z);
    state.view.root.add(obj);
    state.planLabels.push(obj);
  }
}
function setPlanLabelsVisible(v) {
  for (const l of state.planLabels) l.visible = v;
}
function makeDoorLabels(room) {
  clearLabels(state.doorLabels);
  const seen = new Set();
  for (const link of room.links) {
    if (seen.has(link.to)) continue;
    seen.add(link.to);
    const target = state.view.rooms.find((r) => r.id === link.to);
    const el = document.createElement('button');
    el.className = 'door-hotspot';
    el.innerHTML = `${icons.arrow}${target.name}`;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      go(`#kv-${state.apt.number}/${target.id}`);
    });
    const obj = new CSS2DObject(el);
    obj.position.copy(link.pos);
    state.view.root.add(obj);
    state.doorLabels.push(obj);
  }
}

// ---------------------------------------------------------------------------
// Переходы между режимами
// ---------------------------------------------------------------------------
function disposeApartment() {
  if (!state.view) return;
  clearLabels(state.planLabels);
  clearLabels(state.doorLabels);
  state.view.root.traverse((o) => {
    if (o.isMesh) {
      o.geometry.dispose();
      if (o.userData.own) {
        o.material.map?.dispose();
        o.material.dispose();
      }
    }
  });
  aptScene.remove(state.view.root);
  state.view = null;
}

async function enterApartment(apt, roomId) {
  const fromBuilding = state.mode === 'building';
  hint(null);
  $('tooltip').hidden = true;
  if (fromBuilding) {
    state.buildingPose = { pos: camera.position.clone(), target: controls.target.clone() };
    const bal = building.balconies.get(apt.id);
    highlight(apt.id);
    controls.autoRotate = false;
    controls.enabled = false;
    const side = new THREE.Vector3(1, 0, 0).multiplyScalar(bal.center.x > 0 ? 2.5 : -2.5);
    const pos = bal.center.clone().addScaledVector(bal.outward, 8).add(new THREE.Vector3(0, 1.4, 0)).add(side);
    await flyTo(pos, bal.center, 950);
    state.closePose = { pos, target: bal.center.clone() };
  }
  await fade(true);
  highlight(null);
  disposeApartment();
  state.apt = apt;
  state.view = buildApartment(apt);
  aptScene.add(state.view.root);
  state.view.walls.scale.y = PLAN_WALLS;
  const L = apt.layout;
  aptSun.position.set(L.W / 2 + 7, 16, L.D + 12);
  aptSun.target.position.set(L.W / 2, 0, L.D / 2);
  makePlanLabels();
  state.scene = aptScene;
  state.mode = 'apartment';
  state.room = null;
  renderSheet(apt);
  setHeader();
  renderRoombar();
  configPlanControls();

  const p = planPose(state.view);
  if (roomId) {
    setPose(p.pos, p.target);
    await enterRoom(roomId, { instant: true });
    await fade(false);
    return;
  }
  // небольшой «наезд» после затемнения
  setPose(p.pos.clone().add(new THREE.Vector3(0, 6, 4)), p.target);
  controls.enabled = false;
  $('fade').classList.remove('on');
  await flyTo(p.pos, p.target, 900);
  controls.enabled = true;
  hint('Вращайте квартиру · нажмите «Войти» в любой комнате', 5000);
}

// Камера «входит» через дверь: встаём чуть за порогом и смотрим вглубь комнаты
function roomCamera(room, fromId) {
  const link =
    (fromId && room.links.find((l) => l.to === fromId)) ||
    room.entry ||
    room.links.find((l) => l.to === 'hall') ||
    room.links[0];
  if (!link) {
    const eye = room.center.clone().setY(1.55);
    return { eye, look: new THREE.Vector3(0, -0.25, 1).normalize() };
  }
  const [x0, z0, x1, z1] = room.rect;
  const d = link.pos;
  const n = link.axis === 'z' ? new THREE.Vector3(0, 0, Math.sign(room.center.z - d.z) || 1) : new THREE.Vector3(Math.sign(room.center.x - d.x) || 1, 0, 0);
  const depth = link.axis === 'z' ? z1 - z0 : x1 - x0;
  const eye = d.clone().addScaledVector(n, Math.min(0.5, depth * 0.3)).setY(1.55);
  // немного в сторону центра комнаты вдоль стены
  const lateral = link.axis === 'z' ? new THREE.Vector3(room.center.x - eye.x, 0, 0) : new THREE.Vector3(0, 0, room.center.z - eye.z);
  const look = n.clone().add(lateral.multiplyScalar(0.45 / Math.max(1, depth * 0.5)));
  look.y = -0.3;
  return { eye, look: look.normalize() };
}

async function enterRoom(roomId, { instant = false } = {}) {
  const room = state.view.rooms.find((r) => r.id === roomId);
  if (!room) return;
  const prevMode = state.mode;
  const prevRoom = state.room;
  state.room = room;
  const { eye, look } = roomCamera(room, prevRoom?.id);
  const camPos = eye.clone().addScaledVector(look, -0.05);
  const fov = isNarrow() && camera.aspect < 1 ? 80 : 72;
  setPlanLabelsVisible(false);
  clearLabels(state.doorLabels);
  controls.enabled = false;
  hint(null);
  hideSheet();
  const walls = state.view.walls;
  state.view.upper.visible = true;
  if (instant) {
    setPose(camPos, eye);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    walls.scale.y = 1;
  } else if (prevMode === 'room') {
    await fade(true);
    setPose(camPos, eye);
    $('fade').classList.remove('on');
  } else {
    const s0 = walls.scale.y;
    await flyTo(camPos, eye, 1200, fov, (k) => {
      walls.scale.y = s0 + (1 - s0) * Math.min(1, k * 1.4);
    });
  }
  state.view.ceilings.visible = true;
  roomLight.position.set(room.center.x, 2.35, room.center.z);
  roomLight.intensity = 4;
  state.mode = 'room';
  configRoomControls();
  controls.update();
  makeDoorLabels(room);
  setHeader();
  renderRoombar();
  hint(coarse ? 'Проведите пальцем, чтобы осмотреться' : 'Перетащите мышью, чтобы осмотреться · колесо — приближение', 4500);
}

async function leaveRoom() {
  clearLabels(state.doorLabels);
  state.view.ceilings.visible = false;
  roomLight.intensity = 0;
  state.mode = 'apartment';
  state.room = null;
  controls.enabled = false;
  const p = planPose(state.view);
  const walls = state.view.walls;
  await flyTo(p.pos, p.target, 1100, p.fov, (k) => {
    walls.scale.y = 1 + (PLAN_WALLS - 1) * Math.max(0, (k - 0.25) / 0.75);
  });
  state.view.upper.visible = false;
  configPlanControls();
  controls.update();
  setPlanLabelsVisible(true);
  setHeader();
  renderRoombar();
  renderSheet(state.apt);
  hint('Нажмите «Войти» в любой комнате', 3500);
}

async function leaveApartment() {
  hint(null);
  await fade(true);
  disposeApartment();
  roomLight.intensity = 0;
  state.mode = 'building';
  state.apt = null;
  state.room = null;
  state.scene = buildingScene;
  hideSheet();
  setHeader();
  renderRoombar();
  configBuildingControls();
  const over = state.buildingPose || buildingOverview();
  const start = state.closePose || over;
  camera.fov = isNarrow() ? 50 : 40;
  camera.updateProjectionMatrix();
  setPose(start.pos, start.target);
  controls.enabled = false;
  $('fade').classList.remove('on');
  await flyTo(over.pos, over.target, 1000);
  controls.enabled = true;
  state.closePose = null;
  hint('Вращайте дом и нажмите на любой балкон', 5000);
}

// ---------------------------------------------------------------------------
// Роутинг (кнопка «назад» браузера и телефона тоже работает)
// ---------------------------------------------------------------------------
function parseHash(h) {
  const m = /^#kv-(\d+)(?:\/([\w-]+))?$/.exec(h || '');
  if (!m) return { apt: null, room: null };
  return { apt: byNumber.get(+m[1]) || null, room: m[2] || null };
}
function currentHash() {
  if (state.mode === 'building' || !state.apt) return '';
  return `#kv-${state.apt.number}${state.room ? '/' + state.room.id : ''}`;
}
function go(hash) {
  if (hash === currentHash()) return;
  history.pushState({ depth: (history.state?.depth || 0) + 1 }, '', hash || location.pathname + location.search);
  route(hash);
}
function back() {
  if (state.busy) return;
  let parent = '';
  if (state.mode === 'room') parent = `#kv-${state.apt.number}`;
  else if (state.mode === 'building') return;
  if ((history.state?.depth || 0) > 0) history.back();
  else {
    history.replaceState({ depth: 0 }, '', parent || location.pathname + location.search);
    route(parent);
  }
}
addEventListener('popstate', () => route(location.hash));

async function route(hash) {
  if (state.busy) {
    state.pending = hash;
    return;
  }
  state.busy = true;
  try {
    const t = parseHash(hash);
    if (!t.apt) {
      if (state.mode !== 'building') await leaveApartment();
    } else if (!state.apt || state.apt.id !== t.apt.id) {
      await enterApartment(t.apt, t.room);
    } else if (t.room && t.room !== state.room?.id) {
      await enterRoom(t.room);
    } else if (!t.room && state.mode === 'room') {
      await leaveRoom();
    }
  } catch (err) {
    console.error(err);
  } finally {
    state.busy = false;
    controls.enabled = true;
    if (state.pending !== null) {
      const p = state.pending;
      state.pending = null;
      if (p !== currentHash()) route(p);
    }
  }
}

// ---------------------------------------------------------------------------
// Клики и наведение по балконам
// ---------------------------------------------------------------------------
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function pickBalcony(clientX, clientY) {
  ndc.set((clientX / innerWidth) * 2 - 1, -(clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const hit = raycaster.intersectObjects(building.hits, false)[0];
  return hit ? byId.get(hit.object.userData.aptId) : null;
}
function highlight(aptId) {
  const h = building.hover;
  if (!aptId) {
    h.visible = false;
    return;
  }
  const b = building.balconies.get(aptId);
  const p = b.hit.geometry.parameters;
  h.position.copy(b.hit.position);
  h.scale.set(p.width + 0.05, p.height, p.depth + 0.05);
  h.visible = true;
}

let down = null;
canvas.addEventListener('pointerdown', (e) => {
  down = { x: e.clientX, y: e.clientY, t: performance.now() };
  controls.autoRotate = false;
});
canvas.addEventListener('pointerup', (e) => {
  if (!down) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
  const dt = performance.now() - down.t;
  down = null;
  if (moved > 8 || dt > 600 || state.busy) return;
  if (state.mode === 'building') {
    const apt = pickBalcony(e.clientX, e.clientY);
    if (apt) go(`#kv-${apt.number}`);
  }
});

let hoverQueued = null;
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || state.mode !== 'building' || state.busy) return;
  hoverQueued = { x: e.clientX, y: e.clientY, buttons: e.buttons };
});
canvas.addEventListener('pointerleave', () => {
  if (state.mode === 'building' && !state.busy) {
    highlight(null);
    $('tooltip').hidden = true;
  }
});
function processHover() {
  if (state.mode !== 'building' || state.busy) {
    hoverQueued = null;
    $('tooltip').hidden = true;
    return;
  }
  if (!hoverQueued) return;
  const { x, y, buttons } = hoverQueued;
  hoverQueued = null;
  const tip = $('tooltip');
  if (buttons) {
    tip.hidden = true;
    return;
  }
  const apt = pickBalcony(x, y);
  highlight(apt?.id);
  canvas.style.cursor = apt ? 'pointer' : 'grab';
  if (!apt) {
    tip.hidden = true;
    return;
  }
  const s = STATUS[apt.status];
  tip.innerHTML = `<b>Квартира № ${apt.number}</b>
    <div class="row"><span>${apt.layout.title}</span><strong>${fmtArea(apt.area)} м²</strong></div>
    <div class="row"><span>Этаж</span><strong>${apt.floor}</strong></div>
    <div class="row"><span>Цена</span><strong>${fmt.format(apt.price)} ₽</strong></div>
    <div class="row"><span>Статус</span><strong style="color:${s.color}">${s.label}</strong></div>`;
  tip.style.left = `${Math.min(x, innerWidth - 230)}px`;
  tip.style.top = `${Math.min(y, innerHeight - 150)}px`;
  tip.hidden = false;
}

// зум в режиме комнаты — меняем угол обзора
canvas.addEventListener(
  'wheel',
  (e) => {
    if (state.mode !== 'room') return;
    e.preventDefault();
    camera.fov = THREE.MathUtils.clamp(camera.fov + e.deltaY * 0.03, 35, 90);
    camera.updateProjectionMatrix();
  },
  { passive: false }
);
// щипок двумя пальцами в комнате
const touches = new Map();
let pinch0 = null;
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') touches.set(e.pointerId, e);
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'touch' || !touches.has(e.pointerId)) return;
  touches.set(e.pointerId, e);
  if (state.mode !== 'room' || touches.size !== 2) {
    pinch0 = null;
    return;
  }
  const [a, b] = [...touches.values()];
  const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  if (!pinch0) pinch0 = { d, fov: camera.fov };
  camera.fov = THREE.MathUtils.clamp(pinch0.fov * (pinch0.d / d), 35, 90);
  camera.updateProjectionMatrix();
});
const endTouch = (e) => {
  touches.delete(e.pointerId);
  pinch0 = null;
};
canvas.addEventListener('pointerup', endTouch);
canvas.addEventListener('pointercancel', endTouch);

// ---------------------------------------------------------------------------
// Ресайз и цикл рендера
// ---------------------------------------------------------------------------
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight, false);
  labelRenderer.setSize(innerWidth, innerHeight);
}
addEventListener('resize', resize);

function loop(now) {
  requestAnimationFrame(loop);
  if (tweens.length) {
    for (let i = tweens.length - 1; i >= 0; i--) {
      const t = tweens[i];
      const k = Math.min(1, (now - t.t0) / t.duration);
      t.fn(ease(k));
      if (k >= 1) {
        tweens.splice(i, 1);
        t.resolve();
      }
    }
  } else {
    controls.update();
  }
  processHover();
  renderer.render(state.scene, camera);
  labelRenderer.render(state.scene, camera);
}

// ---------------------------------------------------------------------------
// Старт
// ---------------------------------------------------------------------------
renderLegend();
setHeader();
configBuildingControls();
const over = buildingOverview();
history.replaceState({ depth: 0 }, '', location.href);
const startHash = location.hash;
if (parseHash(startHash).apt) {
  setPose(over.pos, over.target);
  route(startHash);
} else {
  // облёт при загрузке
  const start = over.pos.clone().sub(over.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.9).multiplyScalar(1.45).add(over.target);
  setPose(start, over.target);
  controls.enabled = false;
  flyTo(over.pos, over.target, 2200).then(() => {
    controls.enabled = true;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.6;
    hint('Вращайте дом и нажмите на любой балкон', 6000);
  });
}
requestAnimationFrame((t) => {
  loop(t);
  setTimeout(() => $('loader').classList.add('done'), 150);
});

// для отладки и скриншотов
window.__app = { state, camera, controls, go, apartments };
