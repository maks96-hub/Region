import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, parseSettings } from '../src/config/settings';
import type { GiftEvent, Settings } from '../src/core/types';
import { COUNTDOWN, FINAL, Game, OVERTIME } from '../src/game/Game';

const settings = (p: Partial<Settings> = {}): Settings => ({ ...structuredClone(DEFAULT_SETTINGS), goal: 100_000, limitSeconds: 30, ...p });
let n = 0;
const gift = (p: Partial<GiftEvent> = {}): GiftEvent => ({ id: `e${++n}`, origin: 'test', via: 'panel', giftName: 'Rose', coins: 1, count: 1, userId: 'u1', userName: 'Anna', ...p });
const run = (g: Game, seconds: number, step = 0.05) => { for (let t = 0; t < seconds; t += step) g.tick(step); };
const playing = (p: Partial<Settings> = {}) => { const g = new Game(settings(p)); g.start(); run(g, COUNTDOWN + 0.1); expect(g.phase).toBe('play'); return g; };

describe('очки', () => {
  it('роза даёт девочкам 1 очко, дорогие подарки — свою цену', () => {
    const g = playing();
    g.add(gift()); g.add(gift({ giftName: 'Little Crown', coins: 99 })); g.add(gift({ giftName: 'TikTok', userId: 'u2', count: 5 }));
    expect(g.score).toEqual({ girls: 100, boys: 5 });
  });
  it('берёт цену из события, а не справочную', () => { const g = playing(); g.add(gift({ giftName: 'Swan', coins: 650 })); expect(g.score.girls).toBe(650); });
  it('если источник не прислал цену, берёт справочную', () => { const g = playing(); g.add(gift({ giftName: 'Game Controller', coins: 0 })); expect(g.score.boys).toBe(100); });
  it('свои очки за подарок важнее цены', () => { const s = settings(); s.gifts[0].points = 7; const g = new Game(s); g.start(); g.add(gift({ count: 3 })); expect(g.score.girls).toBe(21); });
  it('имя подарка узнаётся без учёта регистра и по-русски', () => { const g = playing(); g.add(gift({ giftName: ' rose ' })); g.add(gift({ giftName: 'Роза' })); expect(g.score.girls).toBe(2); });
});

describe('подарки не из списка', () => {
  const odd = (p: Partial<GiftEvent> = {}) => gift({ giftName: 'Corgi', coins: 299, ...p });
  it('идут команде, за которую зритель уже играл', () => { const g = playing(); g.add(gift({ giftName: 'TikTok' })); g.add(odd()); expect(g.score.boys).toBe(300); });
  it('от нового зрителя поддерживают отстающих', () => { const g = playing(); g.add(gift({ count: 5 })); g.add(odd({ userId: 'new' })); expect(g.score.boys).toBe(299); expect(g.unknown.get('corgi')?.count).toBe(1); });
  it('можно не засчитывать', () => { const g = playing({ unknown: 'ignore' }); expect(g.add(odd())).toBe('ignored'); expect(g.score).toEqual({ girls: 0, boys: 0 }); });
});

