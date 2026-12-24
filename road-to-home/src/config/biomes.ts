import type { BiomeId, WeatherId } from '../core/types';

/** Правило расстановки объектов вдоль дороги */
export interface Scatter {
  p: string;
  /** Плотность: штук на 100 метров пути (обе стороны вместе) */
  d: number;
  /** Диапазон расстояний от оси дороги, м */
  u: [number, number];
  s?: [number, number];
  /** road — развернуть лицом к дороге, along — вдоль дороги, random — как попало */
  align?: 'road' | 'along' | 'random';
  side?: -1 | 1;
  /** Оттенки экземпляров (умножаются на цвет модели) */
  tint?: string[];
  sink?: number;
  /** Ставить на поверхность воды */
  water?: boolean;
  /** Группировать пятнами: 0 — равномерно, 1 — плотными рощами */
  cluster?: number;
  /** Ровный шаг вдоль дороги вместо случайного разброса */
  every?: number; chance?: number;
}

export type AmbientFx = 'none' | 'leaves' | 'pollen' | 'dust' | 'flakes' | 'embers' | 'fireflies' | 'petals' | 'bubbles' | 'spores';
export type SoundScape = 'meadow' | 'alpine' | 'desert' | 'jungle' | 'arctic' | 'city' | 'ocean' | 'forest' | 'factory' | 'future' | 'canyon' | 'village' | 'home' | 'space' | 'candy' | 'deep';

export interface Biome {
  id: BiomeId;
  names: string[];
  tagline: string;
  /** Цвет биома на карте маршрута */
  map: string;
  ground: { a: string; b: string; rock: string; shoulder: string; bump: number };
  sky: { zenith: string; horizon: string; fog: string; haze: number; clouds: number };
  /** 0 — обычное небо, 1 — космос */
  space?: number;
  road: { surface: 'asphalt' | 'dirt' | 'cobble' | 'glow'; half: number; tone: string; lines: number };
  curve: number; hill: number; base: number;
  horizon: { height: number; shape: number; city: number; color: string; snow: number };
  grass: { density: number; height: number; a: string; b: string };
  flora: Scatter[];
  weather: Partial<Record<WeatherId, number>>;
  ambient: AmbientFx;
  ambientColor: string;
  /** Предпочитаемый час: игровые часы плавно подтягиваются к нему */
  hour?: number;
  sound: SoundScape;
  rail: number;
  bridge: number; tunnel: number;
  secret?: boolean;
}

