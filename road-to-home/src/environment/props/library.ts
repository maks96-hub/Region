import type * as THREE from 'three';
import { rng } from '../../core/math';
import { foliageMat, glossMat, solidMat, spinMat, towerMat } from '../../engine/materials';
import { LEAF } from '../../engine/textures';
import { GeoBuilder } from './GeoBuilder';
import { NATURE } from './nature';
import { BUILDINGS } from './buildings';
import { WONDERS } from './wonders';

export interface PropDef {
  mat: 'foliage' | 'solid' | 'gloss' | 'spin' | 'tower';
  /** Отбрасывает тень */
  shadow?: boolean;
  /** Мелочь, которую вдали не рисуем совсем */
  small?: boolean;
  build: (g: GeoBuilder, lod: 0 | 1, r: () => number) => void;
}

const DEFS: Record<string, PropDef> = { ...NATURE, ...BUILDINGS, ...WONDERS };
const MATS = { foliage: foliageMat, solid: solidMat, gloss: glossMat, spin: spinMat, tower: towerMat };

export interface PropModel { id: string; near: THREE.BufferGeometry; far: THREE.BufferGeometry; mat: THREE.Material; shadow: boolean; small: boolean; tris: number }
const cache = new Map<string, PropModel>();

/** Модель строится один раз при первом появлении и дальше переиспользуется всеми чанками */
export function getProp(id: string): PropModel {
  let m = cache.get(id);
  if (m) return m;
  const d = DEFS[id];
  if (!d) throw new Error(`Нет модели «${id}»`);
  const seed = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7);
  const make = (lod: 0 | 1) => { const g = new GeoBuilder(); d.build(g, lod, rng(seed)); return g.build(); };
  const near = make(0);
  m = { id, near, far: make(1), mat: MATS[d.mat], shadow: d.shadow ?? true, small: d.small ?? false, tris: near.attributes.position.count / 3 };
  cache.set(id, m);
  return m;
}
export const propIds = () => Object.keys(DEFS);
export { LEAF };