describe('раунд', () => {
  it('отсчёт → игра → итог → следующий раунд сам', () => {
    const g = playing({ resultSeconds: 6 }); g.add(gift({ giftName: 'TikTok', count: 3 }));
    run(g, 30.2); expect(g.phase).toBe('final'); run(g, FINAL); expect(g.phase).toBe('result'); expect(g.last).toMatchObject({ winner: 'boys', girls: 0, boys: 3 }); expect(g.last?.mvp?.userName).toBe('Anna');
    run(g, 6.2); expect(g.phase).toBe('countdown'); expect(g.round).toBe(2); expect(g.score).toEqual({ girls: 0, boys: 0 });
  });
  it('без автозапуска ждёт кнопку', () => { const g = playing({ autoNext: false, resultSeconds: 6 }); g.add(gift()); run(g, 60); expect(g.phase).toBe('result'); g.start(); expect(g.phase).toBe('countdown'); });
  it('ничья: овертайм, первый подарок решает', () => { const g = playing(); g.add(gift()); g.add(gift({ giftName: 'TikTok', userId: 'b' })); run(g, 30.1); expect(g.phase).toBe('overtime'); g.add(gift()); expect(g.phase).toBe('final'); run(g, FINAL + 0.1); expect(g.phase).toBe('result'); expect(g.last?.winner).toBe('girls'); });
  it('овертайм без подарков — ничья', () => { const g = playing(); run(g, 30.1 + OVERTIME + 0.2); expect(g.last?.winner).toBe('draw'); expect(g.ledgers.test.draws).toBe(1); });
  it('подарок между раундами переходит в следующий', () => { const g = playing({ resultSeconds: 6 }); g.add(gift()); run(g, 30.1 + FINAL); expect(g.phase).toBe('result'); expect(g.add(gift({ count: 4 }))).toBe('banked'); expect(g.last?.girls).toBe(1); run(g, 6.2); expect(g.score.girls).toBe(4); expect(g.top('girls')[0].points).toBe(4); });
  it('пауза останавливает время, но не подарки', () => { const g = playing(); const t = g.time; g.paused = true; run(g, 10); g.add(gift()); expect(g.time).toBe(t); expect(g.score.girls).toBe(1); });
});

describe('стена', () => {
  const wall = (p: Partial<Settings> = {}) => playing({ goal: 1000, limitSeconds: 0, resultSeconds: 6, ...p }), boy = (count: number) => gift({ giftName: 'TikTok', userId: 'b', count });
  it('подарок двигает стену к сопернику, ответный возвращает её', () => { const g = wall(); expect(g.wall).toBe(0); g.add(gift()); expect(g.wall).toBeGreaterThan(0.02); g.add(gift({ count: 99 })); const far = g.wall; g.add(boy(60)); expect(g.wall).toBeLessThan(far); expect(g.wall).toBeGreaterThan(0); g.add(boy(200)); expect(g.wall).toBeLessThan(0); expect(g.lead).toBe('boys'); });
  it('стена дошла до края — раунд выигран, раньше — нет', () => { const g = wall(); g.add(boy(300)); g.add(gift({ count: 1299 })); expect(g.phase).toBe('play'); expect(g.left).toBe(1); g.add(gift()); expect(g.phase).toBe('final'); expect(g.wall).toBe(1); run(g, FINAL + 0.1); expect(g.phase).toBe('result'); expect(g.last).toMatchObject({ winner: 'girls', girls: 1300, boys: 300 }); expect(g.ledgers.test.girls.wins).toBe(1); });
  it('мальчики выигрывают так же', () => { const g = wall(); g.add(boy(1000)); run(g, FINAL + 0.1); expect(g.last?.winner).toBe('boys'); });
  it('без лимита времени раунд сам не кончается', () => { const g = wall(); g.add(gift({ count: 5 })); run(g, 3600, 1); expect(g.phase).toBe('play'); });
  it('с лимитом побеждает тот, кто дальше протолкал', () => { const g = wall({ limitSeconds: 30 }); g.add(gift({ count: 5 })); run(g, 30.2 + FINAL); expect(g.last?.winner).toBe('girls'); });
  it('опоздавший подарок не меняет победителя и идёт в следующий раунд', () => { const g = wall(); g.add(gift({ count: 1000 })); expect(g.add(boy(5000))).toBe('banked'); run(g, FINAL + 0.1); expect(g.last).toMatchObject({ winner: 'girls', boys: 0 }); run(g, 6.1); expect(g.score.boys).toBe(5000); });
  it('финал ждёт сцену подарка, но не вечно', () => { const g = wall(); g.add(gift({ giftName: 'Galaxy', coins: 1000 })); g.hold = true; run(g, 5); expect(g.phase).toBe('final'); run(g, 7); expect(g.phase).toBe('result'); });
  it('крупный подарок между раундами получает свою сцену в новом и выигрывает его', () => { const g = wall(), seen: string[] = []; g.on('encore', (x) => seen.push(x.event.giftName)); g.add(gift({ count: 1000 })); run(g, FINAL + 0.1); g.add(gift({ giftName: 'Lion', coins: 29999, userId: 'b' })); g.add(boy(1)); run(g, 6.1); expect(g.phase).toBe('countdown'); expect(seen).toEqual([]); run(g, COUNTDOWN + 0.1); expect(seen).toEqual(['Lion']); expect(g.phase).toBe('final'); run(g, FINAL); expect(g.last?.winner).toBe('boys'); run(g, 6.1 + COUNTDOWN + 0.1); expect(seen).toHaveLength(1); });
  it('кнопка «Завершить раунд» отдаёт победу ведущему, второе нажатие показывает итог сразу', () => { const g = wall(); g.add(gift({ count: 3 })); g.finish(); expect(g.phase).toBe('final'); g.finish(); expect(g.phase).toBe('result'); expect(g.last?.winner).toBe('girls'); });
  it('если уменьшить цель посреди раунда, стена может дойти сразу', () => { const g = wall(); g.add(gift({ count: 200 })); g.apply({ ...g.settings, goal: 100 }); expect(g.phase).toBe('final'); });
  it('лимит можно включить и выключить посреди раунда', () => { const g = wall(); run(g, 5); g.apply({ ...g.settings, limitSeconds: 120 }); expect(g.time).toBe(120); run(g, 20); g.apply({ ...g.settings, limitSeconds: 180 }); expect(g.time).toBeCloseTo(160, 0); g.apply({ ...g.settings, limitSeconds: 0 }); run(g, 600, 1); expect(g.phase).toBe('play'); });
});

