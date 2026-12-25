import type { GiftEvent, Origin, Via } from '../core/types';

/** Подарок «как пришёл»: растущий счётчик серии ещё не превращён в прирост */
export interface RawGift {
  userId: string; userName: string; avatar?: string; giftName: string; giftId?: number; coins: number; picture?: string;
  /** Сколько подарков в серии на этот момент */
  repeatCount: number;
  /** Серия завершена (или подарок не умеет в серии) */
  repeatEnd: boolean;
  /** Подарок можно слать очередью */
  streakable: boolean;
  /** Идентификатор серии, если источник его даёт */
  group?: string;
  /** Идентификатор сообщения: защищает от повторной доставки */
  msgId?: string;
}

type Any = Record<string, unknown>;
const obj = (v: unknown): Any => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Any) : {});
const str = (...list: unknown[]): string => {
  for (const x of list) {
    if (typeof x === 'string' && x.trim()) return x.trim();
    if (typeof x === 'number' || typeof x === 'bigint') return String(x);
  }
  return '';
};
const num = (...list: unknown[]): number | undefined => {
  for (const x of list) {
    const n = typeof x === 'string' && x.trim() !== '' ? Number(x) : typeof x === 'bigint' ? Number(x) : x;
    if (typeof n === 'number' && Number.isFinite(n)) return n;
  }
  return undefined;
};
const isUrl = (v: unknown): v is string => typeof v === 'string' && /^https?:\/\//.test(v);
const pic = (...list: unknown[]): string | undefined => {
  for (const x of list) {
    if (isUrl(x)) return x;
    const o = obj(x), inner = Array.isArray(x) ? x : (o.urlList ?? o.url_list ?? o.url ?? o.urls);
    if (Array.isArray(inner)) { const u = inner.find(isUrl); if (u) return u; }
    if (isUrl(inner)) return inner;
  }
  return undefined;
};
const bool = (v: unknown) => v === true || v === 1 || v === '1' || v === 'true';

/**
 * Понимает подарки TikFinity, Euler Stream, tiktok-live-connector v1/v2 и простой формат
 * { user, gift, count, coins } для собственных сервисов. Чужое молча пропускает.
 */
export function normalizeGift(input: unknown): RawGift | null {
  const d = obj(input), user = obj(d.user), g = obj(d.gift), det = obj(d.giftDetails ?? d.extendedGiftInfo);
  const giftName = str(d.giftName, g.name, g.giftName, det.giftName, det.name, typeof d.gift === 'string' ? d.gift : undefined, d.name);
  const giftId = num(d.giftId, g.id, g.gift_id, det.id, d.gift_id);
  if (!giftName && giftId === undefined) return null;
  const userName = str(d.nickname, user.nickname, d.userName, d.username, typeof d.user === 'string' ? d.user : undefined, user.name, d.uniqueId, user.uniqueId, user.displayId) || 'Viewer';
  const userId = str(d.userId, user.userId, user.id, d.uniqueId, user.uniqueId, user.displayId, d.user_id) || userName.toLowerCase();
  const type = num(d.giftType, det.giftType, g.type, g.gift_type), comboFlag = g.combo ?? det.combo;
  const end = d.repeatEnd ?? d.repeat_end;
  const plain = d.repeatCount === undefined && d.comboCount === undefined && d.repeat_count === undefined;
  const count = Math.max(1, Math.floor(num(d.repeatCount, d.repeat_count, d.comboCount, d.count, d.amount) ?? 1));
  const streakable = !plain && (type !== undefined ? type === 1 : comboFlag !== undefined ? bool(comboFlag) : end !== undefined);
  return {
    userId: userId.slice(0, 80), userName: userName.slice(0, 40), giftName: giftName.slice(0, 60), giftId,
    avatar: pic(d.profilePictureUrl, d.avatar, user.profilePictureUrl, user.avatarThumb, user.profilePicture, obj(d.userDetails).profilePictureUrls),
    coins: Math.max(0, num(d.diamondCount, g.diamondCount, g.diamond_count, det.diamondCount, d.coins, d.diamonds) ?? 0),
    picture: pic(d.giftPictureUrl, g.image, g.icon, det.giftImage, det.icon, d.picture),
    repeatCount: Math.min(count, 100_000), repeatEnd: streakable ? bool(end) : true, streakable,
    group: str(d.groupId, d.group_id) || undefined, msgId: str(d.msgId, d.messageId, obj(d.common).msgId) || undefined,
  };
}

/**
 * TikTok присылает серию как растущий счётчик: ×1, ×2, ×3, конец ×3.
 * Засчитываем только прирост: счёт растёт сразу, но ни один подарок не считается дважды.
 */
export class StreakTracker {
  private open = new Map<string, { seen: number; at: number }>();
  private ids = new Map<string, number>();
  private n = 0;
  constructor(private ttl = 20_000) {}

  push(r: RawGift, origin: Origin, via: Via, now = Date.now()): GiftEvent | null {
    if (r.msgId) { if (this.ids.has(r.msgId)) return null; this.ids.set(r.msgId, now); }
    if (++this.n % 256 === 0) this.sweep(now);
    let count = r.repeatCount;
    if (r.streakable) {
      const key = `${r.userId}|${r.giftId ?? r.giftName}|${r.group ?? ''}`, st = this.open.get(key);
      const fresh = !st || now - st.at > this.ttl;
      // счётчик пошёл заново — это уже новая серия
      const seen = !fresh && (r.repeatCount >= st.seen || r.group) ? st.seen : 0;
      count = Math.max(0, r.repeatCount - seen);
      if (r.repeatEnd && !r.group) this.open.delete(key);
      else this.open.set(key, { seen: Math.max(seen, r.repeatCount), at: now });
    }
    if (count <= 0) return null;
    return { id: `${via}-${this.n}`, origin, via, giftName: r.giftName, giftId: r.giftId, coins: r.coins, count, userId: r.userId, userName: r.userName, avatar: r.avatar, picture: r.picture };
  }
  private sweep(now: number) {
    for (const [k, v] of this.open) if (now - v.at > this.ttl) this.open.delete(k);
    for (const [k, at] of this.ids) if (now - at > 120_000) this.ids.delete(k);
  }
}

/** Достаёт подарки из любого сообщения внешнего сервиса: одиночного, пакетного, с обёрткой event/data или без */
export function extractGifts(message: unknown): unknown[] {
  if (Array.isArray(message)) return message.flatMap(extractGifts);
  const m = obj(message), kind = str(m.event, m.type, m.method, m.kind).toLowerCase();
  // Euler Stream присылает пачку: { timestamp, messages: [{ type: 'WebcastGiftMessage', data }] }
  if (!kind && Array.isArray(m.messages)) return m.messages.flatMap(extractGifts);
  // у TikTok есть и другие сообщения про подарки (витрина, галерея, рассылка): это не подарок
  if (kind.startsWith('webcast') && kind !== 'webcastgiftmessage') return [];
  if (kind) {
    if (!/gift/.test(kind)) return [];
    const inner = m.data ?? m.payload;
    return inner && typeof inner === 'object' ? (Array.isArray(inner) ? inner : [inner]) : [m];
  }
  return m.giftName !== undefined || m.giftId !== undefined || m.gift !== undefined ? [m] : [];
}
