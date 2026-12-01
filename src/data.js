import { t } from './i18n.js';

// Планировки, квартиры и параметры дома.
// Координаты планировок — в метрах. Ось X — вдоль фасада, ось Z — от коридора (z=0)
// к уличному фасаду (z=D). Балкон всегда за фасадом (z > D).
//
// openings: проёмы на линиях стен.
//   axis 'x' — стена по линии x = at, проём по z от from до to
//   axis 'z' — стена по линии z = at, проём по x от from до to
//   type: door | arch | entrance | balconyDoor | window
//   swing: в какую сторону открыта дверь ('+' — в сторону большей координаты)
//
// furniture: [тип, x, z, поворот(градусы), параметры]
//   поворот 0 — «лицом» к +Z, 90 — к +X, -90 — к -X, 180 — к -Z

export const BUILDING = {
  floors: 10,
  groundHeight: 4.2,
  floorHeight: 3.1,
  ceiling: 2.7,
  width: 18.8,
  depth: 18.8,
  corridor: 1.2, // половина ширины центрального коридора
  name: 'Altair Residence',
  short: 'ALTAIR',
  get address() {
    return t('address');
  },
  get delivery() {
    return t('delivery');
  },
};

export const ROOM_TYPES = {
  hall: { wall: '#e6e0d6', floor: 'parquetDark' },
  bath: { wall: '#dce6ea', floor: 'tiles' },
  toilet: { wall: '#e2e8ea', floor: 'tiles' },
  wc: { wall: '#dce6ea', floor: 'tiles' },
  kitchen: { wall: '#efe8dc', floor: 'kitchenTiles' },
  living: { wall: '#e9e1d4', floor: 'parquet' },
  bedroom: { wall: '#dfe4ea', floor: 'parquet' },
  kids: { wall: '#e3eedc', floor: 'parquet' },
  room: { wall: '#e9e2d6', floor: 'parquet' },
  studio: { wall: '#ece5da', floor: 'parquet' },
  pantry: { wall: '#e4e0d8', floor: 'parquetDark' },
  balcony: { wall: '#d9d4cb', floor: 'deck' },
};

const LIVING_TYPES = new Set(['living', 'bedroom', 'kids', 'room', 'studio']);

