import { describe, expect, it } from 'vitest';
import { extractGifts, normalizeGift, StreakTracker } from '../src/tiktok/normalize';
import { matchRule, resolveGift } from '../src/gifts/GiftManager';
import { cloneDefaults, mergeSettings } from '../src/config/settings';
import { tierOf } from '../src/config/gifts';
import { Leaderboard } from '../src/game/Leaderboard';
import { Effects } from '../src/game/Effects';

const tf = (repeatCount: number, repeatEnd: boolean, over = {}) => ({ giftId: 5655, giftName: 'Rose', giftType: 1, diamondCount: 1, repeatCount, repeatEnd, userId: '42', uniqueId: 'masha', nickname: 'Маша', profilePictureUrl: 'https://p16.example/a.webp', ...over });

describe('разбор сообщений', () => {
  it('TikFinity / connector v1', () => { const g = normalizeGift(tf(3, false))!; expect(g).toMatchObject({ userId: '42', userName: 'Маша', giftName: 'Rose', giftId: 5655, coins: 1, repeatCount: 3, repeatEnd: false, streakable: true, avatar: 'https://p16.example/a.webp' }); });
  it('connector v2: вложенные user и giftDetails', () => { const g = normalizeGift({ giftId: 5655, repeatCount: 2, repeatEnd: 1, groupId: '99', user: { userId: '7', uniqueId: 'ivan', nickname: 'Иван', profilePicture: { url: ['https://x.example/1.jpg'] } }, giftDetails: { giftName: 'Rose', giftType: 1, diamondCount: 1 } })!; expect(g).toMatchObject({ userId: '7', userName: 'Иван', giftName: 'Rose', coins: 1, repeatEnd: true, group: '99', avatar: 'https://x.example/1.jpg' }); });
  it('connector v3: gift.name, gift.combo', () => { const g = normalizeGift({ giftId: '5879', repeatCount: 1, repeatEnd: 0, user: { id: '8', nickname: 'Оля', displayId: 'olya', avatarThumb: { urlList: ['https://x.example/2.jpg'] } }, gift: { id: '5879', name: 'Doughnut', type: 1, diamondCount: 30, combo: true } })!; expect(g).toMatchObject({ userId: '8', giftName: 'Doughnut', giftId: 5879, coins: 30, streakable: true }); });
  it('простой формат своего сервиса', () => { expect(normalizeGift({ user: 'Петя', gift: 'Lion', count: 2, coins: 29999 })).toMatchObject({ userName: 'Петя', giftName: 'Lion', repeatCount: 2, streakable: false, repeatEnd: true }); });
  it('мусор не роняет игру', () => { for (const x of [null, 5, 'gift', [], {}, { event: 'chat' }, { user: {} }]) expect(normalizeGift(x)).toBeNull(); });
  it('извлекает только подарки', () => { expect(extractGifts({ event: 'chat', data: { giftName: 'x' } })).toEqual([]); expect(extractGifts({ event: 'gift', data: tf(1, true) })).toHaveLength(1); expect(extractGifts([{ type: 'gift', data: [tf(1, true), tf(2, true)] }, { event: 'like' }])).toHaveLength(2); expect(extractGifts(tf(1, true))).toHaveLength(1); });
});

describe('серии', () => {
  const feed = (t: StreakTracker, list: unknown[]) => list.map((x) => t.push(normalizeGift(x)!, 'tikfinity', 1000)?.count ?? 0);
  it('считает только прирост', () => expect(feed(new StreakTracker(), [tf(1, false), tf(2, false), tf(5, false), tf(5, true)])).toEqual([1, 1, 3, 0]));
  it('досчитывает последний подарок из закрывающего сообщения', () => expect(feed(new StreakTracker(), [tf(1, false), tf(4, true)])).toEqual([1, 3]));
  it('новая серия начинается с нуля', () => expect(feed(new StreakTracker(), [tf(3, true), tf(1, false), tf(2, true)])).toEqual([3, 1, 1]));
  it('потерянный конец серии не съедает следующую', () => expect(feed(new StreakTracker(), [tf(9, false), tf(1, false)])).toEqual([9, 1]));
  it('сообщение с тем же groupId после конца не дублируется', () => expect(feed(new StreakTracker(), [tf(3, false, { groupId: 'a' }), tf(3, true, { groupId: 'a' }), tf(3, true, { groupId: 'a' })])).toEqual([3, 0, 0]));
  it('разные зрители и подарки не смешиваются', () => expect(feed(new StreakTracker(), [tf(2, false), tf(3, false, { userId: '43' }), tf(1, false, { giftId: 1, giftName: 'GG' })])).toEqual([2, 3, 1]));
  it('дорогие подарки без серий засчитываются каждый раз', () => expect(feed(new StreakTracker(), [tf(1, true, { giftType: 2, giftName: 'Lion' }), tf(1, true, { giftType: 2, giftName: 'Lion' })])).toEqual([1, 1]));
  it('повторно доставленное сообщение отбрасывается по msgId', () => expect(feed(new StreakTracker(), [tf(1, true, { giftType: 2, msgId: 'm1' }), tf(1, true, { giftType: 2, msgId: 'm1' })])).toEqual([1, 0]));
});

