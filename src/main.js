import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { BUILDING, STATUS, SLOTS, LAYOUTS, buildApartments } from './data.js';
import { quality, textures } from './materials.js';
import { buildBuilding, floorY } from './building.js';
import { buildOutdoor } from './outdoor.js';
import { buildApartment } from './apartment.js';
import { glowMats } from './furniture.js';
import { createPipeline, createSkySystem, TIMES } from './render.js';
import { t, tn, money, moneyShort, num, area, applyStatic } from './i18n.js';

// ---------------------------------------------------------------------------
// Базовая настройка
// ---------------------------------------------------------------------------
const $ = (id) => document.getElementById(id);
const coarse = matchMedia('(pointer: coarse)').matches;
const isNarrow = () => innerWidth <= 720;
const lowPower = coarse || Math.min(innerWidth, innerHeight) < 600;
quality.high = !lowPower;
quality.anisotropy = lowPower ? 4 : 8;

const canvas = $('scene');
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.03, 3000);
const pipe = createPipeline(canvas, !lowPower, camera);
const renderer = pipe.renderer;

const labelRenderer = new CSS2DRenderer({ element: $('labels') });
labelRenderer.setSize(innerWidth, innerHeight);

const pmrem = new THREE.PMREMGenerator(renderer);
const roomEnv = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
const skySys = createSkySystem(renderer);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;

const fmt = new Intl.NumberFormat('ru-RU');
const fmtArea = (v) => num(v, 1);
const fmtMln = (v) => moneyShort(v);
const shadowSize = lowPower ? 1024 : 4096;

const apartments = buildApartments();
const byNumber = new Map(apartments.map((a) => [a.number, a]));
const byId = new Map(apartments.map((a) => [a.id, a]));

// ---------------------------------------------------------------------------
// Сцена дома
// ---------------------------------------------------------------------------
const buildingScene = new THREE.Scene();
buildingScene.fog = new THREE.Fog('#d6e4ee', 180, 520);
buildingScene.add(skySys.sky);
const outdoor = buildOutdoor();
buildingScene.add(outdoor.group);
const building = buildBuilding(apartments);

// ---------------------------------------------------------------------------
// Номера этажей сбоку от дома: шкала всегда у левого видимого ребра
// ---------------------------------------------------------------------------
const floorScale = new THREE.Group();
const floorEls = [];
for (let f = 1; f <= BUILDING.floors; f++) {
  const el = document.createElement('div');
  el.className = 'floor-tag';
  el.textContent = f;
  const o = new CSS2DObject(el);
  o.position.y = f === 1 ? BUILDING.groundHeight / 2 : floorY(f) + BUILDING.floorHeight / 2;
  floorScale.add(o);
  floorEls[f] = el;
}
buildingScene.add(floorScale);
const scaleCorners = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => new THREE.Vector3(sx * (BUILDING.width / 2 + 1.4), 15, sz * (BUILDING.depth / 2 + 1.4))));
const _proj = new THREE.Vector3();
function placeFloorScale() {
  // из двух ближайших к камере углов берём левый — шкала стоит у переднего ребра
  const nearest = [...scaleCorners].sort((a, b) => a.distanceToSquared(camera.position) - b.distanceToSquared(camera.position)).slice(0, 2);
  let best = null;
  let bx = Infinity;
  for (const c of nearest) {
    _proj.copy(c).project(camera);
    if (_proj.x < bx) {
      bx = _proj.x;
      best = c;
    }
  }
  floorScale.position.set(best.x, 0, best.z);
}
let activeFloor = null;
function setActiveFloor(f) {
  if (activeFloor === f) return;
  if (activeFloor) floorEls[activeFloor].classList.remove('on');
  activeFloor = f;
  if (f) floorEls[f].classList.add('on');
}

// ---------------------------------------------------------------------------
// Подсказка «как выбрать квартиру» + пульсирующая метка на одном из балконов
// ---------------------------------------------------------------------------
const demoApt = apartments.find((a) => a.floor === 6 && a.slot === 0 && a.status === 'free') || apartments.find((a) => a.side === 'front' && a.status === 'free' && a.floor >= 5);
const beaconEl = document.createElement('button');
beaconEl.className = 'beacon';
beaconEl.innerHTML = `<span class="ring"></span><span class="ring r2"></span><span class="dot"></span><span class="beacon-tip" data-i18n="app.beacon">${t('app.beacon')}</span>`;
beaconEl.addEventListener('click', (e) => {
  e.stopPropagation();
  go(`#kv-${demoApt.number}`);
});
const beacon = new CSS2DObject(beaconEl);
beacon.position.copy(building.balconies.get(demoApt.id).center).add(new THREE.Vector3(0, -0.2, 0.9));
beacon.visible = false;
buildingScene.add(beacon);
let guideDismissed = false;
try {
  guideDismissed = localStorage.getItem('guideDismissed') === '1';
} catch {}
// подсказка по центру экрана на ~2 секунды при каждом показе общего вида дома
let guideTimer;
function showGuide() {
  if (state.mode !== 'building') return;
  clearTimeout(guideTimer);
  const g = $('guide');
  g.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => g.classList.add('show')));
  beacon.visible = !guideDismissed;
  guideTimer = setTimeout(() => {
    g.classList.remove('show');
    guideTimer = setTimeout(() => (g.hidden = true), 450);
  }, 2200);
}
function hideGuide(remember) {
  clearTimeout(guideTimer);
  $('guide').classList.remove('show');
  $('guide').hidden = true;
  beacon.visible = false;
  if (remember) {
    guideDismissed = true;
    try {
      localStorage.setItem('guideDismissed', '1');
    } catch {}
  }
}
document.getElementById('guideClose').addEventListener('click', () => hideGuide(true));
buildingScene.add(building.root);