export const LAYOUTS = {
  st: {
    id: 'st',
    rooms: 0,
    W: 5.8,
    D: 8.2,
    rooms_: [
      { id: 'wc', type: 'wc', rect: [0, 0, 2.2, 2.6], look: [0, -1] },
      { id: 'hall', type: 'hall', rect: [2.2, 0, 5.8, 2.6], look: [-1, 0] },
      { id: 'studio', type: 'studio', rect: [0, 2.6, 5.8, 8.2] },
      { id: 'balcony', type: 'balcony', rect: [0, 8.2, 5.8, 9.4] },
    ],
    openings: [
      { type: 'entrance', axis: 'z', at: 0, from: 4.3, to: 5.2 },
      { type: 'door', axis: 'x', at: 2.2, from: 0.9, to: 1.65, swing: '+' },
      { type: 'arch', axis: 'z', at: 2.6, from: 3.0, to: 4.0 },
      { type: 'balconyDoor', axis: 'z', at: 8.2, from: 0.4, to: 1.2, swing: '-' },
      { type: 'window', axis: 'z', at: 8.2, from: 1.6, to: 5.0 },
    ],
    furniture: [
      ['bathtub', 0.95, 0.48, 0, { len: 1.6 }],
      ['toilet', 0.43, 1.95, 90],
      ['vanity', 1.55, 2.25, 180, { w: 0.6 }],
      ['wardrobe', 5.2, 1.55, -90, { w: 1.3 }],
      ['coatHooks', 3.2, 0.06, 0],
      ['shoes', 3.2, 0.4, 0],
      ['umbrella', 2.45, 0.3, 0],
      ['mirror', 4.8, 2.54, 180],
      ['bench', 3.2, 2.25, 180, { w: 0.9 }],
      ['towelRail', 2.14, 0.45, -90],
      ['rug', 4.0, 1.4, 0, { w: 1.4, d: 0.8, color: '#7d6a58' }],
      ['fridge', 0.45, 3.05, 90],
      ['kitchen', 0.42, 4.8, 90, { len: 2.6 }],
      ['diningTable', 1.95, 5.3, 0, { w: 0.8, d: 0.8, chairs: 2, round: true }],
      ['sofa', 5.05, 4.3, -90, { w: 1.9, color: '#5f7d8c' }],
      ['coffeeTable', 4.1, 4.3, 0],
      ['rug', 4.25, 4.3, 0, { w: 1.6, d: 2.0, color: '#c9b79c' }],
      ['bed', 4.5, 7.0, -90, { w: 1.6 }],
      ['nightstand', 5.3, 7.95, -90],
      ['floorLamp', 5.3, 2.95, 0],
      ['plant', 0.45, 7.75, 0],
      ['balconySet', 3.8, 8.8, 0],
      ['plant', 5.4, 9.05, 0, { small: true }],
      ['art', 5.74, 4.3, -90, { w: 1.0, h: 0.7, y: 1.5, v: 2 }],
      ['art', 5.74, 7.0, -90, { w: 0.9, h: 0.6, y: 1.68, v: 4 }],
      ['clock', 1.6, 2.66, 0],
      ['wallShelf', 4.9, 2.66, 0, { y: 1.6 }],
      ['slippers', 3.15, 7.2, -90],
    ],
  },

  k1: {
    id: 'k1',
    rooms: 1,
    W: 6.6,
    D: 8.2,
    rooms_: [
      { id: 'bath', type: 'wc', rect: [0, 0, 2.0, 2.4], look: [0, -1] },
      { id: 'hall', type: 'hall', rect: [2.0, 0, 6.6, 2.4], look: [1, 0] },
      { id: 'kitchen', type: 'kitchen', rect: [0, 2.4, 2.9, 8.2] },
      { id: 'room', type: 'room', rect: [2.9, 2.4, 6.6, 8.2] },
      { id: 'balcony', type: 'balcony', rect: [2.9, 8.2, 6.6, 9.4] },
    ],
    openings: [
      { type: 'entrance', axis: 'z', at: 0, from: 4.8, to: 5.7 },
      { type: 'door', axis: 'x', at: 2.0, from: 0.8, to: 1.55, swing: '+' },
      { type: 'door', axis: 'z', at: 2.4, from: 2.08, to: 2.82, swing: '+' },
      { type: 'door', axis: 'z', at: 2.4, from: 4.2, to: 5.0, swing: '+' },
      { type: 'balconyDoor', axis: 'z', at: 8.2, from: 3.1, to: 3.9, swing: '-' },
      { type: 'window', axis: 'z', at: 8.2, from: 4.3, to: 6.2 },
      { type: 'window', axis: 'z', at: 8.2, from: 0.7, to: 2.2 },
      { type: 'window', axis: 'x', at: 6.6, from: 5.4, to: 6.9 },
    ],
    furniture: [
      ['shower', 0.55, 0.55, 0],
      ['toilet', 0.43, 1.8, 90],
      ['vanity', 1.45, 2.12, 180, { w: 0.6 }],
      ['washer', 1.55, 0.43, 0],
      ['wardrobe', 6.2, 1.3, -90, { w: 1.6 }],
      ['bench', 3.0, 0.3, 0, { w: 1.0 }],
      ['coatHooks', 3.0, 0.06, 0],
      ['shoes', 3.95, 0.35, 0],
      ['umbrella', 4.45, 0.25, 0],
      ['mirror', 3.5, 2.34, 180],
      ['rug', 4.2, 1.2, 0, { w: 1.6, d: 0.9, color: '#6f6255' }],
      ['fridge', 0.43, 2.85, 90],
      ['kitchen', 0.42, 4.7, 90, { len: 3.0 }],
      ['diningTable', 1.9, 6.6, 0, { w: 0.9, d: 0.9, chairs: 3 }],
      ['plant', 2.5, 7.75, 0],
      ['bed', 5.5, 4.0, -90, { w: 1.6 }],
      ['nightstand', 6.25, 2.95, -90],
      ['nightstand', 6.25, 5.05, -90],
      ['wardrobe', 3.55, 2.82, 0, { w: 1.0 }],
      ['desk', 3.32, 6.0, 90, { w: 1.2 }],
      ['armchair', 5.9, 7.35, 200],
      ['rug', 5.0, 4.0, 0, { w: 2.2, d: 2.4, color: '#b9a48a' }],
      ['tvWall', 3.0, 4.0, 90, { w: 1.0 }],
      ['balconySet', 5.3, 8.8, 0],
      ['plant', 6.3, 9.1, 0, { small: true }],
      ['clock', 2.84, 4.5, -90],
      ['art', 2.84, 6.6, -90, { w: 0.5, h: 0.6, y: 1.5, v: 1 }],
      ['art', 6.54, 4.0, -90, { w: 1.0, h: 0.7, y: 1.68, v: 0 }],
      ['wallShelf', 2.96, 6.0, 90, { y: 1.55 }],
      ['slippers', 4.25, 3.6, 90],
      ['sideTable', 5.3, 7.75, 0],
    ],
  },

  k2: {
    id: 'k2',
    rooms: 2,
    W: 9.6,
    D: 8.2,
    rooms_: [
      { id: 'bath', type: 'bath', rect: [0, 0, 2.4, 2.6], look: [0, -1] },
      { id: 'hall', type: 'hall', rect: [2.4, 0, 8.0, 2.6], look: [-1, 0] },
      { id: 'toilet', type: 'toilet', rect: [8.0, 0, 9.6, 2.6], look: [0, -1] },
      { id: 'bedroom', type: 'bedroom', rect: [0, 2.6, 3.6, 8.2], look: [-1, 0.3] },
      { id: 'living', type: 'living', rect: [3.6, 2.6, 7.0, 8.2] },
      { id: 'kitchen', type: 'kitchen', rect: [7.0, 2.6, 9.6, 8.2] },
      { id: 'balcony', type: 'balcony', rect: [3.6, 8.2, 9.6, 9.6] },
    ],
    openings: [
      { type: 'entrance', axis: 'z', at: 0, from: 4.6, to: 5.5 },
      { type: 'door', axis: 'x', at: 2.4, from: 0.9, to: 1.65, swing: '+' },
      { type: 'door', axis: 'x', at: 8.0, from: 0.9, to: 1.6, swing: '-' },
      { type: 'door', axis: 'z', at: 2.6, from: 2.6, to: 3.4, swing: '+' },
      { type: 'door', axis: 'z', at: 2.6, from: 4.8, to: 5.7, swing: '+' },
      { type: 'door', axis: 'z', at: 2.6, from: 7.12, to: 7.86, swing: '+' },
      { type: 'arch', axis: 'x', at: 7.0, from: 6.3, to: 7.6 },
      { type: 'balconyDoor', axis: 'z', at: 8.2, from: 3.9, to: 4.7, swing: '-' },
      { type: 'window', axis: 'z', at: 8.2, from: 5.0, to: 6.6 },
      { type: 'window', axis: 'z', at: 8.2, from: 7.6, to: 9.0 },
      { type: 'window', axis: 'z', at: 8.2, from: 1.0, to: 2.6 },
      { type: 'window', axis: 'x', at: 0, from: 6.3, to: 7.6 },
    ],
    furniture: [
      ['bathtub', 0.48, 1.0, 90, { len: 1.7 }],
      ['vanity', 1.5, 2.28, 180, { w: 0.7 }],
      ['washer', 1.95, 0.43, 0],
      ['toilet', 8.8, 0.43, 0],
      ['sinkSmall', 9.32, 1.9, -90],
      ['wardrobe', 3.45, 0.4, 0, { w: 1.8 }],
      ['bench', 6.6, 0.3, 0, { w: 1.0 }],
      ['coatHooks', 6.6, 0.06, 0],
      ['shoes', 7.6, 0.35, 0],
      ['umbrella', 5.85, 0.25, 0],
      ['mirror', 6.6, 2.54, 180],
      ['console', 6.6, 2.38, 180],
      ['towelRail', 2.34, 2.2, -90],
      ['art', 9.54, 0.6, -90, { w: 0.35, h: 0.45, y: 1.5, v: 5 }],
      ['rug', 5.2, 1.3, 0, { w: 2.2, d: 1.0, color: '#6f6255' }],
      ['bed', 1.1, 5.0, 90, { w: 1.6 }],
      ['nightstand', 0.35, 3.95, 90],
      ['nightstand', 0.35, 6.05, 90],
      ['wardrobe', 1.2, 3.0, 0, { w: 2.0 }],
      ['dresser', 3.25, 5.6, -90, { w: 1.0 }],
      ['rug', 1.6, 5.0, 0, { w: 2.4, d: 2.2, color: '#aab4bf' }],
      ['plant', 3.2, 7.8, 0],
      ['sofa', 4.15, 5.2, 90, { w: 2.2, color: '#8a6f5c' }],
      ['coffeeTable', 5.15, 5.2, 0],
      ['rug', 5.25, 5.2, 0, { w: 2.0, d: 2.4, color: '#c8b89d' }],
      ['tvUnit', 6.72, 5.2, -90, { w: 1.6 }],
      ['armchair', 6.2, 3.45, -140],
      ['floorLamp', 3.95, 3.15, 0],
      ['plant', 6.6, 7.85, 0],
      ['fridge', 9.17, 3.05, -90],
      ['kitchen', 9.18, 4.95, -90, { len: 3.0 }],
      ['diningTable', 8.1, 6.95, 0, { w: 0.8, d: 1.2, chairs: 4 }],
      ['balconySet', 6.4, 8.9, 0],
      ['plant', 9.3, 9.3, 0, { small: true }],
      ['dryer', 8.2, 9.2, 0],
      ['art', 0.06, 5.0, 90, { w: 1.2, h: 0.7, y: 1.68, v: 3 }],
      ['slippers', 2.35, 4.6, 90],
      ['art', 3.66, 5.2, 90, { w: 1.3, h: 0.8, y: 1.55, v: 2 }],
      ['sideTable', 4.0, 6.75, 0],
      ['wallShelf', 6.94, 5.2, -90, { y: 2.0, w: 1.0 }],
      ['clock', 7.06, 4.2, 90],
      ['art', 7.06, 5.3, 90, { w: 0.45, h: 0.55, y: 1.5, v: 4 }],
    ],
  },

  k3: {
    id: 'k3',
    rooms: 3,
    W: 13.0,
    D: 8.2,
    rooms_: [
      { id: 'bath', type: 'bath', rect: [0, 0, 2.4, 2.6], look: [0, -1] },
      { id: 'hall', type: 'hall', rect: [2.4, 0, 10.6, 2.6], look: [1, 0] },
      { id: 'toilet', type: 'toilet', rect: [10.6, 0, 12.0, 2.6], look: [0, -1] },
      { id: 'pantry', type: 'pantry', rect: [12.0, 0, 13.0, 2.6], look: [1, 0] },
      { id: 'kids', type: 'kids', rect: [0, 2.6, 3.2, 8.2] },
      { id: 'living', type: 'living', rect: [3.2, 2.6, 7.2, 8.2] },
      { id: 'kitchen', type: 'kitchen', rect: [7.2, 2.6, 9.8, 8.2] },
      { id: 'bedroom', type: 'bedroom', rect: [9.8, 2.6, 13.0, 8.2], look: [1, 0.3] },
      { id: 'balcony', type: 'balcony', rect: [3.2, 8.2, 9.8, 9.6] },
    ],
    openings: [
      { type: 'entrance', axis: 'z', at: 0, from: 5.6, to: 6.5 },
      { type: 'door', axis: 'x', at: 2.4, from: 0.9, to: 1.65, swing: '+' },
      { type: 'door', axis: 'x', at: 10.6, from: 0.9, to: 1.6, swing: '-' },
      { type: 'door', axis: 'z', at: 2.6, from: 12.1, to: 12.85, swing: '+' },
      { type: 'door', axis: 'z', at: 2.6, from: 2.45, to: 3.15, swing: '+' },
      { type: 'door', axis: 'z', at: 2.6, from: 4.7, to: 5.7, swing: '+' },
      { type: 'door', axis: 'z', at: 2.6, from: 7.9, to: 8.65, swing: '+' },
      { type: 'door', axis: 'z', at: 2.6, from: 9.85, to: 10.55, swing: '+' },
      { type: 'arch', axis: 'x', at: 7.2, from: 6.4, to: 7.6 },
      { type: 'balconyDoor', axis: 'z', at: 8.2, from: 3.5, to: 4.3, swing: '-' },
      { type: 'window', axis: 'z', at: 8.2, from: 4.7, to: 6.7 },
      { type: 'window', axis: 'z', at: 8.2, from: 7.8, to: 9.2 },
      { type: 'window', axis: 'z', at: 8.2, from: 0.8, to: 2.4 },
      { type: 'window', axis: 'z', at: 8.2, from: 10.6, to: 12.2 },
      { type: 'window', axis: 'x', at: 0, from: 5.4, to: 6.8 },
    ],
    furniture: [
      ['bathtub', 0.48, 1.0, 90, { len: 1.7 }],
      ['vanity', 1.5, 2.28, 180, { w: 0.8 }],
      ['washer', 1.95, 0.43, 0],
      ['toilet', 11.3, 0.43, 0],
      ['sinkSmall', 11.72, 1.9, -90],
      ['shelves', 12.7, 1.3, -90, { w: 2.0 }],
      ['wardrobe', 3.5, 0.4, 0, { w: 2.0 }],
      ['bench', 8.2, 0.3, 0, { w: 1.0 }],
      ['coatHooks', 8.2, 0.06, 0],
      ['shoes', 9.3, 0.35, 0],
      ['umbrella', 5.2, 0.25, 0],
      ['art', 6.1, 2.54, 180, { w: 0.5, h: 0.7, y: 1.5, v: 0 }],
      ['towelRail', 2.34, 2.2, -90],
      ['art', 11.94, 0.6, -90, { w: 0.35, h: 0.45, y: 1.5, v: 1 }],
      ['mirror', 9.25, 2.48, 180],
      ['console', 7.0, 2.35, 180],
      ['rug', 6.5, 1.3, 0, { w: 3.0, d: 1.0, color: '#6f6255' }],
      ['bed', 1.1, 4.0, 90, { w: 0.9, teddy: true }],
      ['art', 0.06, 4.0, 90, { w: 0.6, h: 0.8, y: 1.5, v: 1 }],
      ['wardrobe', 1.1, 3.0, 0, { w: 1.6 }],
      ['desk', 1.6, 7.78, 180, { w: 1.2, kids: true }],
      ['shelves', 2.92, 5.6, -90, { w: 1.2, kids: true }],
      ['rug', 1.6, 5.8, 0, { w: 1.6, d: 1.6, color: '#e7b76a', round: true }],
      ['toys', 2.3, 4.9, 0],
      ['sofa', 3.75, 5.2, 90, { w: 2.4, color: '#4f6b5e' }],
      ['coffeeTable', 4.85, 5.2, 0],
      ['rug', 4.95, 5.2, 0, { w: 2.2, d: 2.6, color: '#d1c1a3' }],
      ['tvUnit', 6.85, 5.0, -90, { w: 1.8 }],
      ['armchair', 6.3, 3.4, -140],
      ['floorLamp', 3.55, 3.15, 0],
      ['bookshelf', 6.45, 2.88, 0, { w: 1.2 }],
      ['plant', 6.75, 7.85, 0],
      ['fridge', 9.37, 3.05, -90],
      ['kitchen', 9.38, 4.95, -90, { len: 3.0 }],
      ['diningTable', 8.3, 6.95, 0, { w: 0.85, d: 1.3, chairs: 4 }],
      ['bed', 11.9, 5.0, -90, { w: 1.8 }],
      ['nightstand', 12.65, 3.82, -90],
      ['nightstand', 12.65, 6.18, -90],
      ['dresser', 10.2, 5.0, 90, { w: 1.2 }],
      ['armchair', 10.4, 7.45, 140],
      ['rug', 11.6, 5.0, 0, { w: 2.6, d: 2.6, color: '#9fa9b5' }],
      ['balconySet', 7.0, 8.9, 0],
      ['plant', 9.5, 9.3, 0, { small: true }],
      ['plant', 5.2, 9.3, 0, { small: true }],
      ['art', 3.26, 5.2, 90, { w: 1.4, h: 0.9, y: 1.55, v: 5 }],
      ['sideTable', 3.6, 6.75, 0],
      ['wallShelf', 7.14, 5.0, -90, { y: 2.0, w: 1.0 }],
      ['clock', 7.26, 4.2, 90],
      ['art', 7.26, 5.4, 90, { w: 0.45, h: 0.55, y: 1.5, v: 3 }],
      ['art', 12.94, 5.0, -90, { w: 1.2, h: 0.7, y: 1.68, v: 2 }],
      ['slippers', 10.75, 4.6, -90],
    ],
  },
};

