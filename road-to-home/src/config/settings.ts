import type { Settings } from '../core/types';
import { DEFAULT_GIFTS } from './gifts';

export const DEFAULT_SETTINGS: Settings = {
  rev: 0,
  gifts: DEFAULT_GIFTS,
  fallback: { enabled: true, metersPerCoin: 10 },
  baseSpeed: 90, autoEvents: true, eventIntervalSec: 150, trafficEnabled: true, dayMinutes: 24,
  audio: { enabled: true, master: 0.8, music: 0.45, engine: 0.5, ambience: 0.6, sfx: 0.9 },
  video: { quality: 'medium', autoScale: true, bloom: true, ao: true, particles: 1, shake: true, cinematicCamera: true, viewDistance: 1 },
  hud: { scale: 1, safeTop: 8, safeBottom: 20, showLegend: true, showLeaders: true, showFeed: true },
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
export const mergeSettings = (saved: unknown): Settings => merge(cloneDefaults(), saved);