const hemi = new THREE.HemisphereLight('#dfeeff', '#7d7256', 1.05);
buildingScene.add(hemi);
const sun = new THREE.DirectionalLight('#fff1de', 3);
sun.castShadow = true;
sun.shadow.mapSize.set(shadowSize, shadowSize);
Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 10, far: 260 });
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.05;
sun.shadow.radius = 3;
buildingScene.add(sun, sun.target);
sun.target.position.set(0, 8, 0);

// ---------------------------------------------------------------------------
// Сцена квартиры (пересобирается при входе)
// ---------------------------------------------------------------------------
const aptScene = new THREE.Scene();
aptScene.environment = roomEnv;
aptScene.environmentIntensity = 0.5;
aptScene.fog = new THREE.Fog('#d6e4ee', 180, 520);
const aptSky = skySys.makeSky();
aptScene.add(aptSky);
const aptHemi = new THREE.HemisphereLight('#ffffff', '#b9a68a', 1.1);
aptScene.add(aptHemi);
const aptSun = new THREE.DirectionalLight('#fff1dc', 2.6);
aptSun.castShadow = true;
aptSun.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048);
aptSun.shadow.bias = -0.0003;
aptSun.shadow.normalBias = 0.03;
aptSun.shadow.radius = 4;
Object.assign(aptSun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 90 });
aptScene.add(aptSun, aptSun.target);
// тёплый свет люстры текущей комнаты
const roomLight = new THREE.PointLight('#ffe2b8', 0, 9, 1.3);
aptScene.add(roomLight);
// мягкий заполняющий свет над квартирой вечером
const planFill = new THREE.PointLight('#ffd9a8', 0, 30, 1.2);
aptScene.add(planFill);
// свет из окон текущей комнаты
const windowLights = [0, 1, 2].map(() => {
  const l = new THREE.RectAreaLight('#dfeaff', 0, 1, 1);
  aptScene.add(l);
  return l;
});

const PLAN_WALLS = 0.55; // высота стен в режиме плана (доля от полной)

// ---------------------------------------------------------------------------
// Время суток
// ---------------------------------------------------------------------------
let evening = false;
let sunDir = new THREE.Vector3(0, 1, 0);
function applyTime() {
  const t = evening ? TIMES.evening : TIMES.day;
  const res = skySys.apply(t);
  sunDir = res.sun;
  buildingScene.environment = res.env;
  buildingScene.environmentIntensity = evening ? 0.25 : 0.32;
  sun.position.copy(sunDir).multiplyScalar(110).add(sun.target.position);
  sun.color.set(t.sun);
  sun.intensity = t.sunI;
  hemi.intensity = t.hemiI;
  hemi.color.set(evening ? '#6d7aa8' : '#d9e8ff');
  hemi.groundColor.set(evening ? '#1d1a18' : '#5d5440');
  buildingScene.fog.color.set(t.fog);
  aptScene.fog.color.set(t.fog);
  aptSun.color.set(t.sun);
  aptSun.intensity = t.sunI * 0.9;
  aptHemi.intensity = evening ? 0.3 : 0.9;
  aptScene.environmentIntensity = evening ? 0.18 : 0.5;
  renderer.toneMappingExposure = t.exposure;
  if (pipe.bloom) pipe.bloom.enabled = evening && state.mode === 'building';
  for (const n of [...outdoor.night, ...building.night]) n.material.emissiveIntensity = evening ? n.night : n.day;
  for (const m of glowMats) m.emissiveIntensity = m.userData.base * (evening ? 1.5 : 1);
  for (const l of windowLights) l.color.set(evening ? '#8f8fc8' : '#dfeaff');
  syncAptSun();
  updateRoomLights();
  $('timeBtn')?.classList.toggle('night', evening);
}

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
// Ракурсы и управление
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
  const target = new THREE.Vector3(0, building.top * 0.45, 0);
  const dist = fitDistance(building.top + 12, 38) * 1.02;
  const dir = new THREE.Vector3(0.62, 0.3, 1).normalize();
  return { pos: target.clone().addScaledVector(dir, dist), target };
}
// ракурс для первого экрана сайта: на телефоне дом меньше и выше, чтобы под ним поместился текст
function heroPose() {
  const o = buildingOverview();
  if (!(document.body.classList.contains('site-mode') && innerWidth <= 900)) return o;
  const dir = o.pos.clone().sub(o.target).multiplyScalar(1.95);
  const t = o.target.clone();
  t.y = -building.top * 0.3;
  return { pos: t.clone().add(dir), target: t };
}
function syncView() {
  if (state.mode !== 'building' || state.busy) return;
  const p = heroPose();
  flyTo(p.pos, p.target, 900);
}
function planPose(view) {
  const fov = isNarrow() ? 55 : 45;
  camera.fov = fov;
  camera.updateProjectionMatrix();
  const target = view.center.clone();
  target.z += view.size * (isNarrow() ? 0.2 : 0.16);
  const dist = fitDistance(view.size * 1.35, view.size * 1.1) * 1.05;
  const dir = new THREE.Vector3(0, 1.35, 0.85).normalize();
  return { pos: target.clone().addScaledVector(dir, dist), target, fov };
}