// Посадка квартир на этаж.
// side 'front' — фасад к парку (z > 0), 'back' — к городу (z < 0).
// x0 — левый край квартиры в координатах дома (для front слева направо,
// для back планировка развёрнута на 180°).
// названия планировок зависят от языка
for (const L of Object.values(LAYOUTS)) {
  Object.defineProperty(L, 'title', { get: () => t(`layout.${L.id}`), enumerable: true });
}

export const SLOTS = [
  { layout: 'k3', side: 'front', x0: -9.4 },
  { layout: 'st', side: 'front', x0: 3.6 },
  { layout: 'k2', side: 'back', x0: -0.2 },
  { layout: 'k1', side: 'back', x0: -9.4 },
];

// цена за м² в евро (рынок Молдовы / Румынии)
const BASE_PRICE = { st: 1450, k1: 1390, k2: 1340, k3: 1290 };

function rand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function rectArea(r) {
  return (r[2] - r[0]) * (r[3] - r[1]);
}

export function layoutStats(layout) {
  let total = 0;
  let living = 0;
  let kitchen = 0;
  let balcony = 0;
  for (const r of layout.rooms_) {
    const a = rectArea(r.rect);
    if (r.type === 'balcony') balcony += a;
    else total += a;
    if (LIVING_TYPES.has(r.type)) living += a;
    if (r.type === 'kitchen') kitchen += a;
  }
  return { total, living, kitchen, balcony };
}

