import type { GiftRule, Settings } from '../core/types';
import { DEFAULT_GIFTS } from './gifts';

export const DEFAULT_SETTINGS: Settings = {
  rev: 0, v: 2,
  gifts: DEFAULT_GIFTS,
  fallback: { enabled: true, metersPerCoin: 10 },
  baseSpeed: 90, autoEvents: true, eventIntervalSec: 150, trafficEnabled: true, dayMinutes: 24,
  audio: { enabled: true, master: 0.8, music: 0.45, engine: 0.5, ambience: 0.6, sfx: 0.9 },
  video: { quality: 'medium', autoScale: true, bloom: true, ao: true, particles: 1, shake: true, cinematicCamera: true, viewDistance: 1 },
  hud: { scale: 1, safeTop: 8, safeBottom: 20, showLegend: false, showLocation: false, showLeaders: true, showFeed: true },
  tiktok: { mode: 'off', username: '', tikfinityUrl: 'ws://localhost:21213/', customUrl: '', autoConnect: true },
};

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
/** Накладывает сохранённое поверх стандартного: новые поля получают значения по умолчанию, чужие типы отбрасываются */
export function merge<T>(base: T, saved: unknown): T {
  if (!isObj(base) || !isObj(saved)) return (saved !== undefined && saved !== null && typeof saved === typeof base && Array.isArray(saved) === Array.isArray(base) ? saved : base) as T;
  const out: Record<string, unknown> = { ...base };
  for (const k of Object.keys(base)) out[k] = merge((base as Record<string, unknown>)[k], saved[k]);
  return out as T;
}
export const cloneDefaults = (): Settings => structuredClone(DEFAULT_SETTINGS);

/** Настройки из прошлых версий. Меняем только то, что стример не трогал сам: свои числа и подарки остаются как были */
function upgrade(s: Record<string, unknown>): Record<string, unknown> {
  if (typeof s.v === 'number' && s.v >= 2) return s;
  const out: Record<string, unknown> = { ...s, v: 2 };
  // цены подарков теперь показывает панель самого TikTok, поэтому свой прайс и указатель локации убраны с экрана
  if (isObj(s.hud)) out.hud = { ...s.hud, showLegend: false, showLocation: false };
  if (Array.isArray(s.gifts)) {
    const was = (g: GiftRule, id: string, m: number) => g?.id === id && g.actions?.length === 1 && g.actions[0].type === 'move' && g.actions[0].meters === m, to = (g: GiftRule, meters: number): GiftRule => ({ ...g, actions: [{ type: 'move', meters }] });
    const list = (s.gifts as GiftRule[]).map((g) => (was(g, 'rose', -100) ? to(g, 100) : was(g, 'donut', 100) ? to(g, 1000) : g)), gg = DEFAULT_GIFTS.find((g) => g.id === 'gg')!, has = (g: GiftRule) => [g?.id, g?.name, ...(g?.aliases ?? [])].some((n) => String(n).trim().toLowerCase() === 'gg');
    if (list.length && !list.some(has)) list.splice(list.findIndex((g) => g.id === 'rose') + 1, 0, structuredClone(gg)); out.gifts = list;
  }
  return out;
}
export const mergeSettings = (saved: unknown): Settings => merge(cloneDefaults(), isObj(saved) ? upgrade(saved) : saved);
