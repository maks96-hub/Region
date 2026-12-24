import type { GameSnapshot } from '../core/types';
import { ROUTE_BIOMES } from './biomes';

export interface Counters { pushes: number; pulls: number; events: number; warps: number; secrets: number; rivalsWon: number; blocksCleared: number; animals: number; bestCombo: number; homes: number }
export const ZERO_COUNTERS: Counters = { pushes: 0, pulls: 0, events: 0, warps: 0, secrets: 0, rivalsWon: 0, blocksCleared: 0, animals: 0, bestCombo: 0, homes: 0 };
type Facts = Pick<GameSnapshot, 'distance' | 'totalGifts' | 'viewers' | 'unlocked' | 'visited' | 'records'> & { c: Counters };
export interface Achievement { id: string; title: string; note: string; done: (f: Facts) => boolean }

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first', title: 'Первый подарок', note: 'Кто-то неравнодушный', done: (f) => f.totalGifts >= 1 },
  { id: 'reverse', title: 'Задний ход', note: 'Впервые уехали назад', done: (f) => f.c.pulls >= 1 },
  { id: 'reverse50', title: 'Дорога назад', note: '50 подарков против дома', done: (f) => f.c.pulls >= 50 },
  { id: 'k10', title: 'Город остался позади', note: '10 000 метров', done: (f) => f.distance >= 10_000 },
  { id: 'k100', title: 'Первая сотня', note: '100 000 метров', done: (f) => f.distance >= 100_000 },
  { id: 'k500', title: 'Экватор', note: 'Половина пути до дома', done: (f) => f.distance >= 500_000 },
  { id: 'k900', title: 'Уже пахнет пирогом', note: '900 000 метров', done: (f) => f.distance >= 900_000 },
  { id: 'crowd', title: 'Полный салон', note: '25 разных зрителей помогли или помешали', done: (f) => f.viewers >= 25 },
  { id: 'gifts100', title: 'Багажник не закрывается', note: '100 подарков', done: (f) => f.totalGifts >= 100 },
  { id: 'gifts1000', title: 'Грузовик подарков', note: '1 000 подарков', done: (f) => f.totalGifts >= 1000 },
  { id: 'combo', title: 'Серия ×30', note: 'Один зритель, один подарок, 30 раз подряд', done: (f) => f.c.bestCombo >= 30 },
  { id: 'warp', title: 'Быстрее звука', note: 'Первый прыжок через тоннель скорости', done: (f) => f.c.warps >= 1 },
  { id: 'rival', title: 'Дома пьют чай первыми', note: 'Обошли соперника', done: (f) => f.c.rivalsWon >= 1 },
  { id: 'block', title: 'Дорожная бригада', note: 'Разобрали завал всем чатом', done: (f) => f.c.blocksCleared >= 1 },
  { id: 'secret', title: 'Этого нет на карте', note: 'Нашли секретную локацию', done: (f) => f.c.secrets >= 1 },
  { id: 'garage', title: 'Полный гараж', note: 'Открыты все восемь машин', done: (f) => f.unlocked.length >= 8 },
  { id: 'world', title: 'Кругосветка', note: 'Проехали через все двенадцать мест', done: (f) => ROUTE_BIOMES.every((b) => f.visited.includes(b)) },
  { id: 'home', title: 'Дома', note: '1 000 000 метров. Доехали', done: (f) => f.c.homes >= 1 },
];
