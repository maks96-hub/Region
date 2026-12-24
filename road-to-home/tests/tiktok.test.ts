import { describe, expect, it } from 'vitest';
import { Gift, User, WebcastGiftMessage } from 'tiktok-live-connector';
import { extractGifts, normalizeGift, StreakTracker } from '../src/tiktok/normalize';

/** Настоящий двоичный формат TikTok: кодируем, раскодируем библиотекой и гоним через JSON, как это делает сервер */
const wire = (o: { count: number; end: boolean; type?: number; group?: string; msg?: string }) => {
  const user = User.decode(new Uint8Array()), gift = Gift.decode(new Uint8Array()), m = WebcastGiftMessage.decode(new Uint8Array());
  Object.assign(user, { id: '7001', nickname: 'Аня', displayId: 'anya.live', username: 'anya.live' }); Object.assign(gift, { id: '5655', name: 'Rose', type: o.type ?? 1, combo: (o.type ?? 1) === 1, diamondCount: 1 });
  Object.assign(m, { giftId: '5655', repeatCount: o.count, comboCount: o.count, repeatEnd: o.end ? 1 : 0, groupId: o.group ?? '99', user, gift });
  const back = WebcastGiftMessage.decode(WebcastGiftMessage.encode(m).finish());
  return JSON.parse(JSON.stringify(back, (_k, v) => (typeof v === 'bigint' ? v.toString() : v))) as unknown;
};

describe('подарки в родном формате TikTok', () => {
  it('понимает название, цену и имя зрителя', () => {
    const [raw] = extractGifts({ event: 'gift', data: wire({ count: 1, end: false }) }), g = normalizeGift(raw)!;
    expect(g).toMatchObject({ giftName: 'Rose', giftId: 5655, coins: 1, userName: 'Аня', repeatCount: 1, streakable: true, repeatEnd: false });
  });
  it('серия ×1, ×2, ×5, конец ×5 даёт ровно пять подарков', () => {
    const t = new StreakTracker(); let n = 0; for (const [count, end] of [[1, false], [2, false], [5, false], [5, true]] as const) n += t.push(normalizeGift(wire({ count, end }))!, 'bridge')?.count ?? 0; expect(n).toBe(5);
  });
  it('дорогой подарок без серии засчитывается один раз', () => { const g = normalizeGift(wire({ count: 1, end: false, type: 2 }))!; expect(g.streakable).toBe(false); expect(new StreakTracker().push(g, 'bridge')?.count).toBe(1); });
});