function configBuildingControls() {
  Object.assign(controls, {
    enabled: true, enableZoom: true, enablePan: false, enableRotate: true,
    rotateSpeed: 0.7, zoomSpeed: 0.9, minDistance: 14, maxDistance: 170,
    minPolarAngle: 0.15, maxPolarAngle: 1.52,
  });
  pipe.setAO({ radius: 0.9, intensity: 0.85 });
}
function configPlanControls() {
  Object.assign(controls, {
    enabled: true, enableZoom: true, enablePan: true, enableRotate: true,
    rotateSpeed: 0.7, zoomSpeed: 1, minDistance: 3.5, maxDistance: 32,
    minPolarAngle: 0, maxPolarAngle: 1.25,
  });
  controls.screenSpacePanning = false;
  pipe.setAO({ radius: 0.45, intensity: 1 });
}
function configRoomControls() {
  Object.assign(controls, {
    enabled: true, enableZoom: false, enablePan: false, enableRotate: true,
    rotateSpeed: -0.45, minDistance: 0.05, maxDistance: 0.05,
    minPolarAngle: 0.35, maxPolarAngle: 2.6,
  });
  pipe.setAO({ radius: 0.25, intensity: 0.85 });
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
  $('homeBtn').hidden = state.mode === 'building';
  const crumb = $('crumb');
  const title = $('title');
  if (state.mode === 'building') {
    back.hidden = false; // из общего вида — назад на сайт
    title.textContent = BUILDING.name;
    crumb.textContent = t('app.tapBalcony');
    $('legend').hidden = false;
    $('filterBtn').hidden = false;
  } else {
    back.hidden = false;
    $('legend').hidden = true;
    $('filterBtn').hidden = true;
    closeFilters();
    title.textContent = t('app.aptN', { n: state.apt.number });
    crumb.textContent =
      state.mode === 'room'
        ? `${state.room.name} · ${area(state.room.area)}`
        : `${t('app.floorN', { n: state.apt.floor })} · ${state.apt.layout.title} · ${area(state.apt.area)}`;
  }
  renderMinimap();
}

function renderSheet(apt) {
  const s = STATUS[apt.status];
  const el = $('sheet');
  el.innerHTML = `
    <button class="sheet-grip" aria-label="${t('sheet.more')}"></button>
    <div class="sheet-head">
      <div>
        <div class="kicker">${t('app.aptN', { n: apt.number })} · ${t('app.floorOf', { n: apt.floor, m: BUILDING.floors })}</div>
        <h2>${apt.layout.title} · ${area(apt.area)}</h2>
      </div>
      <span class="badge ${apt.status}">${s.label}</span>
    </div>
    <div class="price-row">
      <div class="main"><small>${t('sheet.price')}</small><b>${money(apt.price)}</b></div>
      <div><small>${t('sheet.ppm')}</small><b>${money(apt.pricePerM)}</b></div>
      <div class="area-box"><small>${t('sheet.mortFrom')}</small><b>${money(Math.round((apt.price * 0.8 * (0.075 / 12)) / (1 - Math.pow(1 + 0.075 / 12, -300))))}${t('sheet.perMonth')}</b></div>
    </div>
    <dl class="specs">
      <div><dt>${t('spec.total')}</dt><dd>${area(apt.area)}</dd></div>
      <div><dt>${t('spec.living')}</dt><dd>${area(apt.living)}</dd></div>
      <div><dt>${t('spec.kitchen')}</dt><dd>${apt.kitchen ? area(apt.kitchen) : t('spec.kitchenLiving')}</dd></div>
      <div><dt>${t('spec.balcony')}</dt><dd>${area(apt.balcony)}</dd></div>
      <div><dt>${t('spec.rooms')}</dt><dd>${apt.layout.rooms || t('layout.st')}</dd></div>
      <div><dt>${t('spec.ceiling')}</dt><dd>${fmtArea(BUILDING.ceiling)} ${t('unit.m')}</dd></div>
      <div><dt>${t('spec.view')}</dt><dd>${apt.view}</dd></div>
      <div><dt>${t('spec.delivery')}</dt><dd>${BUILDING.delivery}</dd></div>
    </dl>
    <p class="note">${t('sheet.note')}</p>
    <div class="actions">
      <button class="btn primary" data-act="request">${apt.status === 'sold' ? t('sheet.similar') : t('sheet.request')}</button>
      <button class="btn ghost" data-act="toggle"><span class="more">${t('sheet.more')}</span><span class="less">${t('sheet.less')}</span></button>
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
    toast(state.apt?.status === 'sold' ? t('toast.similar') : t('toast.request', { n: state.apt.number }));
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
    .map((r) => `<button class="chip ${state.room?.id === r.id ? 'active' : ''}" data-room="${r.id}">${r.name}<small>${area(r.area)}</small></button>`)
    .join('');
  bar.querySelector('.chip.active')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
}
$('roombar').addEventListener('click', (e) => {
  const id = e.target.closest('[data-room]')?.dataset.room;
  if (id) go(`#kv-${state.apt.number}/${id}`);
});