export const BIOMES: Record<BiomeId, Biome> = {
  countryside: {
    id: 'countryside', names: ['Зелёные холмы', 'Медовые поля', 'Тихая долина'], tagline: 'Коровы, мельницы и свежий ветер',
    map: '#7fae45',
    ground: { a: '#7c9f3e', b: '#a8ae4c', rock: '#8f8a72', shoulder: '#a08d63', bump: 0.5 },
    sky: { zenith: '#3c7cc0', horizon: '#c5dfe8', fog: '#bfd6da', haze: 0.8, clouds: 0.45 },
    road: { surface: 'asphalt', half: 4.4, tone: '#5a5b5c', lines: 1 },
    curve: 1, hill: 9, base: 26,
    horizon: { height: 130, shape: 0.2, city: 0, color: '#6d8f6a', snow: 0 },
    grass: { density: 1, height: 0.55, a: '#6f9a38', b: '#b3b94f' },
    flora: [
      { p: 'oak', d: 16, u: [16, 190], s: [0.8, 1.5], tint: ['#ffffff', '#e9f2c9', '#d4e6b0'], cluster: 0.7 },
      { p: 'birch', d: 9, u: [13, 120], s: [0.8, 1.25], cluster: 0.8 },
      { p: 'bush', d: 22, u: [9, 90], s: [0.6, 1.3], cluster: 0.5 },
      { p: 'flowers', d: 34, u: [7, 40], s: [0.8, 1.5], tint: ['#ffe26a', '#ffffff', '#ff9a8a', '#c7b2ff'], cluster: 0.85 },
      { p: 'hay', d: 5, u: [22, 110], s: [0.9, 1.1], cluster: 0.8 },
      { p: 'cow', d: 3, u: [18, 70], cluster: 0.9 },
      { p: 'fence', d: 25, u: [11, 11.4], align: 'along', side: -1, every: 4 },
      { p: 'pole', d: 2.5, u: [15, 15], align: 'along', side: -1, every: 40 },
      { p: 'farmhouse', d: 0.7, u: [38, 90], align: 'road' },
      { p: 'barn', d: 0.7, u: [45, 110], align: 'road' },
      { p: 'windmill', d: 0.35, u: [55, 130], align: 'road' },
      { p: 'turbine', d: 0.5, u: [150, 330], align: 'along' },
    ],
    weather: { clear: 5, cloudy: 3, rain: 2, storm: 0.5 }, ambient: 'pollen', ambientColor: '#fff6c8',
    sound: 'meadow', rail: 0.15, bridge: 0.35, tunnel: 0.05,
  },

  mountains: {
    id: 'mountains', names: ['Орлиный перевал', 'Каменный серпантин', 'Дорога над облаками'], tagline: 'Скалы справа, пропасть слева',
    map: '#7c8f9c',
    ground: { a: '#5c7a3a', b: '#87914c', rock: '#8c8d8f', shoulder: '#8d887c', bump: 0.9 },
    sky: { zenith: '#2f6cb4', horizon: '#c4d7e6', fog: '#b3c6d6', haze: 0.7, clouds: 0.5 },
    road: { surface: 'asphalt', half: 4.2, tone: '#626466', lines: 1 },
    curve: 1.35, hill: 24, base: 62,
    horizon: { height: 620, shape: 1, city: 0, color: '#6f87a0', snow: 0.75 },
    grass: { density: 0.55, height: 0.4, a: '#5f8136', b: '#9ba153' },
    flora: [
      { p: 'pine', d: 58, u: [12, 240], s: [0.7, 1.7], tint: ['#ffffff', '#dfeed8', '#c4d9c4'], cluster: 0.55 },
      { p: 'rock', d: 30, u: [8, 120], s: [0.5, 2.6] },
      { p: 'boulder', d: 7, u: [16, 150], s: [0.8, 2.4], sink: 0.4 },
      { p: 'bush', d: 10, u: [8, 50], s: [0.5, 1] },
      { p: 'chalet', d: 0.9, u: [24, 80], align: 'road' },
      { p: 'flowers', d: 14, u: [6, 26], tint: ['#ffffff', '#ffd86a', '#a9b9ff'], cluster: 0.8 },
    ],
    weather: { clear: 4, cloudy: 3, fog: 1.5, rain: 1.5, snow: 0.7 }, ambient: 'pollen', ambientColor: '#ffffff',
    sound: 'alpine', rail: 0.9, bridge: 0.45, tunnel: 0.4,
  },

  desert: {
    id: 'desert', names: ['Красные дюны', 'Море песка', 'Дорога миражей'], tagline: 'До воды — далеко, до дома — ещё дальше',
    map: '#dc9a55',
    ground: { a: '#d99b58', b: '#c67d42', rock: '#ab5b36', shoulder: '#d8a267', bump: 0.55 },
    sky: { zenith: '#3f86bd', horizon: '#f2dcb9', fog: '#eccda2', haze: 1, clouds: 0.12 },
    road: { surface: 'asphalt', half: 4.4, tone: '#6d6258', lines: 0.75 },
    curve: 0.7, hill: 10, base: 28,
    horizon: { height: 190, shape: 0.55, city: 0, color: '#b9724a', snow: 0 },
    grass: { density: 0.06, height: 0.45, a: '#b89a55', b: '#8e8a48' },
    flora: [
      { p: 'cactus', d: 13, u: [9, 150], s: [0.7, 1.5], tint: ['#ffffff', '#e6f0cf'] },
      { p: 'cactusBall', d: 14, u: [7, 50], s: [0.6, 1.4] },
      { p: 'dryBush', d: 26, u: [6, 90], s: [0.6, 1.4] },
      { p: 'rock', d: 16, u: [8, 140], s: [0.4, 2.2], tint: ['#e8a477', '#d08a5c'] },
      { p: 'mesa', d: 1.1, u: [130, 380], s: [0.7, 1.8], sink: 3 },
      { p: 'pumpjack', d: 0.5, u: [30, 90], align: 'random' },
      { p: 'pole', d: 2.5, u: [14, 14], align: 'along', side: -1, every: 40 },
      { p: 'gasStation', d: 0.16, u: [19, 20], align: 'road' },
      { p: 'skull', d: 1, u: [7, 26], s: [0.9, 1.3] },
    ],
    weather: { clear: 7, cloudy: 1, sandstorm: 2 }, ambient: 'dust', ambientColor: '#f1cf9a',
    sound: 'desert', rail: 0, bridge: 0.12, tunnel: 0.04,
  },

  jungle: {
    id: 'jungle', names: ['Сердце джунглей', 'Тропа ягуара', 'Затерянный храм'], tagline: 'Здесь всё живое и всё шевелится',
    map: '#2f8a4c',
    ground: { a: '#3c6b2c', b: '#5d8a30', rock: '#5c6552', shoulder: '#7a5a3a', bump: 0.9 },
    sky: { zenith: '#3f8fae', horizon: '#c9e4cf', fog: '#a6c9a5', haze: 1.5, clouds: 0.55 },
    road: { surface: 'dirt', half: 4.2, tone: '#8a6442', lines: 0 },
    curve: 1.2, hill: 11, base: 26,
    horizon: { height: 260, shape: 0.6, city: 0, color: '#4f7d5c', snow: 0 },
    grass: { density: 0.9, height: 0.9, a: '#3f7f2c', b: '#76a63a' },
    flora: [
      { p: 'giantTree', d: 9, u: [15, 160], s: [0.8, 1.4], tint: ['#ffffff', '#d4ecc6'] },
      { p: 'palm', d: 24, u: [9, 120], s: [0.7, 1.4], cluster: 0.3 },
      { p: 'banana', d: 34, u: [7, 60], s: [0.7, 1.6], tint: ['#ffffff', '#dff3b9'] },
      { p: 'fern', d: 60, u: [6, 40], s: [0.7, 1.7], cluster: 0.3 },
      { p: 'bush', d: 24, u: [8, 90], s: [0.9, 1.9], tint: ['#c9ecb8', '#ffffff'] },
      { p: 'flowers', d: 14, u: [6, 26], s: [1, 1.8], tint: ['#ff6a8a', '#ff9f3f'], cluster: 0.8 },
      { p: 'rock', d: 10, u: [8, 70], s: [0.6, 2], tint: ['#b7c7a4'] },
      { p: 'temple', d: 0.3, u: [46, 90], align: 'road' },
      { p: 'totem', d: 1.6, u: [9, 26], align: 'road' },
    ],
    weather: { clear: 3, cloudy: 2, rain: 4, storm: 1.2, fog: 1 }, ambient: 'spores', ambientColor: '#e6ffb0',
    sound: 'jungle', rail: 0, bridge: 0.4, tunnel: 0.05,
  },

  snow: {
    id: 'snow', names: ['Ледяной хребет', 'Белое безмолвие', 'Полярный тракт'], tagline: 'Минус тридцать, печка на максимум',
    map: '#cfe3ef',
    ground: { a: '#eef3f7', b: '#d5e2ec', rock: '#6d7a88', shoulder: '#dbe6ee', bump: 0.45 },
    sky: { zenith: '#5b94c6', horizon: '#dfeaf1', fog: '#d3e1ea', haze: 1.1, clouds: 0.5 },
    road: { surface: 'asphalt', half: 4.3, tone: '#6e757d', lines: 0.45 },
    curve: 1.15, hill: 18, base: 52,
    horizon: { height: 560, shape: 0.9, city: 0, color: '#9db4c8', snow: 1 },
    grass: { density: 0.04, height: 0.35, a: '#a9a88a', b: '#c4c3ae' },
    flora: [
      { p: 'pineSnow', d: 62, u: [11, 240], s: [0.7, 1.8], cluster: 0.6 },
      { p: 'rockSnow', d: 22, u: [8, 130], s: [0.5, 2.8] },
      { p: 'ice', d: 7, u: [10, 80], s: [0.6, 1.8], cluster: 0.7 },
      { p: 'cabinSnow', d: 0.9, u: [22, 70], align: 'road' },
      { p: 'snowman', d: 0.9, u: [8, 20], align: 'road' },
      { p: 'snowPole', d: 5, u: [5.9, 5.9], align: 'along', every: 40 },
    ],
    weather: { clear: 2.5, cloudy: 2, snow: 5, fog: 1 }, ambient: 'flakes', ambientColor: '#ffffff',
    sound: 'arctic', rail: 0.45, bridge: 0.35, tunnel: 0.3,
  },

  megacity: {
    id: 'megacity', names: ['Мегаполис «Полночь»', 'Город, который не спит', 'Проспект огней'], tagline: 'Миллион окон, и ни одно пока не твоё',
    map: '#3d4f8f',
    ground: { a: '#3a3d44', b: '#4a4d55', rock: '#33363c', shoulder: '#6a6d72', bump: 0.15 },
    sky: { zenith: '#2f5f9c', horizon: '#c0cbd6', fog: '#a7b3c0', haze: 1, clouds: 0.4 },
    road: { surface: 'asphalt', half: 7.8, tone: '#3b3d41', lines: 1 },
    curve: 0.55, hill: 5, base: 26,
    horizon: { height: 420, shape: 0.3, city: 1, color: '#4f5a70', snow: 0 },
    grass: { density: 0, height: 0.3, a: '#4b6a35', b: '#6a8a45' },
    flora: [
      { p: 'tower', d: 7, u: [34, 60], s: [0.8, 1.6], align: 'along' },
      { p: 'towerStep', d: 6, u: [62, 150], s: [1, 2.1], align: 'along' },
      { p: 'towerRound', d: 1.6, u: [80, 190], s: [1, 1.9], align: 'along' },
      { p: 'block', d: 11, u: [23, 26], align: 'along', every: 22 },
      { p: 'lampCity', d: 8, u: [9.6, 9.6], align: 'road', every: 32 },
      { p: 'streetTree', d: 12, u: [12, 12.4], every: 16, s: [0.8, 1.1] },
      { p: 'billboard', d: 1.4, u: [16, 17], align: 'along' },
      { p: 'parked', d: 9, u: [9.7, 9.8], align: 'along', every: 8, chance: 0.42, tint: ['#c8452f', '#e8e6df', '#2f5fa8', '#30343a', '#d9a62a'] },
      { p: 'hydrant', d: 2, u: [11, 11.2] },
    ],
    weather: { clear: 4, cloudy: 2, rain: 3, storm: 0.8 }, ambient: 'none', ambientColor: '#ffffff', hour: 23.2,
    sound: 'city', rail: 0, bridge: 0.3, tunnel: 0.3,
  },

  coast: {
    id: 'coast', names: ['Лазурный берег', 'Солёный ветер', 'Дорога к маяку'], tagline: 'Окна вниз, музыку громче',
    map: '#2fa7c4',
    ground: { a: '#8fa84c', b: '#c9b877', rock: '#c9b795', shoulder: '#d9c594', bump: 0.45 },
    sky: { zenith: '#2580cc', horizon: '#cfeaf0', fog: '#c6e2e8', haze: 0.65, clouds: 0.35 },
    road: { surface: 'asphalt', half: 4.6, tone: '#6a6a68', lines: 1 },
    curve: 1.2, hill: 4, base: 13,
    horizon: { height: 120, shape: 0.4, city: 0, color: '#7fa6b5', snow: 0 },
    grass: { density: 0.45, height: 0.5, a: '#8ba544', b: '#cfc27a' },
    flora: [
      { p: 'palm', d: 15, u: [8, 34], s: [0.8, 1.35] },
      { p: 'whiteHouse', d: 3.6, u: [34, 130], side: 1, align: 'road', tint: ['#ffffff', '#fff1dc', '#ffe3d2'] },
      { p: 'cypress', d: 12, u: [16, 110], side: 1, s: [0.7, 1.3], cluster: 0.6 },
      { p: 'bush', d: 18, u: [8, 60], side: 1, s: [0.6, 1.2] },
      { p: 'umbrella', d: 9, u: [30, 44], side: -1, tint: ['#ff6f5e', '#ffd35e', '#5ec8e8', '#ffffff'], cluster: 0.7 },
      { p: 'sailboat', d: 1.7, u: [110, 380], side: -1, water: true, s: [0.9, 1.6] },
      { p: 'rock', d: 13, u: [14, 62], side: -1, s: [0.6, 2.5], tint: ['#f0dfc0', '#d9c8a8'] },
      { p: 'lighthouse', d: 0.18, u: [52, 60], side: -1, sink: 1 },
      { p: 'flowers', d: 16, u: [6, 22], tint: ['#ff7fa8', '#ffffff', '#c58aff'], cluster: 0.8 },
    ],
    weather: { clear: 7, cloudy: 2, rain: 0.8, storm: 0.5 }, ambient: 'none', ambientColor: '#ffffff',
    sound: 'ocean', rail: 0.6, bridge: 0.3, tunnel: 0.12,
  },

  autumn: {
    id: 'autumn', names: ['Осенний лес', 'Золотая чаща', 'Дорога листопада'], tagline: 'Листья летят навстречу',
    map: '#c96a24',
    ground: { a: '#a37a35', b: '#b9652a', rock: '#80786a', shoulder: '#8f7448', bump: 0.7 },
    sky: { zenith: '#4f86b8', horizon: '#f0dcb8', fog: '#e2cba2', haze: 1.15, clouds: 0.4 },
    road: { surface: 'asphalt', half: 4.3, tone: '#57544f', lines: 0.85 },
    curve: 1.2, hill: 11, base: 27,
    horizon: { height: 170, shape: 0.25, city: 0, color: '#b0764a', snow: 0 },
    grass: { density: 0.7, height: 0.5, a: '#b08a3a', b: '#c9a24a' },
    flora: [
      { p: 'maple', d: 58, u: [11, 200], s: [0.75, 1.5], tint: ['#ff7a2f', '#e8481f', '#ffb52e', '#ffd34a', '#c93a1e'], cluster: 0.25 },
      { p: 'birch', d: 18, u: [10, 140], s: [0.8, 1.4], tint: ['#ffd23f', '#ffb92e'] },
      { p: 'bush', d: 16, u: [8, 60], tint: ['#ff9a4a', '#ffcf5a', '#d96a3a'], s: [0.6, 1.2] },
      { p: 'mushroom', d: 10, u: [6, 26], s: [0.7, 1.6], cluster: 0.8 },
      { p: 'rock', d: 9, u: [8, 60], s: [0.4, 1.6] },
      { p: 'log', d: 3, u: [9, 40] },
      { p: 'fence', d: 25, u: [10, 10.3], align: 'along', side: -1, every: 4 },
      { p: 'chalet', d: 0.8, u: [24, 70], align: 'road' },
    ],
    weather: { clear: 5, cloudy: 3, rain: 2, fog: 1.6 }, ambient: 'leaves', ambientColor: '#ff9a3c',
    sound: 'forest', rail: 0.2, bridge: 0.35, tunnel: 0.08,
  },

  industrial: {
    id: 'industrial', names: ['Завод «Гигант»', 'Ржавый пояс', 'Портовый район'], tagline: 'Трубы дымят, смена не заканчивается',
    map: '#8a6b52',
    ground: { a: '#6a6350', b: '#7b6f54', rock: '#6d675d', shoulder: '#77716a', bump: 0.6 },
    sky: { zenith: '#6d8494', horizon: '#d8cbb2', fog: '#bcae96', haze: 1.55, clouds: 0.75 },
    road: { surface: 'asphalt', half: 5.4, tone: '#4e4d4b', lines: 0.7 },
    curve: 0.6, hill: 4, base: 24,
    horizon: { height: 220, shape: 0.2, city: 0.55, color: '#8b8478', snow: 0 },
    grass: { density: 0.22, height: 0.45, a: '#7e7b46', b: '#a0915a' },
    flora: [
      { p: 'chimney', d: 2.4, u: [60, 190], s: [0.9, 1.6] },
      { p: 'cooling', d: 0.5, u: [120, 240], s: [0.9, 1.3] },
      { p: 'tank', d: 3.4, u: [28, 90], s: [0.8, 1.4], tint: ['#ffffff', '#e3d3bb', '#d8e0e2'] },
      { p: 'containers', d: 5.5, u: [17, 46], align: 'along' },
      { p: 'factory', d: 2, u: [48, 110], align: 'along' },
      { p: 'crane', d: 0.7, u: [40, 100], align: 'random' },
      { p: 'pipes', d: 16, u: [14, 14], align: 'along', side: -1, every: 12 },
      { p: 'lampCity', d: 5, u: [7.2, 7.2], align: 'road', every: 32 },
      { p: 'barrels', d: 5, u: [8.5, 24] },
      { p: 'dryBush', d: 14, u: [8, 60] },
    ],
    weather: { clear: 2, cloudy: 4, rain: 2.5, fog: 1.4, storm: 0.6 }, ambient: 'embers', ambientColor: '#ffb36a',
    sound: 'factory', rail: 0.35, bridge: 0.35, tunnel: 0.12,
  },

  future: {
    id: 'future', names: ['Город 2199', 'Белые шпили', 'Станция «Рассвет»'], tagline: 'Дороги светятся, деревья растут на крышах',
    map: '#3fc7bd',
    ground: { a: '#7fa58c', b: '#a9bfae', rock: '#c9d2d6', shoulder: '#dfe6e8', bump: 0.15 },
    sky: { zenith: '#3f79a8', horizon: '#ffd9b8', fog: '#e8cdb8', haze: 0.9, clouds: 0.35 },
    road: { surface: 'glow', half: 6.4, tone: '#2c3a42', lines: 1 },
    curve: 0.95, hill: 8, base: 30,
    horizon: { height: 520, shape: 0.6, city: 0.9, color: '#9fb4bd', snow: 0 },
    grass: { density: 0.55, height: 0.35, a: '#5f9f6a', b: '#a0c98a' },
    flora: [
      { p: 'futSpire', d: 2.6, u: [60, 220], s: [0.8, 1.8] },
      { p: 'futTower', d: 3.4, u: [36, 170], s: [0.8, 1.6], align: 'random' },
      { p: 'futDome', d: 1.6, u: [34, 90], s: [0.7, 1.3] },
      { p: 'streetTree', d: 20, u: [10, 60], s: [0.8, 1.4], cluster: 0.5 },
      { p: 'lampFuture', d: 8, u: [8, 8], align: 'road', every: 32 },
      { p: 'futRing', d: 0.7, u: [0, 0], align: 'along', every: 160 },
      { p: 'hover', d: 2.2, u: [22, 60], align: 'along', sink: -14, tint: ['#ffffff', '#ffd9c2', '#c7f4ee'] },
    ],
    weather: { clear: 6, cloudy: 2, rain: 1 }, ambient: 'fireflies', ambientColor: '#7dffe9', hour: 19.1,
    sound: 'future', rail: 0, bridge: 0.45, tunnel: 0.25,
  },

  canyon: {
    id: 'canyon', names: ['Большой каньон', 'Ущелье эха', 'Медные стены'], tagline: 'Стены растут, небо сужается',
    map: '#b5522d',
    ground: { a: '#c67440', b: '#b05a32', rock: '#a34a2a', shoulder: '#bf7a4c', bump: 0.8 },
    sky: { zenith: '#3a7fb8', horizon: '#f6d8b2', fog: '#e9bf93', haze: 0.95, clouds: 0.2 },
    road: { surface: 'asphalt', half: 4.3, tone: '#665650', lines: 0.8 },
    curve: 1.45, hill: 12, base: 34,
    horizon: { height: 300, shape: 0.5, city: 0, color: '#a85a3a', snow: 0 },
    grass: { density: 0.09, height: 0.45, a: '#a8904a', b: '#c4a65c' },
    flora: [
      { p: 'boulder', d: 9, u: [9, 40], s: [0.4, 1.4], tint: ['#e08a58', '#c96f42'], sink: 0.3 },
      { p: 'rock', d: 30, u: [7, 60], s: [0.4, 2], tint: ['#e59a6a', '#cf7a4c'] },
      { p: 'deadTree', d: 6, u: [8, 40], s: [0.7, 1.3] },
      { p: 'dryBush', d: 26, u: [6, 50] },
      { p: 'cactus', d: 6, u: [9, 44], s: [0.6, 1.2] },
      { p: 'archRock', d: 0.45, u: [0, 0], align: 'along', every: 220 },
    ],
    weather: { clear: 7, cloudy: 1.5, sandstorm: 1, storm: 0.6 }, ambient: 'dust', ambientColor: '#f0b27c',
    sound: 'canyon', rail: 0.5, bridge: 0.5, tunnel: 0.35,
  },

  village: {
    id: 'village', names: ['Старая Европа', 'Лавандовые поля', 'Винная дорога'], tagline: 'Брусчатка, черепица и колокола',
    map: '#a48bd0',
    ground: { a: '#87a04a', b: '#b3ab5c', rock: '#a89c86', shoulder: '#b5a27c', bump: 0.45 },
    sky: { zenith: '#4a8ac6', horizon: '#f3e2cc', fog: '#e4d6c2', haze: 0.85, clouds: 0.4 },
    road: { surface: 'cobble', half: 4.2, tone: '#8b8178', lines: 0 },
    curve: 1.1, hill: 8, base: 26,
    horizon: { height: 210, shape: 0.35, city: 0, color: '#8d9a86', snow: 0 },
    grass: { density: 0.6, height: 0.45, a: '#7f9f44', b: '#bdb45c' },
    flora: [
      { p: 'houseTimber', d: 7, u: [15, 34], align: 'road', tint: ['#ffffff', '#fff0d2', '#ffe2c4', '#e8f0e0'], cluster: 0.8 },
      { p: 'lavender', d: 62, u: [22, 90], align: 'along', side: -1 },
      { p: 'vine', d: 30, u: [60, 130], align: 'along', side: -1 },
      { p: 'cypress', d: 18, u: [9, 100], s: [0.8, 1.4], cluster: 0.4 },
      { p: 'oak', d: 6, u: [18, 120], s: [0.7, 1.2] },
      { p: 'church', d: 0.35, u: [48, 90], align: 'road' },
      { p: 'stoneWall', d: 20, u: [7.4, 7.5], align: 'along', every: 6 },
      { p: 'lampOld', d: 6, u: [6.2, 6.2], align: 'road', every: 32 },
      { p: 'well', d: 0.6, u: [12, 16] },
      { p: 'flowers', d: 20, u: [6, 20], tint: ['#ff7f7f', '#ffffff', '#ffd76a'], cluster: 0.7 },
    ],
    weather: { clear: 6, cloudy: 2.5, rain: 1.4 }, ambient: 'petals', ambientColor: '#d9c4ff',
    sound: 'village', rail: 0, bridge: 0.35, tunnel: 0.05,
  },

  home: {
    id: 'home', names: ['Родная улица'], tagline: 'Последние метры. Дома уже горит свет',
    map: '#f2b84b',
    ground: { a: '#6c9540', b: '#8fa84a', rock: '#8f8a72', shoulder: '#a59a7a', bump: 0.35 },
    sky: { zenith: '#3f6ea8', horizon: '#ffd9ae', fog: '#ecc9a4', haze: 0.8, clouds: 0.35 },
    road: { surface: 'asphalt', half: 4.4, tone: '#55565a', lines: 1 },
    curve: 0.5, hill: 4, base: 26,
    horizon: { height: 140, shape: 0.2, city: 0, color: '#7f8f78', snow: 0 },
    grass: { density: 0.9, height: 0.3, a: '#6f9f3c', b: '#9db54e' },
    flora: [
      { p: 'familyHouse', d: 6.4, u: [24, 25], align: 'road', every: 32, tint: ['#ffffff', '#ffe9cf', '#dfe9f2', '#f6d8d0', '#e6efd8'] },
      { p: 'picket', d: 50, u: [10.5, 10.6], align: 'along', every: 4 },
      { p: 'oak', d: 12, u: [14, 120], s: [0.8, 1.4] },
      { p: 'streetTree', d: 9, u: [8.2, 8.4], every: 22, s: [0.9, 1.2] },
      { p: 'lampOld', d: 6, u: [6.6, 6.6], align: 'road', every: 32 },
      { p: 'mailbox', d: 5, u: [7, 7.1], align: 'road', every: 32 },
      { p: 'bush', d: 24, u: [12, 40], s: [0.5, 1] },
      { p: 'flowers', d: 34, u: [9, 20], tint: ['#ff7f7f', '#ffffff', '#ffd76a', '#c7a2ff'], cluster: 0.6 },
    ],
    weather: { clear: 1 }, ambient: 'fireflies', ambientColor: '#ffe28a', hour: 19.6,
    sound: 'home', rail: 0, bridge: 0, tunnel: 0,
  },

  moon: {
    id: 'moon', names: ['Обратная сторона Луны'], tagline: 'Секретная локация. Гравитация — одна шестая',
    map: '#b9bcc6',
    ground: { a: '#8d8e94', b: '#6b6c73', rock: '#55565d', shoulder: '#7c7d84', bump: 1 },
    sky: { zenith: '#05060c', horizon: '#12141f', fog: '#14161f', haze: 0.35, clouds: 0 }, space: 1,
    road: { surface: 'glow', half: 5, tone: '#2b2d33', lines: 1 },
    curve: 1, hill: 14, base: 34,
    horizon: { height: 260, shape: 0.8, city: 0, color: '#43444b', snow: 0 },
    grass: { density: 0, height: 0.3, a: '#888888', b: '#888888' },
    flora: [
      { p: 'crater', d: 7, u: [20, 160], s: [0.6, 2.4] },
      { p: 'boulder', d: 14, u: [9, 140], s: [0.3, 1.6], tint: ['#9b9ca3', '#7d7e86'], sink: 0.3 },
      { p: 'rock', d: 30, u: [7, 80], s: [0.4, 1.8], tint: ['#a3a4ab'] },
      { p: 'lander', d: 0.6, u: [24, 60] },
      { p: 'moonDome', d: 1.4, u: [30, 90], s: [0.7, 1.4] },
      { p: 'flag', d: 0.7, u: [10, 24] },
    ],
    weather: { clear: 1 }, ambient: 'dust', ambientColor: '#c9ccd8',
    sound: 'space', rail: 0, bridge: 0, tunnel: 0, secret: true,
  },

  candy: {
    id: 'candy', names: ['Карамельная страна'], tagline: 'Секретная локация. Стоматолог в отпуске',
    map: '#ff8fb8',
    ground: { a: '#e88fb0', b: '#8fcdb2', rock: '#8a5a3c', shoulder: '#f2d9b8', bump: 0.25 },
    sky: { zenith: '#4aa3d8', horizon: '#ffc4d8', fog: '#f7b9d0', haze: 0.6, clouds: 0.5 },
    road: { surface: 'asphalt', half: 4.8, tone: '#6b4030', lines: 1 },
    curve: 1.1, hill: 14, base: 28,
    horizon: { height: 260, shape: 0.15, city: 0, color: '#f7a7c4', snow: 0.8 },
    grass: { density: 0.5, height: 0.35, a: '#a5e0b8', b: '#f7c6da' },
    flora: [
      { p: 'lollipop', d: 26, u: [9, 120], s: [0.7, 1.8], tint: ['#ff5f8f', '#ffd24a', '#6ad0e8', '#9be07a', '#c88aff'] },
      { p: 'candyCane', d: 14, u: [7, 60], s: [0.8, 1.6] },
      { p: 'donut', d: 4, u: [16, 90], s: [0.8, 2], tint: ['#ff9ac0', '#8a5a3c', '#fff0c9'] },
      { p: 'cupcake', d: 6, u: [14, 100], s: [0.8, 2.2] },
      { p: 'gingerHouse', d: 1.6, u: [24, 60], align: 'road' },
      { p: 'gumdrop', d: 26, u: [7, 60], s: [0.5, 1.6], tint: ['#ff5f7a', '#ffc53f', '#5ed08a', '#5ab8ff', '#b78aff'] },
    ],
    weather: { clear: 1 }, ambient: 'petals', ambientColor: '#ff9ac0', hour: 13,
    sound: 'candy', rail: 0, bridge: 0, tunnel: 0, secret: true,
  },

  underwater: {
    id: 'underwater', names: ['Подводная трасса'], tagline: 'Секретная локация. Окна не открывать',
    map: '#1f6f8f',
    ground: { a: '#5f9a8c', b: '#c2b585', rock: '#3f6a72', shoulder: '#9aa88a', bump: 0.6 },
    sky: { zenith: '#2f9fc0', horizon: '#12607c', fog: '#125f7a', haze: 3.1, clouds: 0 },
    road: { surface: 'glow', half: 5, tone: '#23424c', lines: 1 },
    curve: 1.1, hill: 9, base: 30,
    horizon: { height: 260, shape: 0.6, city: 0, color: '#1a6a82', snow: 0 },
    grass: { density: 0.8, height: 1.3, a: '#2f8f6a', b: '#8fae4a' },
    flora: [
      { p: 'kelp', d: 46, u: [8, 110], s: [0.7, 1.7], cluster: 0.6 },
      { p: 'coral', d: 34, u: [7, 70], s: [0.6, 1.8], tint: ['#ff7f6a', '#ffb04a', '#ff6fb0', '#c48aff', '#ffe08a'] },
      { p: 'coralFan', d: 22, u: [7, 60], s: [0.7, 1.7], tint: ['#ff5f8a', '#ffa24a', '#a96aff'] },
      { p: 'boulder', d: 8, u: [12, 110], s: [0.5, 2], tint: ['#6fa0a0'], sink: 0.3 },
      { p: 'fish', d: 22, u: [9, 70], sink: -7, align: 'along', tint: ['#ffb02e', '#ff6a4a', '#7fe0ff', '#ffe26a'], cluster: 0.7 },
      { p: 'glassRib', d: 10, u: [0, 0], align: 'along', every: 10 },
    ],
    weather: { clear: 1 }, ambient: 'bubbles', ambientColor: '#c9f6ff', hour: 12,
    sound: 'deep', rail: 0, bridge: 0, tunnel: 0, secret: true,
  },
};

export const SECRET_BIOMES: BiomeId[] = ['moon', 'candy', 'underwater'];
export const ROUTE_BIOMES: BiomeId[] = [
  'countryside', 'autumn', 'village', 'mountains', 'snow', 'canyon', 'desert', 'industrial', 'megacity', 'coast', 'jungle', 'future',
];
