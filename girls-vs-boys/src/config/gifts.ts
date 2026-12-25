import type { GiftRule, Team, Tier } from '../core/types';

const g = (team: Team, id: string, name: string, coins: number, aliases: string[] = [], onScreen = false): GiftRule =>
  ({ id, name, aliases, team, coins, points: null, icon: id, enabled: true, onScreen });

/**
 * Подарки по умолчанию: у каждой команды своя лестница от 1 монеты до самых дорогих.
 * Очки = настоящая цена подарка в монетах. Цены ниже справочные: в разных странах TikTok они отличаются,
 * поэтому на эфире берётся цена, которая пришла вместе с подарком.
 */
export const DEFAULT_GIFTS: GiftRule[] = [
  g('girls', 'rose', 'Rose', 1, ['Роза'], true),
  g('girls', 'rosa', 'Rosa', 10, ['Роза (большая)'], true),
  g('girls', 'crown', 'Little Crown', 99, ['Crown', 'Корона'], true),
  g('girls', 'hearts', 'Hearts', 199, ['Сердечки'], false),
  g('girls', 'swan', 'Swan', 699, ['Лебедь'], true),
  g('girls', 'galaxy', 'Galaxy', 1000, ['Галактика'], false),
  g('girls', 'universe', 'TikTok Universe', 44999, ['Universe', 'Вселенная'], false),
  g('boys', 'note', 'TikTok', 1, ['Tik Tok', 'ТикТок'], true),
  g('boys', 'friends', 'Friendship Necklace', 10, ['Friendship', 'Кулон дружбы'], true),
  g('boys', 'gamepad', 'Game Controller', 100, ['Gamepad', 'Геймпад'], true),
  g('boys', 'glasses', 'Sunglasses', 199, ['Очки'], false),
  g('boys', 'moneygun', 'Money Gun', 500, ['Денежная пушка'], true),
  g('boys', 'car', 'Sports Car', 7000, ['Спорткар'], false),
  g('boys', 'lion', 'Lion', 29999, ['Лев'], false),
];

/** Сила анимации зависит от суммы одного события в монетах, а не от настроенных очков */
const TIERS: ReadonlyArray<readonly [Tier, number]> = [['legendary', 5000], ['epic', 500], ['large', 99], ['medium', 10]];
export function tierOf(coins: number): Tier {
  for (const [tier, from] of TIERS) if (coins >= from) return tier;
  return 'small';
}
export const TIER_POWER: Record<Tier, number> = { small: 0, medium: 1, large: 2, epic: 3, legendary: 4 };

const key = (s: string) => s.trim().toLowerCase().replace(/[\s_-]+/g, ' ');

/** Быстрый поиск правила по имени или номеру подарка: вызывается на каждое событие эфира */
export class GiftBook {
  private byName = new Map<string, GiftRule>();
  constructor(readonly rules: GiftRule[]) {
    for (const r of rules) {
      if (!r.enabled) continue;
      for (const n of [r.name, ...r.aliases]) { const k = key(n); if (k && !this.byName.has(k)) this.byName.set(k, r); }
    }
  }
  find(name: string, id?: number): GiftRule | null {
    return this.byName.get(key(name)) ?? (id === undefined ? null : this.byName.get(`#${id}`) ?? null);
  }
}