$('backBtn').addEventListener('click', back);
// сразу к общему виду дома из любой комнаты или квартиры
const HOME = '#3d'; // общий вид дома в 3D-режиме ('' — сам сайт-лендинг)
function goHome() {
  if (state.mode === 'building') return;
  go(HOME);
}
$('homeBtn').addEventListener('click', goHome);
document.querySelector('.brand').addEventListener('click', goHome);
$('timeBtn').addEventListener('click', () => {
  evening = !evening;
  applyTime();
  toast(evening ? t('toast.evening') : t('toast.day'));
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!$('filters').hidden) closeFilters();
    else back();
  }
});

// ---------------------------------------------------------------------------
// Мини-план квартиры (как в виртуальных турах): комнаты кликабельны,
// в режиме комнаты показана точка обзора и направление взгляда
// ---------------------------------------------------------------------------
function renderMinimap() {
  const box = $('minimap');
  if (state.mode === 'building' || !state.view) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  const L = state.apt.layout;
  const maxZ = Math.max(...L.rooms_.map((r) => r.rect[3]));
  const pad = 0.3;
  const rooms = state.view.rooms
    .map((r) => {
      const [x0, z0, x1, z1] = r.rect;
      const active = state.room?.id === r.id;
      const cls = `${r.type === 'balcony' ? 'bal' : ''} ${active ? 'on' : ''}`;
      const label = x1 - x0 > 1.6 && z1 - z0 > 1.2 ? `<text x="${(x0 + x1) / 2}" y="${(z0 + z1) / 2 + 0.15}">${r.name.split('-')[0]}</text>` : '';
      return `<g class="mm-room ${cls}" data-room="${r.id}"><rect x="${x0 + 0.04}" y="${z0 + 0.04}" width="${x1 - x0 - 0.08}" height="${z1 - z0 - 0.08}" rx="0.12"/>${label}</g>`;
    })
    .join('');
  box.innerHTML = `<svg viewBox="${-pad} ${-pad} ${L.W + pad * 2} ${maxZ + pad * 2}" preserveAspectRatio="xMidYMid meet">${rooms}<g id="mmEye" ${state.mode === 'room' ? '' : 'style="display:none"'}><path d="M0 0 L1.6 -0.9 A1.8 1.8 0 0 1 1.6 0.9 Z" class="cone"/><circle r="0.22" class="dot"/></g></svg>`;
}
$('minimap').addEventListener('click', (e) => {
  const id = e.target.closest('[data-room]')?.dataset.room;
  if (id && state.apt) go(`#kv-${state.apt.number}/${id}`);
});
const _dir = new THREE.Vector3();
function updateMinimapEye() {
  if (state.mode !== 'room') return;
  const eye = document.getElementById('mmEye');
  if (!eye) return;
  camera.getWorldDirection(_dir);
  const ang = (Math.atan2(_dir.z, _dir.x) * 180) / Math.PI;
  eye.setAttribute('transform', `translate(${camera.position.x} ${camera.position.z}) rotate(${ang})`);
}

// ---------------------------------------------------------------------------
// Подбор квартир по параметрам — подходящие подсвечиваются на фасаде
// ---------------------------------------------------------------------------
const prices = apartments.map((a) => a.price);
const filter = { rooms: new Set(), maxPrice: Math.max(...prices), minFloor: 2, maxFloor: BUILDING.floors, freeOnly: false };
const priceMin = Math.floor(Math.min(...prices) / 5000) * 5000;
const priceMax = Math.ceil(Math.max(...prices) / 5000) * 5000;
filter.maxPrice = priceMax;