describe('тест и настоящий эфир не смешиваются', () => {
  it('тестовый подарок в настоящей игре отклоняется', () => { const g = new Game(settings()); g.setMode('live'); g.start(); expect(g.add(gift())).toBe('rejected'); expect(g.score.girls).toBe(0); expect(g.ledgers.live.girls.gifts).toBe(0); expect(g.ledgers.test.girls.gifts).toBe(0); });
  it('настоящий подарок в тестовой игре сбрасывает тест и начинает настоящий раунд', () => {
    const g = playing(); g.add(gift({ count: 500 })); expect(g.add(gift({ origin: 'live', via: 'tikfinity', giftName: 'TikTok' }))).toBe('scored');
    expect(g.mode).toBe('live'); expect(g.score).toEqual({ girls: 0, boys: 1 }); expect(g.ledgers.live.girls.points).toBe(0); expect(g.ledgers.live.boys.points).toBe(1); expect(g.ledgers.test.girls.points).toBe(500);
  });
  it('на диск попадает только настоящая игра', () => {
    const g = playing(); g.add(gift({ count: 9 })); const s = g.snapshot(); expect(s.ledger.girls.gifts).toBe(0); expect(s.score.girls).toBe(0);
    g.finish(); g.finish(); expect(g.last?.girls).toBe(9); expect(g.snapshot().history).toHaveLength(0);
  });
  it('перезагрузка посреди эфира продолжает раунд', () => {
    const g = new Game(settings()); g.add(gift({ origin: 'live', count: 12 })); run(g, 10); const s = JSON.parse(JSON.stringify(g.snapshot())), h = new Game(settings());
    expect(h.restore(s)).toBe(true); expect(h.score.girls).toBe(12); expect(h.phase).toBe('play'); expect(h.time).toBeCloseTo(g.time); expect(h.top('girls')[0].userName).toBe('Anna');
    const old = new Game(settings()); expect(old.restore({ ...s, at: s.at - 3_600_000 })).toBe(false); expect(old.score.girls).toBe(0); expect(old.ledgers.live.girls.gifts).toBe(12);
  });
});

describe('настройки', () => {
  it('мусор заменяется значениями по умолчанию', () => { const s = parseSettings({ goal: 'x', limitSeconds: -5, gifts: [{ name: 'A' }, null], sound: 9, source: 5 }); expect(s.goal).toBe(DEFAULT_SETTINGS.goal); expect(s.limitSeconds).toBe(10); expect(parseSettings({}).limitSeconds).toBe(0); expect(s.gifts).toHaveLength(DEFAULT_SETTINGS.gifts.length); expect(s.sound).toBe(1); expect(s.source.mode).toBe('off'); });
});

