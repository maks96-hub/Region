import type { GiftAction, GiftRule, GiftTier } from '../core/types';
import { signed } from '../core/math';
import { BIOMES } from './biomes';
import { VEHICLES } from './vehicles';
import { EVENTS } from './events';

const g = (id: string, name: string, aliases: string[], coins: number, actions: GiftAction[], legend = true): GiftRule => ({ id, name, aliases, coins, icon: id, tier: 'auto', enabled: true, legend, actions });
const move = (meters: number): GiftAction => ({ type: 'move', meters });

/**
 * Подарки по умолчанию. Всё это меняется в панели управления без правки кода.
 * Цены в монетах ориентировочные: на эфире настоящая цена приходит вместе с подарком.
 */
export const DEFAULT_GIFTS: GiftRule[] = [
  g('rose', 'Роза', ['Rose'], 1, [move(100)]),
  g('gg', 'GG', ['Good Game'], 1, [move(-100)]),
  g('thumb', 'Палец вверх', ['Thumbs Up', 'Thumb', 'Like'], 1, [move(50)]),
  g('donut', 'Пончик', ['Doughnut', 'Donut'], 30, [move(1000)]),
  g('tiktok', 'TikTok', ['Tik Tok'], 1, [move(300)]),
  g('toy', 'Мини-игрушка', ['Mini Toy', 'Toy', 'Игрушка'], 10, [move(500)]),
  g('crown', 'Корона', ['Crown', 'Little Crown'], 99, [move(2000)]),
  g('lion', 'Лев', ['Lion'], 29999, [move(10_000)]),
  g('universe', 'Вселенная', ['Universe', 'TikTok Universe'], 44999, [move(50_000)]),
  g('perfume', 'Духи', ['Perfume'], 20, [{ type: 'speed', factor: 2, seconds: 25 }]),
  g('icecream', 'Мороженое', ['Ice Cream Cone', 'Ice Cream'], 1, [{ type: 'speed', factor: 0.4, seconds: 12 }]),
  g('crane', 'Бумажный журавлик', ['Paper Crane'], 99, [{ type: 'weather', weather: 'storm', seconds: 60 }]),
  g('cap', 'Кепка', ['Cap'], 99, [{ type: 'vehicle', vehicle: 'random', seconds: 180 }]),
  g('confetti', 'Конфетти', ['Confetti'], 100, [{ type: 'bonus', factor: 2, seconds: 60 }]),
  g('moneygun', 'Денежная пушка', ['Money Gun'], 500, [{ type: 'event', event: 'random' }]),
  g('galaxy', 'Галактика', ['Galaxy'], 1000, [{ type: 'location', biome: 'secret' }]),
];

const TIERS: Array<[GiftTier, number, number]> = [['legendary', 10_000, 30_000], ['epic', 1000, 8000], ['large', 199, 1500], ['medium', 20, 400]];
/** Размах анимации зависит и от цены подарка, и от того, насколько он сдвинул машину */
export function tierOf(rule: Pick<GiftRule, 'tier'> | null, coins: number, meters: number): GiftTier {
  if (rule && rule.tier !== 'auto') return rule.tier;
  for (const [t, c, m] of TIERS) if (coins >= c || Math.abs(meters) >= m) return t; return 'small';
}
export const TIER_NAMES: Record<GiftTier | 'auto', string> = { auto: 'Авто', small: 'Маленькая', medium: 'Средняя', large: 'Большая', epic: 'Эпичная', legendary: 'Легендарная' };

const secs = (s: number) => (s >= 60 && s % 60 === 0 ? `${s / 60} мин` : `${s} с`);
export const WEATHER_LABEL = { clear: 'Ясно', cloudy: 'Облачно', rain: 'Дождь', storm: 'Гроза', snow: 'Снегопад', sandstorm: 'Песчаная буря', fog: 'Туман', random: 'Случайная погода' } as const;

/** Короткая подпись эффекта для прайс-листа и панели */
export function describe(a: GiftAction, count = 1): string {
  switch (a.type) {
    case 'move': return `${signed(a.meters * count)} м`;
    case 'speed': return `${a.factor >= 1 ? 'Турбо' : 'Тормоз'} ×${String(a.factor).replace('.', ',')}, ${secs(a.seconds)}`;
    case 'weather': return `${WEATHER_LABEL[a.weather]}, ${secs(a.seconds)}`;
    case 'vehicle': return a.vehicle === 'next' ? 'Следующая машина' : a.vehicle === 'random' ? 'Другая машина' : VEHICLES[a.vehicle].name;
    case 'bonus': return `Метры ×${String(a.factor).replace('.', ',')}, ${secs(a.seconds)}`;
    case 'event': return a.event === 'random' ? 'Случайное событие' : EVENTS[a.event].name;
    case 'location': return a.biome === 'secret' ? 'Секретная локация' : a.biome === 'random' ? 'Другая локация' : BIOMES[a.biome].names[0];
  }
}
