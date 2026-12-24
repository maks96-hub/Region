import type { GiftEvent, ViewerStats } from '../core/types';

const LIMIT = 3000;
/** Рейтинг зрителей: кто больше подарил, кто дальше продвинул машину, кто сильнее мешал */
export class Leaderboard {
  private map = new Map<string, ViewerStats>(); totalGifts = 0; totalCoins = 0;
  add(ev: GiftEvent, coins: number, meters: number, now: number) {
    let v = this.map.get(ev.userId); if (!v) { v = { id: ev.userId, name: ev.userName, avatar: ev.avatar, coins: 0, gifts: 0, forward: 0, backward: 0, last: 0 }; this.map.set(ev.userId, v); if (this.map.size > LIMIT) this.trim(); }
    v.name = ev.userName; if (ev.avatar) v.avatar = ev.avatar; v.coins += coins * ev.count; v.gifts += ev.count; if (meters > 0) v.forward += meters; else v.backward -= meters; v.last = now; this.totalGifts += ev.count; this.totalCoins += coins * ev.count; return v;
  }
  get size() { return this.map.size; }
  top(n = 5) { return this.pick(n, (a, b) => b.coins - a.coins || b.gifts - a.gifts || b.last - a.last, (v) => v.gifts > 0); }
  helpers(n = 5) { return this.pick(n, (a, b) => b.forward - a.forward, (v) => v.forward > 0); }
  saboteurs(n = 5) { return this.pick(n, (a, b) => b.backward - a.backward, (v) => v.backward > 0); }
  private pick(n: number, cmp: (a: ViewerStats, b: ViewerStats) => number, ok: (v: ViewerStats) => boolean) { return [...this.map.values()].filter(ok).sort(cmp).slice(0, n).map((v) => ({ ...v })); }
  private trim() { const keep = [...this.map.values()].sort((a, b) => b.coins - a.coins || b.last - a.last).slice(0, Math.floor(LIMIT * 0.8)); this.map = new Map(keep.map((v) => [v.id, v])); }
  /** Убрать следы проверки: реальные зрители остаются */
  clearTest() { for (const [k, v] of this.map) if (k.startsWith('test:')) { this.totalGifts = Math.max(0, this.totalGifts - v.gifts); this.totalCoins = Math.max(0, this.totalCoins - v.coins); this.map.delete(k); } }
  reset() { this.map.clear(); this.totalGifts = 0; this.totalCoins = 0; }
  dump() { return { viewers: [...this.map.values()].sort((a, b) => b.coins - a.coins).slice(0, 500), totalGifts: this.totalGifts, totalCoins: this.totalCoins }; }
  load(d: Partial<ReturnType<Leaderboard['dump']>> | undefined) { if (!d) return; this.reset(); for (const v of d.viewers ?? []) if (v && typeof v.id === 'string') this.map.set(v.id, { ...v }); this.totalGifts = d.totalGifts ?? 0; this.totalCoins = d.totalCoins ?? 0; }
}