function matches(a) {
  if (filter.rooms.size && !filter.rooms.has(a.layout.rooms)) return false;
  if (a.price > filter.maxPrice) return false;
  if (a.floor < filter.minFloor || a.floor > filter.maxFloor) return false;
  if (filter.freeOnly && a.status !== 'free') return false;
  return true;
}
function filterActive() {
  return filter.rooms.size || filter.maxPrice < priceMax || filter.minFloor > 2 || filter.maxFloor < BUILDING.floors || filter.freeOnly;
}
function renderFilters() {
  const el = $('filters');
  const roomOpts = [[0, t('layout.st')], [1, '1'], [2, '2'], [3, '3']];
  el.innerHTML = `
    <div class="f-head"><b>${t('f.title')}</b><button class="btn-icon sm" data-f="close" aria-label="${t('common.close')}">✕</button></div>
    <div class="f-group"><span class="f-label">${t('f.rooms')}</span>
      <div class="seg">${roomOpts.map(([v, t]) => `<button class="${filter.rooms.has(v) ? 'on' : ''}" data-room-f="${v}">${t}</button>`).join('')}</div></div>
    <div class="f-group"><span class="f-label">${t('f.priceTo')} <b id="fPriceVal">${fmtMln(filter.maxPrice)}</b></span>
      <input type="range" id="fPrice" min="${priceMin}" max="${priceMax}" step="1000" value="${filter.maxPrice}"></div>
    <div class="f-group"><span class="f-label">${t('f.floor')}: <b id="fFloorVal">${filter.minFloor}–${filter.maxFloor}</b></span>
      <div class="dual"><input type="range" id="fFloorMin" min="2" max="${BUILDING.floors}" value="${filter.minFloor}"><input type="range" id="fFloorMax" min="2" max="${BUILDING.floors}" value="${filter.maxFloor}"></div></div>
    <label class="f-check"><input type="checkbox" id="fFree" ${filter.freeOnly ? 'checked' : ''}><span>${t('f.free')}</span></label>
    <div class="f-found" id="fFound"></div>
    <div class="f-list" id="fList"></div>
    <button class="btn ghost wide" data-f="reset">${t('f.reset')}</button>`;
  updateFilterResults();
}
function updateFilterResults() {
  const list = apartments.filter(matches);
  const active = filterActive();
  for (const a of apartments) building.balconies.get(a.id).match.visible = active && matches(a);
  $('fFound') && ($('fFound').textContent = t('f.found', { n: list.length, w: tn('pl.apts', list.length) }));
  const fl = $('fList');
  if (fl)
    fl.innerHTML = list
      .sort((a, b) => a.price - b.price)
      .map(
        (a) => `<button class="f-item" data-apt="${a.number}">
          <span class="f-num">#${a.number}</span>
          <span class="f-main">${a.layout.title} · ${area(a.area)}<small>${t('app.floorN', { n: a.floor })} · ${STATUS[a.status].label}</small></span>
          <span class="f-price">${fmtMln(a.price)}</span></button>`
      )
      .join('') || `<p class="f-empty">${t('f.empty')}</p>`;
  $('filterBtn').classList.toggle('active', !!active);
  $('filterBtn').querySelector('.count').textContent = active ? list.length : '';
}
function plural(n, f) {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return f[0];
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return f[1];
  return f[2];
}
function openFilters() {
  renderFilters();
  $('filters').hidden = false;
  requestAnimationFrame(() => $('filters').classList.add('open'));
}
function closeFilters() {
  $('filters').classList.remove('open');
  $('filters').hidden = true;
}
$('filterBtn').addEventListener('click', () => ($('filters').hidden ? openFilters() : closeFilters()));
$('filters').addEventListener('click', (e) => {
  const f = e.target.closest('[data-f]')?.dataset.f;
  if (f === 'close') closeFilters();
  if (f === 'reset') {
    filter.rooms.clear();
    filter.maxPrice = priceMax;
    filter.minFloor = 2;
    filter.maxFloor = BUILDING.floors;
    filter.freeOnly = false;
    renderFilters();
  }
  const r = e.target.closest('[data-room-f]');
  if (r) {
    const v = +r.dataset.roomF;
    filter.rooms.has(v) ? filter.rooms.delete(v) : filter.rooms.add(v);
    r.classList.toggle('on');
    updateFilterResults();
  }
  const a = e.target.closest('[data-apt]');
  if (a) {
    if (isNarrow()) closeFilters();
    go(`#kv-${a.dataset.apt}`);
  }
});
$('filters').addEventListener('input', (e) => {
  const id = e.target.id;
  if (id === 'fPrice') {
    filter.maxPrice = +e.target.value;
    $('fPriceVal').textContent = fmtMln(filter.maxPrice);
  }
  if (id === 'fFloorMin' || id === 'fFloorMax') {
    let mn = +$('fFloorMin').value;
    let mx = +$('fFloorMax').value;
    if (mn > mx) [mn, mx] = id === 'fFloorMin' ? [mn, mn] : [mx, mx];
    $('fFloorMin').value = mn;
    $('fFloorMax').value = mx;
    filter.minFloor = mn;
    filter.maxFloor = mx;
    $('fFloorVal').textContent = `${mn}–${mx}`;
  }
  if (id === 'fFree') filter.freeOnly = e.target.checked;
  updateFilterResults();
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
    if (room.area < 3) continue;
    const el = document.createElement('div');
    el.className = 'room-label';
    el.innerHTML = `<span class="name">${room.name}<small>${area(room.area)}</small></span><button class="enter-btn">${icons.enter}${isNarrow() ? room.name : t('btn.enter')}</button>`;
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
// Улица переезжает в сцену квартиры: из окон виден тот же двор и парк
// ---------------------------------------------------------------------------
function attachOutdoorTo(apt) {
  const slot = SLOTS[apt.slot];
  const g = outdoor.group;
  const y = -floorY(apt.floor);
  if (slot.side === 'front') {
    g.rotation.y = 0;
    g.position.set(-slot.x0, y, -BUILDING.corridor);
  } else {
    g.rotation.y = Math.PI;
    g.position.set(slot.x0 + apt.layout.W, y, -BUILDING.corridor);
  }
  aptScene.add(g);
}
function detachOutdoor() {
  outdoor.group.position.set(0, 0, 0);
  outdoor.group.rotation.y = 0;
  buildingScene.add(outdoor.group);
}
function syncAptSun() {
  if (!state.apt) return;
  const back = SLOTS[state.apt.slot].side === 'back';
  const d = sunDir.clone();
  if (back) d.set(-d.x, d.y, -d.z);
  aptSky.material.uniforms.sunPosition.value.copy(d);
  const L = state.apt.layout;
  aptSun.target.position.set(L.W / 2, 0, L.D / 2);
  aptSun.position.copy(d).multiplyScalar(40).add(aptSun.target.position);
  planFill.position.set(L.W / 2, 6, L.D / 2);
}
function updateRoomLights() {
  const inRoom = state.mode === 'room' && state.view && state.room;
  roomLight.intensity = inRoom ? (evening ? 6 : 3) : 0;
  if (pipe.bloom) pipe.bloom.enabled = evening && state.mode === 'building';
  planFill.intensity = state.mode === 'apartment' && evening ? 60 : 0;
  windowLights.forEach((l) => (l.intensity = 0));
  if (!inRoom) return;
  roomLight.position.set(state.room.center.x, 2.3, state.room.center.z);
  const wins = state.view.windows.filter((w) => w.room === state.room.id).slice(0, windowLights.length);
  wins.forEach((w, i) => {
    const l = windowLights[i];
    l.width = w.width;
    l.height = w.height;
    l.position.copy(w.pos);
    l.lookAt(w.pos.clone().add(w.inward));
    l.intensity = evening ? 0.6 : 5;
  });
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
        o.material.normalMap?.dispose();
        o.material.dispose();
      }
    }
  });
  aptScene.remove(state.view.root);
  state.view = null;
}

