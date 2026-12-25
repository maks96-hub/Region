import type { GiftRule, Settings } from '../core/types';
import { DEFAULT_SETTINGS, parseSettings } from './settings';

/**
 * Ссылка для эфира. У браузера внутри OBS и TikTok LIVE Studio своя память: настройки из панели туда не попадают,
 * поэтому ссылка несёт их в себе. В неё записывается только то, что отличается от начальных настроек.
 */
const PLAIN = ['goal', 'limitSeconds', 'resultSeconds', 'autoNext', 'overtime', 'unknown', 'safeTop', 'safeBottom', 'showGifts', 'sound', 'music', 'voice', 'quality'] as const;
interface Packed { [k: string]: unknown; gifts?: GiftRule[]; gone?: string[] }

const pack = (v: unknown) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(v)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpack = (s: string): unknown => { try { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))); } catch { return null; } };
/** Порядок полей у сохранённого подарка и у начального разный, поэтому сравниваем по полям */
const same = (a: GiftRule, b?: GiftRule) => !!b && (Object.keys(a) as Array<keyof GiftRule>).every((k) => String(a[k]) === String(b[k]));

function diff(s: Settings): Packed {
  const d = DEFAULT_SETTINGS, out: Packed = {}; for (const k of PLAIN) if (s[k] !== d[k]) out[k] = s[k];
  const was = new Map(d.gifts.map((g) => [g.id, g])), changed = s.gifts.filter((g) => !same(g, was.get(g.id))), gone = d.gifts.filter((g) => !s.gifts.some((x) => x.id === g.id)).map((g) => g.id);
  if (changed.length) out.gifts = changed; if (gone.length) out.gone = gone;
  return out;
}

export function streamLink(page: string, s: Settings): string {
  const url = new URL(page); url.search = ''; url.hash = ''; const q = new URLSearchParams({ obs: '1' }), { mode, username, eulerKey, tikfinityUrl, customUrl } = s.source;
  if (mode !== 'off') q.set('src', mode);
  if (mode === 'tikfinity' && tikfinityUrl !== DEFAULT_SETTINGS.source.tikfinityUrl) q.set('url', tikfinityUrl);
  if (mode === 'custom') q.set('url', customUrl); if (mode === 'euler' || mode === 'bridge') q.set('user', username); if (mode === 'euler') q.set('key', eulerKey);
  const more = diff(s); if (Object.keys(more).length) q.set('cfg', pack(more));
  return `${url}?${q}`;
}

/** Настройки из ссылки. null — в адресе их нет, игра берёт сохранённые в этом браузере */
export function settingsFromLink(q: URLSearchParams): Settings | null {
  if (!q.has('src') && !q.has('cfg')) return null;
  const raw = unpack(q.get('cfg') ?? ''), more = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Packed, d = DEFAULT_SETTINGS, mode = q.get('src') ?? 'off', url = q.get('url');
  const list = Array.isArray(more.gifts) ? more.gifts : [], gone = Array.isArray(more.gone) ? more.gone : [];
  const gifts = [...d.gifts.filter((g) => !gone.includes(g.id)).map((g) => list.find((x) => x?.id === g.id) ?? g), ...list.filter((x) => !d.gifts.some((g) => g.id === x?.id))];
  return parseSettings({ ...d, ...more, v: d.v, gifts, source: { ...d.source, mode, username: q.get('user') ?? '', eulerKey: q.get('key') ?? '', ...(url && mode === 'tikfinity' ? { tikfinityUrl: url } : {}), ...(url && mode === 'custom' ? { customUrl: url } : {}) } });
}