export function buildApartments() {
  const rnd = rand(20271);
  const list = [];
  let n = 1;
  for (let floor = 2; floor <= BUILDING.floors; floor++) {
    SLOTS.forEach((slot, i) => {
      const layout = LAYOUTS[slot.layout];
      const st = layoutStats(layout);
      const r = rnd();
      const status = r < 0.62 ? 'free' : r < 0.8 ? 'reserved' : 'sold';
      const premium = 1 + (floor - 2) * 0.012 + (slot.side === 'front' ? 0.03 : 0);
      const pricePerM = Math.round((BASE_PRICE[slot.layout] * premium) / 10) * 10;
      const area = Math.round((st.total + st.balcony * 0.3) * 10) / 10;
      list.push({
        id: `${floor}-${i}`,
        number: n++,
        floor,
        slot: i,
        side: slot.side,
        x0: slot.x0,
        layout,
        status,
        area,
        living: Math.round(st.living * 10) / 10,
        kitchen: Math.round(st.kitchen * 10) / 10,
        balcony: Math.round(st.balcony * 10) / 10,
        pricePerM,
        price: Math.round((area * pricePerM) / 100) * 100,
        get view() {
          return t(slot.side === 'front' ? 'view.front' : 'view.back');
        },
      });
    });
  }
  return list;
}

export const STATUS = {
  free: { get label() { return t('status.free'); }, color: '#2fbf71' },
  reserved: { get label() { return t('status.reserved'); }, color: '#f0a92b' },
  sold: { get label() { return t('status.sold'); }, color: '#9aa0a6' },
};

export function roomArea(room) {
  return rectArea(room.rect);
}

export function roomName(room) {
  return t(`room.${room.type}`);
}