async function enterApartment(apt, roomId) {
  const fromBuilding = state.mode === 'building';
  hideGuide(true);
  hint(null);
  $('tooltip').hidden = true;
  closeFilters();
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
  attachOutdoorTo(apt);
  syncAptSun();
  makePlanLabels();
  state.scene = aptScene;
  state.mode = 'apartment';
  state.room = null;
  updateRoomLights();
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
  setPose(p.pos.clone().add(new THREE.Vector3(0, 6, 4)), p.target);
  controls.enabled = false;
  $('fade').classList.remove('on');
  await flyTo(p.pos, p.target, 900);
  controls.enabled = true;
  hint(t('hint.plan'), 5000);
}

// Камера «входит» через дверь: встаём чуть за порогом и смотрим вглубь комнаты
function roomCamera(room, fromId) {
  const link = (fromId && room.links.find((l) => l.to === fromId)) || room.entry || room.links.find((l) => l.to === 'hall') || room.links[0];
  if (!link) {
    const eye = room.center.clone().setY(1.6);
    return { eye, look: new THREE.Vector3(0, -0.25, 1).normalize() };
  }
  const [x0, z0, x1, z1] = room.rect;
  const d = link.pos;
  const n = link.axis === 'z' ? new THREE.Vector3(0, 0, Math.sign(room.center.z - d.z) || 1) : new THREE.Vector3(Math.sign(room.center.x - d.x) || 1, 0, 0);
  const depth = link.axis === 'z' ? z1 - z0 : x1 - x0;
  const eye = d.clone().addScaledVector(n, Math.min(0.5, depth * 0.3)).setY(1.6);
  const lateral = link.axis === 'z' ? new THREE.Vector3(room.center.x - eye.x, 0, 0) : new THREE.Vector3(0, 0, room.center.z - eye.z);
  const look = n.clone().add(lateral.multiplyScalar(0.45 / Math.max(1, depth * 0.5)));
  look.y = -0.28;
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
    state.view.ceilings.visible = true;
  } else if (prevMode === 'room') {
    await fade(true);
    setPose(camPos, eye);
    $('fade').classList.remove('on');
  } else {
    const s0 = walls.scale.y;
    await flyTo(camPos, eye, 1300, fov, (k) => {
      walls.scale.y = s0 + (1 - s0) * Math.min(1, k * 1.4);
      // потолок «закрывается», когда камера опускается ниже его уровня
      state.view.ceilings.visible = camera.position.y < 2.6;
    });
  }
  state.view.ceilings.visible = true;
  state.mode = 'room';
  updateRoomLights();
  configRoomControls();
  controls.update();
  makeDoorLabels(room);
  setHeader();
  renderRoombar();
  hint(coarse ? t('hint.lookTouch') : t('hint.lookMouse'), 4500);
}

