import { describe, expect, it } from 'vitest';
import { settingsFromLink, streamLink } from '../src/config/link';
import { DEFAULT_SETTINGS, parseSettings } from '../src/config/settings';
import type { Settings } from '../src/core/types';

const PAGE = 'https://game.example/?panel=1#x', make = (p: Partial<Settings>) => parseSettings({ ...structuredClone(DEFAULT_SETTINGS), ...p }), back = (s: Settings) => settingsFromLink(new URL(streamLink(PAGE, s)).searchParams);

describe('ссылка для эфира', () => {
  it('начальные настройки дают короткий адрес', () => { expect(streamLink(PAGE, make({ source: { ...DEFAULT_SETTINGS.source, mode: 'tikfinity' } }))).toBe('https://game.example/?obs=1&src=tikfinity'); });
  it('все изменения возвращаются из ссылки такими же', () => {
    const gifts = structuredClone(DEFAULT_SETTINGS.gifts).filter((g) => g.id !== 'lion'); gifts[0] = { ...gifts[0], team: 'boys', points: 25 }; gifts.push({ id: 'новый', name: 'Сердце ❤ Ярослава', team: 'girls', coins: 5, points: null, icon: 'gift', aliases: ['x+y/z?'], enabled: true, onScreen: true });
    const s = make({ goal: 5000, limitSeconds: 180, voice: false, music: 0, safeTop: 200, gifts, source: { ...DEFAULT_SETTINGS.source, mode: 'euler', username: 'kira.live', eulerKey: 'ab+c/=&1' } }), got = back(s)!;
    const byId = (l: typeof gifts) => [...l].sort((a, b) => a.id.localeCompare(b.id)); expect(byId(got.gifts)).toEqual(byId(gifts)); expect(streamLink(PAGE, s).length).toBeLessThan(900); expect({ ...got, gifts: [] }).toEqual({ ...s, gifts: [] });
  });
  it('без настроек в адресе игра берёт сохранённые', () => { expect(settingsFromLink(new URLSearchParams('obs=1'))).toBeNull(); });
  it('испорченная ссылка не ломает игру', () => { expect(settingsFromLink(new URLSearchParams('obs=1&src=чужое&cfg=%%%'))).toEqual(DEFAULT_SETTINGS); expect(settingsFromLink(new URLSearchParams('cfg=W10'))).toEqual(DEFAULT_SETTINGS); });
  it('ключ не попадает в ссылку для TikFinity', () => { expect(streamLink(PAGE, make({ source: { ...DEFAULT_SETTINGS.source, mode: 'tikfinity', eulerKey: 'secret', username: 'kira' } }))).not.toMatch(/secret|kira/); });
});

describe('настройки первой версии', () => {
  it('победитель стоит меньше, следующий раунд идёт сам', () => { expect(parseSettings({ v: 1, resultSeconds: 12, autoNext: false, goal: 500 })).toMatchObject({ v: 2, resultSeconds: 7, autoNext: true, goal: 500 }); });
  it('своё число секунд остаётся', () => { expect(parseSettings({ v: 1, resultSeconds: 20 }).resultSeconds).toBe(20); });
  it('во второй версии выбор человека не трогаем', () => { expect(parseSettings({ v: 2, resultSeconds: 12, autoNext: false })).toMatchObject({ resultSeconds: 12, autoNext: false }); });
});
