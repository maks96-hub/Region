import type { BiomeId } from '../core/types';
import { BIOMES, ROUTE_BIOMES } from './biomes';

export const GOAL = 1_000_000;
/** Последний отрезок пути — родная улица */
export const HOME_LENGTH = 10_000;
/** Длина плавного перехода между локациями, м */
export const BLEND = 1500;

export interface Segment { from: number; to: number; biome: BiomeId; name: string }

/**
 * Маршрут на миллион метров: 36 отрезков, каждый биом встречается трижды,
 * но под разными именами и в разном окружении соседей.
 */
export const ROUTE: Segment[] = (() => {
  const second: BiomeId[] = ['village', 'coast', 'snow', 'autumn', 'industrial', 'countryside', 'canyon', 'jungle', 'mountains', 'megacity', 'desert', 'future'];
  const third: BiomeId[] = ['countryside', 'mountains', 'desert', 'coast', 'megacity', 'snow', 'jungle', 'canyon', 'future', 'industrial', 'autumn', 'village'];
  const order = [...ROUTE_BIOMES, ...second, ...third];
  const span = (GOAL - HOME_LENGTH) / order.length;
  const seen: Partial<Record<BiomeId, number>> = {};
  const list: Segment[] = [];
  let at = 0;
  order.forEach((biome, i) => {
    const n = (seen[biome] = (seen[biome] ?? 0) + 1) - 1;
    // длины слегка гуляют, чтобы смена локаций не была предсказуемой
    const to = i === order.length - 1 ? GOAL - HOME_LENGTH : Math.round((span * (i + 1) + Math.sin(i * 2.3) * span * 0.2) / 10) * 10;
    const names = BIOMES[biome].names;
    list.push({ from: at, to, biome, name: names[n % names.length] });
    at = to;
  });
  // после финиша дорога формально продолжается, чтобы миру было где закончиться
  list.push({ from: at, to: GOAL + 20_000, biome: 'home', name: BIOMES.home.names[0] });
  return list;
})();
