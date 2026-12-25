import type { GiftRule, Settings } from '../core/types';
import { clamp } from '../core/math';
import { DEFAULT_GIFTS } from './gifts';

export const DEFAULT_SETTINGS: Settings = {
  v: 2,
  goal: 1000,
  limitSeconds: 0,
  resultSeconds: 7,
  autoNext: true,
  overtime: true,
  unknown: 'viewer-team',
  gifts: DEFAULT_GIFTS,
  safeTop: 120,
  safeBottom: 0,
  showGifts: true,
  sound: 0.8,
  music: 0.35,
  voice: true,
  quality: 'auto',
  source: { mode: 'off', username: '', tikfinityUrl: 'ws://localhost:21213/', eulerKey: '', customUrl: '' },
};

const n = (v: unknown, d: number, a: number, b: number) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : d);
const s = (v: unknown, d: string, max = 200) => (typeof v === 'string' ? v.slice(0, max) : d);
const b = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const one = <T extends string>(v: unknown, list: readonly T[], d: T) => (list.includes(v as T) ? (v as T) : d);

function rule(raw: unknown): GiftRule | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const name = s(r.name, '', 60).trim();
  if (!name || (r.team !== 'girls' && r.team !== 'boys')) return null;
  return {
    id: s(r.id, name.toLowerCase(), 60), name, team: r.team,
    aliases: Array.isArray(r.aliases) ? r.aliases.filter((x): x is string => typeof x === 'string').map((x) => x.slice(0, 60)).slice(0, 20) : [],
    coins: Math.round(n(r.coins, 1, 1, 1_000_000)), points: typeof r.points === 'number' && Number.isFinite(r.points) ? Math.round(clamp(r.points, 0, 1_000_000)) : null,
    icon: s(r.icon, 'gift', 500), enabled: b(r.enabled, true), onScreen: b(r.onScreen, false),
  };
}

/** Настройки могли прийти из файла или старой версии: всё непонятное заменяется значением по умолчанию */
export function parseSettings(raw: unknown): Settings {
  const d = DEFAULT_SETTINGS, r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const src = (r.source && typeof r.source === 'object' ? r.source : {}) as Record<string, unknown>;
  // в первой версии победитель стоял на экране 12 секунд. Кто менял это число сам, у того оно остаётся
  const old = r.v !== 2 && r.v !== undefined;
  const gifts = Array.isArray(r.gifts) ? r.gifts.map(rule).filter((x): x is GiftRule => !!x).slice(0, 200) : [];
  return {
    v: 2,
    goal: Math.round(n(r.goal, d.goal, 10, 1_000_000)), limitSeconds: r.limitSeconds === 0 ? 0 : Math.round(n(r.limitSeconds, d.limitSeconds, 10, 3600)), resultSeconds: old && r.resultSeconds === 12 ? d.resultSeconds : Math.round(n(r.resultSeconds, d.resultSeconds, 6, 60)),
    autoNext: old ? d.autoNext : b(r.autoNext, d.autoNext), overtime: b(r.overtime, d.overtime),
    unknown: one(r.unknown, ['viewer-team', 'girls', 'boys', 'ignore'] as const, d.unknown),
    gifts: gifts.length ? gifts : structuredClone(d.gifts),
    safeTop: Math.round(n(r.safeTop, d.safeTop, 0, 320)), safeBottom: Math.round(n(r.safeBottom, d.safeBottom, 0, 600)),
    showGifts: b(r.showGifts, d.showGifts), sound: n(r.sound, d.sound, 0, 1), music: n(r.music, d.music, 0, 1), voice: b(r.voice, d.voice),
    quality: one(r.quality, ['auto', 'high', 'low'] as const, d.quality),
    source: { mode: one(src.mode, ['off', 'tikfinity', 'euler', 'bridge', 'custom'] as const, d.source.mode), username: s(src.username, '', 60), tikfinityUrl: s(src.tikfinityUrl, d.source.tikfinityUrl), eulerKey: s(src.eulerKey, '').trim(), customUrl: s(src.customUrl, '') },
  };
}