describe('правила подарков', () => {
  const st = cloneDefaults(), ev = (giftName: string, count = 1, coins = 0, giftId?: number) => ({ key: '1', source: 'test' as const, giftName, giftId, coins, count, userId: 'u', userName: 'U' });
  it('таблица из задания', () => { for (const [n, m] of [['Роза', -100], ['Палец вверх', 50], ['Пончик', 100], ['TikTok', 300], ['Мини-игрушка', 500], ['Корона', 2000], ['Lion', 10_000], ['Universe', 50_000]] as const) expect(resolveGift(st, ev(n)).meters).toBe(m); });
  it('имя на любом языке и в любом регистре', () => { expect(matchRule(st.gifts, ev('ROSE'))?.id).toBe('rose'); expect(matchRule(st.gifts, ev('мини игрушка'))?.id).toBe('toy'); expect(matchRule(st.gifts, ev('Roses are red'))).toBeNull(); });
  it('ID важнее имени', () => { const gifts = st.gifts.map((g) => (g.id === 'lion' ? { ...g, giftId: 777 } : g)); expect(matchRule(gifts, ev('Rose', 1, 0, 777))?.id).toBe('lion'); });
  it('10 роз = −1000 м', () => expect(resolveGift(st, ev('Rose', 10)).meters).toBe(-1000));
  it('незнакомый подарок двигает по цене', () => { expect(resolveGift(st, ev('Swan', 2, 699))).toMatchObject({ known: false, meters: 13_980 }); expect(resolveGift({ ...st, fallback: { enabled: false, metersPerCoin: 10 } }, ev('Swan', 1, 699)).actions).toEqual([]); });
  it('выключенный подарок ничего не делает', () => expect(resolveGift({ ...st, gifts: st.gifts.map((g) => ({ ...g, enabled: false })) }, ev('Rose')).actions).toEqual([]));
  it('длительность растёт с количеством, но не бесконечно', () => { const a = resolveGift(st, ev('Perfume', 3)).actions[0]; expect(a).toMatchObject({ type: 'speed', seconds: 75 }); expect(resolveGift(st, ev('Perfume', 999)).actions[0]).toMatchObject({ seconds: 600 }); });
  it('размах анимации', () => { expect(tierOf(null, 1, -100)).toBe('small'); expect(tierOf(null, 1, 2000)).toBe('large'); expect(tierOf(null, 29_999, 10_000)).toBe('legendary'); });
});

describe('рейтинг, эффекты, настройки', () => {
  const e = (id: string, count = 1) => ({ key: id, source: 'test' as const, giftName: 'x', coins: 1, count, userId: id, userName: id });
  it('топ, помощники и саботажники', () => { const b = new Leaderboard(); b.add(e('a'), 10, 100, 1); b.add(e('b', 3), 100, -900, 2); b.add(e('a'), 5, 50, 3); expect(b.top()[0].id).toBe('b'); expect(b.helpers().map((v) => v.id)).toEqual(['a']); expect(b.saboteurs()[0].backward).toBe(900); expect([b.totalGifts, b.totalCoins]).toEqual([5, 315]); const c = new Leaderboard(); c.load(JSON.parse(JSON.stringify(b.dump()))); expect(c.top()).toEqual(b.top()); });
  it('рейтинг не растёт бесконечно', () => { const b = new Leaderboard(); for (let i = 0; i < 9000; i++) b.add(e('u' + i), i, 1, i); expect(b.size).toBeLessThanOrEqual(3000); expect(b.top(1)[0].id).toBe('u8999'); });
  it('эффекты продлеваются и заканчиваются', () => { const f = new Effects(); let ended = 0; f.add({ id: 'x', label: 'x', tone: 'good', forward: 2, onEnd: () => ended++ }, 10, 0); f.add({ id: 'x', label: 'x', tone: 'good', forward: 2 }, 10, 5); expect(f.factor(100)).toBe(2); expect(f.factor(-100)).toBe(1); f.update(19); expect(f.has('x')).toBe(true); f.update(20.1); expect(ended).toBe(1); expect(f.factor(1)).toBe(1); });
  it('старые сохранения дополняются новыми полями, мусор игнорируется', () => { const s = mergeSettings({ baseSpeed: 120, audio: { master: 0.1 }, video: 'сломано', hud: null }); expect(s.baseSpeed).toBe(120); expect(s.audio.master).toBe(0.1); expect(s.audio.music).toBe(cloneDefaults().audio.music); expect(s.video.quality).toBe('medium'); });
});
