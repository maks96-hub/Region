import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../src/config/settings';
import { GiftQueue } from '../src/events/GiftQueue';
import { extractGifts, normalizeGift, StreakTracker } from '../src/events/normalize';
import { TestBot, testGift } from '../src/events/TestSource';
import { Game } from '../src/game/Game';

const tikfinity = (repeatCount: number, repeatEnd: boolean, extra = {}) => ({ event: 'gift', data: { giftId: 5655, giftName: 'Rose', diamondCount: 1, giftType: 1, repeatCount, repeatEnd, userId: '77', uniqueId: 'kira', nickname: 'Кира', profilePictureUrl: 'https://p.example/a.webp', ...extra } });

describe('разбор событий', () => {
  it('TikFinity', () => { const g = normalizeGift(extractGifts(tikfinity(1, false))[0]); expect(g).toMatchObject({ giftName: 'Rose', coins: 1, userName: 'Кира', streakable: true, avatar: 'https://p.example/a.webp' }); });
  it('tiktok-live-connector v2', () => { const g = normalizeGift({ giftId: 5269, repeatCount: 2, repeatEnd: 1, groupId: 'g1', user: { userId: '1', nickname: 'Max' }, giftDetails: { giftName: 'TikTok', giftType: 1, diamondCount: 1 } }); expect(g).toMatchObject({ giftName: 'TikTok', coins: 1, repeatCount: 2, repeatEnd: true, group: 'g1' }); });
  it('простой формат', () => { expect(normalizeGift({ user: 'Аня', gift: 'Rose', count: 3, coins: 1 })).toMatchObject({ userName: 'Аня', giftName: 'Rose', repeatCount: 3, streakable: false }); });
  it('чужие события и мусор пропускаются', () => { expect(extractGifts({ event: 'chat', data: { comment: 'gift' } })).toEqual([]); expect(normalizeGift(null)).toBeNull(); expect(normalizeGift({})).toBeNull(); });
});

describe('серии', () => {
  const feed = (t: StreakTracker, m: unknown, now?: number) => { const g = normalizeGift(extractGifts(m)[0]); return g ? t.push(g, 'live', 'tikfinity', now)?.count ?? 0 : 0; };
  it('×1 ×2 ×3 и конец ×3 дают ровно три подарка', () => { const t = new StreakTracker(); expect([feed(t, tikfinity(1, false)), feed(t, tikfinity(2, false)), feed(t, tikfinity(3, false)), feed(t, tikfinity(3, true))]).toEqual([1, 1, 1, 0]); });
  it('следующая серия считается заново', () => { const t = new StreakTracker(); feed(t, tikfinity(3, true)); expect(feed(t, tikfinity(1, false))).toBe(1); });
  it('повторно доставленное сообщение не считается', () => { const t = new StreakTracker(); expect(feed(t, tikfinity(1, true, { msgId: 'm1' }))).toBe(1); expect(feed(t, tikfinity(1, true, { msgId: 'm1' }))).toBe(0); });
  it('пропущенные шаги серии досчитываются', () => { const t = new StreakTracker(); expect(feed(t, tikfinity(1, false)) + feed(t, tikfinity(8, false)) + feed(t, tikfinity(10, true))).toBe(10); });
});

describe('нагрузка', () => {
  it('50 000 событий не теряются и не занимают больше пары кадров логики', () => {
    const q = new GiftQueue(), g = new Game({ ...structuredClone(DEFAULT_SETTINGS), goal: 1_000_000_000 }); g.start(); g.tick(4);
    let sent = 0; const bot = new TestBot(() => DEFAULT_SETTINGS.gifts, (e) => { sent += e.coins * e.count; q.push(e); });
    bot.rate = 10_000; const t = performance.now(); let frames = 0;
    for (let i = 0; i < 5; i++) { bot.tick(1); while (q.size) { q.drain((e) => g.add(e)); frames++; } }
    expect(g.score.girls + g.score.boys).toBe(sent); expect(q.received).toBe(50_000); expect(performance.now() - t).toBeLessThan(1500); expect(frames).toBeLessThan(200);
  });
  it('одинаковые подарки одного зрителя складываются', () => { const q = new GiftQueue(); for (let i = 0; i < 100; i++) q.push(testGift({ name: 'Rose', coins: 1 }, 1, 'Anna')); expect(q.size).toBe(1); let c = 0; q.drain((e) => (c += e.count)); expect(c).toBe(100); });
});