async function leaveRoom() {
  clearLabels(state.doorLabels);
  state.mode = 'apartment';
  state.room = null;
  updateRoomLights();
  controls.enabled = false;
  const p = planPose(state.view);
  const walls = state.view.walls;
  await flyTo(p.pos, p.target, 1100, p.fov, (k) => {
    walls.scale.y = 1 + (PLAN_WALLS - 1) * Math.max(0, (k - 0.25) / 0.75);
    state.view.ceilings.visible = camera.position.y < 2.6;
  });
  state.view.ceilings.visible = false;
  state.view.upper.visible = false;
  configPlanControls();
  controls.update();
  setPlanLabelsVisible(true);
  setHeader();
  renderRoombar();
  renderSheet(state.apt);
  hint(t('hint.enterAny'), 3500);
}

async function leaveApartment() {
  hint(null);
  await fade(true);
  disposeApartment();
  detachOutdoor();
  state.mode = 'building';
  state.apt = null;
  state.room = null;
  state.scene = buildingScene;
  updateRoomLights();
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
  showGuide();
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
  if (state.mode === 'building' || !state.apt) return document.body.classList.contains('site-mode') ? '' : HOME;
  return `#kv-${state.apt.number}${state.room ? '/' + state.room.id : ''}`;
}
function go(hash) {
  if (hash === currentHash()) return;
  history.pushState({ depth: (history.state?.depth || 0) + 1 }, '', hash || location.pathname + location.search);
  route(hash);
}
function back() {
  if (state.busy) return;
  let parent = HOME;
  if (state.mode === 'room') parent = `#kv-${state.apt.number}`;
  else if (state.mode === 'building') {
    window.__site?.exit();
    return;
  }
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
    $('fade').classList.remove('on');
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
  setActiveFloor(aptId ? byId.get(aptId).floor : null);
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
  tip.innerHTML = `<b>${t('app.aptN', { n: apt.number })}</b>
    <div class="row"><span>${apt.layout.title}</span><strong>${area(apt.area)}</strong></div>
    <div class="row"><span>${t('tip.floor')}</span><strong>${apt.floor}</strong></div>
    <div class="row"><span>${t('tip.price')}</span><strong>${money(apt.price)}</strong></div>
    <div class="row"><span>${t('tip.status')}</span><strong style="color:${s.color}">${s.label}</strong></div>`;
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
// на лендинге дом сдвинут вправо, чтобы слева поместился заголовок
function applyHero() {
  const site = document.body.classList.contains('site-mode');
  // ПК: дом справа от заголовка; телефон: дом поднят вверх, текст ниже
  if (site && innerWidth > 900) camera.setViewOffset(innerWidth, innerHeight, -innerWidth * 0.24, 0, innerWidth, innerHeight);
  else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
function resize() {
  camera.aspect = innerWidth / innerHeight;
  applyHero();
  pipe.resize();
  labelRenderer.setSize(innerWidth, innerHeight);
}
addEventListener('resize', resize);

// авто-качество: если кадры долгие — отключаем тяжёлые эффекты
const perf = { last: 0, sum: 0, n: 0, level: 0, off: new URLSearchParams(location.search).has('hq') };
function watchPerf(now) {
  if (perf.off || perf.level >= 2) return;
  if (perf.last) {
    perf.sum += now - perf.last;
    perf.n++;
  }
  perf.last = now;
  if (perf.n >= 90) {
    const avg = perf.sum / perf.n;
    if (avg > 40) pipe.degrade(++perf.level);
    perf.sum = 0;
    perf.n = 0;
  }
}

function loop(now) {
  requestAnimationFrame(loop);
  // во время съёмки кадров для сайта цикл не трогает камеру и не рисует
  if (capturing) return;
  if (!document.hidden && !tweens.length) watchPerf(now);
  else perf.last = 0;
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
  if (state.mode === 'building') placeFloorScale();
  updateMinimapEye();
  // когда пользователь листает лендинг ниже первого экрана — 3D не рисуем (экономим батарею)
  if (window.__pause3d) return;
  pipe.render(state.scene, camera);
  labelRenderer.render(state.scene, camera);
}

// ---------------------------------------------------------------------------
// Старт
// ---------------------------------------------------------------------------
renderLegend();
applyTime();
setHeader();
configBuildingControls();
updateFilterResults();
// ссылка сразу в 3D (#3d, #kv-…) — без кадра лендинга
if (/^#(3d|kv-)/.test(location.hash)) document.body.classList.remove('site-mode');
applyHero();
const over = heroPose();
history.replaceState({ depth: 0 }, '', location.href);
const startHash = location.hash;
if (parseHash(startHash).apt) {
  setPose(over.pos, over.target);
  route(startHash);
} else {
  const start = over.pos.clone().sub(over.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.9).multiplyScalar(1.45).add(over.target);
  setPose(start, over.target);
  controls.enabled = false;
  flyTo(over.pos, over.target, 2400).then(() => {
    controls.enabled = true;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.5;
    showGuide();
  });
}
requestAnimationFrame((t) => {
  loop(t);
  setTimeout(() => $('loader').classList.add('done'), 200);
});

// ---------------------------------------------------------------------------
// «Фотографии» для сайта: кадры рендерятся этим же движком в JPEG
// ---------------------------------------------------------------------------
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
async function waitForCapture() {
  // снимаем только когда холст не виден (лендинг прокручен ниже первого экрана) или идёт загрузка
  while (!(state.mode === 'building' && !state.busy && document.body.classList.contains('site-mode') && (window.__pause3d || !$('loader').classList.contains('done')))) {
    await new Promise((r) => setTimeout(r, 400));
  }
}
let capturing = false;
async function captureShot(spec, w, h) {
  await waitForCapture();
  state.busy = true;
  capturing = true;
  const saved = { pos: camera.position.clone(), target: controls.target.clone(), fov: camera.fov, evening, auto: controls.autoRotate };
  controls.autoRotate = false;
  let url = '';
  try {
    camera.clearViewOffset();
    camera.aspect = w / h;
    if (spec.kind === 'ext') {
      if (!!spec.evening !== evening) {
        evening = !!spec.evening;
        applyTime();
      }
      camera.fov = spec.fov || 45;
      setPose(new THREE.Vector3(...spec.pos), new THREE.Vector3(...spec.target));
      camera.updateProjectionMatrix();
      pipe.setAO({ radius: 0.9, intensity: 0.85 });
      if (pipe.bloom) pipe.bloom.enabled = evening;
      url = pipe.snapshot(buildingScene, camera, w, h);
    } else {
      const apt = byNumber.get(spec.apt);
      state.apt = apt;
      state.view = buildApartment(apt);
      aptScene.add(state.view.root);
      state.view.walls.scale.y = 1;
      state.view.ceilings.visible = true;
      state.view.upper.visible = true;
      attachOutdoorTo(apt);
      syncAptSun();
      const room = state.view.rooms.find((r) => r.id === spec.room);
      state.room = room;
      state.mode = 'room';
      updateRoomLights();
      // камера в глубине комнаты у противоположной стены, смотрит на окно (или на главную стену)
      const [x0, z0, x1, z1] = room.rect;
      const dir = room.look ? new THREE.Vector3(room.look[0], 0, room.look[1]).normalize() : new THREE.Vector3(0, 0, z0 >= 2 ? 1 : -1);
      if (spec.dir) dir.set(spec.dir[0], 0, spec.dir[1]).normalize();
      const half = Math.abs(dir.x) > Math.abs(dir.z) ? (x1 - x0) / 2 : (z1 - z0) / 2;
      const pos = room.center.clone().addScaledVector(dir, -(half - (spec.inset ?? 0.35)));
      if (spec.side) pos.add(new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(spec.side));
      pos.y = spec.h ?? 1.45;
      const look = dir.clone();
      look.y = spec.tilt ?? -0.16;
      look.normalize();
      camera.fov = spec.fov || 70;
      setPose(pos, pos.clone().add(look));
      camera.updateProjectionMatrix();
      pipe.setAO({ radius: 0.25, intensity: 0.85 });
      if (pipe.bloom) pipe.bloom.enabled = false;
      await nextFrame();
      url = pipe.snapshot(aptScene, camera, w, h);
      disposeApartment();
      detachOutdoor();
      state.apt = null;
      state.room = null;
      state.mode = 'building';
      updateRoomLights();
    }
  } catch (e) {
    console.error(e);
  } finally {
    if (evening !== saved.evening) {
      evening = saved.evening;
      applyTime();
    }
    camera.aspect = innerWidth / innerHeight;
    camera.fov = saved.fov;
    setPose(saved.pos, saved.target);
    applyHero();
    configBuildingControls();
    controls.autoRotate = saved.auto;
    capturing = false;
    state.busy = false;
    if (state.pending !== null) {
      const p = state.pending;
      state.pending = null;
      route(p);
    }
  }
  return url;
}
async function captureShots(specs, w = 1400, h = 900, onShot) {
  const out = {};
  for (const s of specs) {
    out[s.id] = await captureShot(s, w, h);
    onShot?.(s.id, out[s.id]);
    await nextFrame();
  }
  return out;
}
function swatch(kind) {
  return textures[kind]().map.image.toDataURL('image/jpeg', 0.9);
}

// смена языка — перерисовываем весь интерфейс 3D-режима
window.addEventListener('langchange', () => {
  renderLegend();
  setHeader();
  if (state.view) {
    makePlanLabels();
    setPlanLabelsVisible(state.mode === 'apartment');
    if (state.mode === 'room' && state.room) makeDoorLabels(state.room);
  }
  if (state.apt && $('sheet').classList.contains('open')) {
    const collapsed = $('sheet').classList.contains('collapsed');
    renderSheet(state.apt);
    $('sheet').classList.toggle('collapsed', collapsed);
  }
  renderRoombar();
  if (!$('filters').hidden) renderFilters();
  else updateFilterResults();
});
applyStatic();

// для отладки и скриншотов
window.__app = {
  captureShots, swatch,
  state, camera, controls, go, apartments,
  setEvening: (v) => { evening = v; applyTime(); },
  openFilters,
  filter, updateFilterResults,
  route, applyHero, showGuide, HOME, syncView,
};
window.dispatchEvent(new Event('app-ready'));
void LAYOUTS;
