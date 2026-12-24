import type { AnimId, GiftRule } from '../core/types';

/** Анимации подарков в том виде, в каком их видно в панели управления */
export const ANIMS: Record<AnimId, string> = {
  fist: 'Огромный кулак бьёт по машине', thumb: 'Рука с большим пальцем толкает', donut: 'Машина катится внутри пончика', note: 'Нота бьёт, как клюшка', bear: 'Мишка бежит и толкает', crown: 'Корона падает на крышу',
  lion: 'Лев рычит вслед', planets: 'Планеты кружат вокруг', perfume: 'Духи брызгают на машину', icecream: 'Мороженое шлёпается на крышу', crane: 'Бумажный журавлик приносит бурю', cap: 'Кепка накрывает машину', poppers: 'Две хлопушки',
  moneygun: 'Пушка стреляет купюрами', galaxy: 'Воронка затягивает машину', spring: 'Перчатка на пружине', parcel: 'Посылка на парашюте', sparkles: 'Только искры',
};
export const ANIM_IDS = Object.keys(ANIMS) as AnimId[];

/** У каждого подарка из стандартного списка своя сцена. Узнаём её по картинке, чтобы копии подарка вели себя так же */
const BY_ICON: Record<string, AnimId> = {
  rose: 'fist', gg: 'fist', thumb: 'thumb', donut: 'donut', tiktok: 'note', toy: 'bear', crown: 'crown', lion: 'lion', universe: 'planets', perfume: 'perfume', icecream: 'icecream', crane: 'crane', cap: 'cap', confetti: 'poppers', moneygun: 'moneygun', galaxy: 'galaxy',
};
/** Что показать на подарок. Незнакомые дешёвые бьёт перчатка на пружине, дорогие прилетают посылкой */
export function animOf(rule: Pick<GiftRule, 'anim' | 'icon'> | null, meters: number, big: boolean): AnimId {
  if (rule?.anim && rule.anim !== 'auto' && rule.anim in ANIMS) return rule.anim;
  return (rule && BY_ICON[rule.icon]) ?? (big ? 'parcel' : meters ? 'spring' : 'sparkles');
}
