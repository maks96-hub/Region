import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../src/config/settings';
import { GiftQueue } from '../src/events/GiftQueue';
import { cleanName, eulerUrl } from '../src/events/LiveSource';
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

describe('Euler Stream', () => {
  // поля как в WebcastGiftMessage из tiktok-live-proto v2, пачка как у официального клиента
  const gift = (repeatCount: number, repeatEnd: number, extra = {}) => ({ type: 'WebcastGiftMessage', data: { common: { msgId: `m${repeatCount}-${repeatEnd}`, method: 'WebcastGiftMessage' }, giftId: 5655, groupId: '900', repeatCount, comboCount: repeatCount, repeatEnd, giftDetails: { id: '5655', giftName: 'Rose', giftType: 1, diamondCount: 1, combo: true, giftImage: { url: ['https://p.example/rose.webp'] } }, user: { userId: '77', uniqueId: 'kira', nickname: 'Кира', profilePicture: { url: ['https://p.example/a.webp'] } }, ...extra } });
  const pack = (...messages: unknown[]) => ({ timestamp: 1, messages });
  it('подарок из пачки разбирается целиком', () => { const list = extractGifts(pack({ type: 'WebcastChatMessage', data: { comment: 'gift' } }, gift(2, 0))); expect(list).toHaveLength(1); expect(normalizeGift(list[0])).toMatchObject({ giftName: 'Rose', coins: 1, repeatCount: 2, streakable: true, group: '900', userId: '77', userName: 'Кира', avatar: 'https://p.example/a.webp', picture: 'https://p.example/rose.webp', msgId: 'm2-0' }); });
  it('серия считается без повторов', () => { const t = new StreakTracker(), feed = (m: unknown) => extractGifts(m).reduce<number>((n, r) => { const g = normalizeGift(r); return n + ((g && t.push(g, 'live', 'euler')?.count) ?? 0); }, 0); expect([feed(pack(gift(1, 0), gift(2, 0))), feed(pack(gift(5, 0))), feed(pack(gift(5, 1)))]).toEqual([2, 3, 0]); });
  it('служебные сообщения про подарки не считаются', () => { expect(extractGifts(pack({ type: 'WebcastGiftPanelUpdateMessage', data: { giftId: 1 } }, { type: 'WebcastGiftBroadcastMessage', data: { giftId: 2 } }, { type: 'roomInfo', data: { gift: {} } }))).toEqual([]); });
  it('адрес соединения', () => { const u = new URL(eulerUrl('kira.live', 'k=1&2')); expect(u.origin + u.pathname).toBe('wss://ws.eulerstream.com/'); expect(u.searchParams.get('uniqueId')).toBe('kira.live'); expect(u.searchParams.get('apiKey')).toBe('k=1&2'); });
  it('имя аккаунта понимает @ и ссылку на профиль', () => { expect(['@kira.live', ' kira.live ', 'https://www.tiktok.com/@kira.live?lang=ru', 'https://www.tiktok.com/@kira.live/live'].map(cleanName)).toEqual(Array(4).fill('kira.live')); });
});
