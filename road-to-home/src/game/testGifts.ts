import type { GiftEvent, GiftRule } from '../core/types';
import { matchRule } from '../gifts/GiftManager';

const NAMES = ['Тест Аня', 'Тест Марк', 'Тест Лёша', 'Тест Соня', 'Тест Димон', 'Тест Кира', 'Тест Вика', 'Тест Артём', 'Тест Ника', 'Тест Паша']; let n = 0;
/** Случайный подарок для тестового режима. Дешёвые выпадают часто, дорогие — редко, как на настоящем эфире */
export function testGift(rules: GiftRule[]): GiftEvent | null {
  const list = rules.filter((r) => r.enabled); if (!list.length) return null; const w = list.map((r) => 1 / Math.pow(Math.max(1, r.coins), 0.42)), sum = w.reduce((a, b) => a + b, 0); let x = Math.random() * sum, i = 0; while (i < list.length - 1 && (x -= w[i]) > 0) i++;
  const r = matchRule(rules, { giftId: list[i].giftId, giftName: list[i].name }) ?? list[i], user = NAMES[Math.floor(Math.random() * NAMES.length)]; return { key: `demo-${++n}`, source: 'test', giftName: r.name, giftId: r.giftId, coins: r.coins, count: r.coins < 30 && Math.random() < 0.35 ? 2 + Math.floor(Math.random() * 6) : 1, userId: `test:${user}`, userName: user };
}
