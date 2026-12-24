import type { GiftAction, GiftEvent, GiftRule, Settings } from '../core/types';

const clean = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** Находит правило для подарка: сначала по числовому ID, потом по имени на любом языке */
export function matchRule(rules: GiftRule[], ev: Pick<GiftEvent, 'giftId' | 'giftName'>): GiftRule | null {
  if (ev.giftId !== undefined) { const r = rules.find((x) => x.giftId === ev.giftId); if (r) return r; }
  const n = clean(ev.giftName); if (!n) return null;
  return rules.find((x) => clean(x.name) === n || x.aliases.some((a) => clean(a) === n)) ?? null;
}

export interface Resolved { rule: GiftRule | null; name: string; icon: string; coins: number; actions: GiftAction[]; meters: number; known: boolean }

/** Превращает подарок в список действий с учётом количества. Множители бонусов применяет движок */
export function resolveGift(st: Pick<Settings, 'gifts' | 'fallback'>, ev: GiftEvent): Resolved {
  const rule = matchRule(st.gifts, ev), coins = ev.coins || rule?.coins || 0;
  if (rule) {
    if (!rule.enabled) return { rule, name: rule.name, icon: rule.icon, coins, actions: [], meters: 0, known: true };
    const actions = rule.actions.map((a) => scale(a, ev.count));
    return { rule, name: rule.name, icon: rule.icon, coins, actions, meters: actions.reduce((s, a) => s + (a.type === 'move' ? a.meters : 0), 0), known: true };
  }
  const meters = st.fallback.enabled ? Math.round(coins * st.fallback.metersPerCoin * ev.count) : 0;
  return { rule: null, name: ev.giftName || `Подарок ${ev.giftId}`, icon: ev.picture ?? 'gift', coins, actions: meters ? [{ type: 'move', meters }] : [], meters, known: false };
}

/** Десять роз подряд — это десять роз: метры складываются, длительность эффектов растёт (до 10 минут) */
export function scale(a: GiftAction, n: number): GiftAction {
  if (a.type === 'move') return { ...a, meters: a.meters * n };
  if ('seconds' in a) return { ...a, seconds: Math.min(600, a.seconds * n) };
  return a;
}

export const newRule = (over: Partial<GiftRule> = {}): GiftRule => ({ id: `g${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`, name: 'Новый подарок', aliases: [], coins: 1, icon: 'gift', tier: 'auto', enabled: true, legend: true, actions: [{ type: 'move', meters: 100 }], ...over });