describe('счёт побед', () => {
  afterEach(() => { vi.useRealTimers(); });
  const boy = (count: number) => gift({ giftName: 'TikTok', userId: 'b', count }), live = (p: Partial<GiftEvent> = {}) => gift({ origin: 'live', via: 'tikfinity', ...p });
  const short = (p: Partial<Settings> = {}) => settings({ goal: 100, limitSeconds: 0, resultSeconds: 6, ...p });
  /** Раунд до победы и до начала следующего */
  const round = (g: Game, e: GiftEvent) => { const until = (p: Game['phase']) => { while (g.phase !== p) run(g, 0.2); }; until('play'); g.add(e); until('result'); };
  it('растёт у победителя и не обнуляется с новым раундом', () => { const g = new Game(short()); g.start(); round(g, gift({ count: 100 })); expect(g.wins.test).toEqual({ girls: 1, boys: 0 }); round(g, boy(100)); round(g, boy(100)); expect(g.wins.test).toEqual({ girls: 1, boys: 2 }); run(g, 6.2); expect(g.phase).toBe('countdown'); expect(g.score).toEqual({ girls: 0, boys: 0 }); expect(g.wins.test).toEqual({ girls: 1, boys: 2 }); });
  it('ничья счёт не меняет', () => { const g = playing(); g.finish(); expect(g.last?.winner).toBe('draw'); expect(g.wins.test).toEqual({ girls: 0, boys: 0 }); });
  it('тестовые победы не попадают в счёт эфира', () => { const g = new Game(short()); g.start(); round(g, gift({ count: 100 })); g.add(live()); expect(g.mode).toBe('live'); expect(g.wins).toEqual({ live: { girls: 0, boys: 0 }, test: { girls: 1, boys: 0 } }); });
  it('кнопка обнуляет счёт и не трогает статистику', () => { const g = new Game(short()); g.start(); round(g, gift({ count: 100 })); g.resetWins('test'); expect(g.wins.test).toEqual({ girls: 0, boys: 0 }); expect(g.ledgers.test.girls.wins).toBe(1); });
  it('переживает перезагрузку страницы, а новый эфир начинается с 0 : 0', () => {
    vi.useFakeTimers({ now: new Date('2026-12-25T18:00:00Z') });
    const g = new Game(short()); g.setMode('live'); g.start(); round(g, live({ count: 100 })); expect(g.wins.live.girls).toBe(1); const s = JSON.parse(JSON.stringify(g.snapshot()));
    const soon = new Game(short()); vi.setSystemTime(new Date('2026-12-25T18:05:00Z')); soon.restore(s); soon.start(); expect(soon.wins.live).toEqual({ girls: 1, boys: 0 });
    const pause = new Game(short()); vi.setSystemTime(new Date('2026-12-25T20:00:00Z')); pause.restore(s); pause.setMode('live'); expect(pause.wins.live).toEqual({ girls: 1, boys: 0 });
    const next = new Game(short()); vi.setSystemTime(new Date('2026-12-26T18:00:00Z')); next.restore(s); next.setMode('live'); expect(next.wins.live).toEqual({ girls: 0, boys: 0 }); expect(next.ledgers.live.girls.wins).toBe(1);
  });
  it('сохранение прошлой версии без счёта не ломает игру', () => { const g = new Game(short()); g.setMode('live'); const s = JSON.parse(JSON.stringify(g.snapshot())); delete s.wins; delete s.wonAt; const h = new Game(short()); h.restore(s); expect(h.wins.live).toEqual({ girls: 0, boys: 0 }); });
  it('даже один подарок заметно сдвигает стену к сопернику', () => { const g = playing({ goal: 1000, limitSeconds: 0 }); g.add(gift()); expect(g.wall).toBeGreaterThan(0.2); g.add(boy(2)); expect(g.wall).toBeLessThan(-0.2); });
});
