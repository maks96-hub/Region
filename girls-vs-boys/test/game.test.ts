import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, parseSettings } from '../src/config/settings';
import type { GiftEvent, Settings } from '../src/core/types';
import { COUNTDOWN, Game, OVERTIME } from '../src/game/Game';

const settings = (p: Partial<Settings> = {}): Settings => ({ ...structuredClone(DEFAULT_SETTINGS), roundSeconds: 30, ...p });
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
    run(g, 30.2); expect(g.phase).toBe('result'); expect(g.last).toMatchObject({ winner: 'boys', girls: 0, boys: 3 }); expect(g.last?.mvp?.userName).toBe('Anna');
    run(g, 6.2); expect(g.phase).toBe('countdown'); expect(g.round).toBe(2); expect(g.score).toEqual({ girls: 0, boys: 0 });
  });
  it('без автозапуска ждёт кнопку', () => { const g = playing({ autoNext: false, resultSeconds: 6 }); g.add(gift()); run(g, 60); expect(g.phase).toBe('result'); g.start(); expect(g.phase).toBe('countdown'); });
  it('ничья: овертайм, первый подарок решает', () => { const g = playing(); g.add(gift()); g.add(gift({ giftName: 'TikTok', userId: 'b' })); run(g, 30.1); expect(g.phase).toBe('overtime'); g.add(gift()); expect(g.phase).toBe('result'); expect(g.last?.winner).toBe('girls'); });
  it('овертайм без подарков — ничья', () => { const g = playing(); run(g, 30.1 + OVERTIME + 0.2); expect(g.last?.winner).toBe('draw'); expect(g.ledgers.test.draws).toBe(1); });
  it('подарок между раундами переходит в следующий', () => { const g = playing({ resultSeconds: 6 }); g.add(gift()); run(g, 30.1); expect(g.phase).toBe('result'); expect(g.add(gift({ count: 4 }))).toBe('banked'); expect(g.last?.girls).toBe(1); run(g, 6.2); expect(g.score.girls).toBe(4); expect(g.top('girls')[0].points).toBe(4); });
  it('пауза останавливает время, но не подарки', () => { const g = playing(); const t = g.time; g.paused = true; run(g, 10); g.add(gift()); expect(g.time).toBe(t); expect(g.score.girls).toBe(1); });
});

describe('тест и настоящий эфир не смешиваются', () => {
  it('тестовый подарок в настоящей игре отклоняется', () => { const g = new Game(settings()); g.setMode('live'); g.start(); expect(g.add(gift())).toBe('rejected'); expect(g.score.girls).toBe(0); expect(g.ledgers.live.girls.gifts).toBe(0); expect(g.ledgers.test.girls.gifts).toBe(0); });
  it('настоящий подарок в тестовой игре сбрасывает тест и начинает настоящий раунд', () => {
    const g = playing(); g.add(gift({ count: 500 })); expect(g.add(gift({ origin: 'live', via: 'tikfinity', giftName: 'TikTok' }))).toBe('scored');
    expect(g.mode).toBe('live'); expect(g.score).toEqual({ girls: 0, boys: 1 }); expect(g.ledgers.live.girls.points).toBe(0); expect(g.ledgers.live.boys.points).toBe(1); expect(g.ledgers.test.girls.points).toBe(500);
  });
  it('на диск попадает только настоящая игра', () => {
    const g = playing(); g.add(gift({ count: 9 })); const s = g.snapshot(); expect(s.ledger.girls.gifts).toBe(0); expect(s.score.girls).toBe(0);
    g.finish(); expect(g.snapshot().history).toHaveLength(0);
  });
  it('перезагрузка посреди эфира продолжает раунд', () => {
    const g = new Game(settings()); g.add(gift({ origin: 'live', count: 12 })); run(g, 10); const s = JSON.parse(JSON.stringify(g.snapshot())), h = new Game(settings());
    expect(h.restore(s)).toBe(true); expect(h.score.girls).toBe(12); expect(h.phase).toBe('play'); expect(h.time).toBeCloseTo(g.time); expect(h.top('girls')[0].userName).toBe('Anna');
    const old = new Game(settings()); expect(old.restore({ ...s, at: s.at - 3_600_000 })).toBe(false); expect(old.score.girls).toBe(0); expect(old.ledgers.live.girls.gifts).toBe(12);
  });
});

describe('настройки', () => {
  it('мусор заменяется значениями по умолчанию', () => { const s = parseSettings({ roundSeconds: 'x', gifts: [{ name: 'A' }, null], sound: 9, source: 5 }); expect(s.roundSeconds).toBe(DEFAULT_SETTINGS.roundSeconds); expect(s.gifts).toHaveLength(DEFAULT_SETTINGS.gifts.length); expect(s.sound).toBe(1); expect(s.source.mode).toBe('off'); });
});
