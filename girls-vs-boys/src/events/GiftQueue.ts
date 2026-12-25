import type { GiftEvent } from '../core/types';

/**
 * Очередь между источником и игрой. Источник может прислать тысячи событий за миг,
 * поэтому за кадр обрабатывается столько, сколько укладывается в отведённое время, остальное ждёт.
 * Ни одно событие не выбрасывается: одинаковые подарки одного зрителя складываются в одно.
 */
export class GiftQueue {
  private items: GiftEvent[] = [];
  private head = 0;
  private tail = new Map<string, GiftEvent>();
  received = 0; merged = 0; peak = 0;

  get size() { return this.items.length - this.head; }
  push(e: GiftEvent) {
    this.received++;
    const key = `${e.origin}|${e.userId}|${e.giftName}|${e.giftId ?? ''}|${e.coins}`, same = this.tail.get(key);
    if (same) { same.count += e.count; this.merged++; return; }
    const own = { ...e }; this.tail.set(key, own); this.items.push(own); this.peak = Math.max(this.peak, this.size);
  }
  drain(use: (e: GiftEvent) => void, budgetMs = 3) {
    if (!this.size) return;
    const until = performance.now() + budgetMs;
    let n = 0;
    while (this.head < this.items.length) {
      const e = this.items[this.head++];
      this.tail.delete(`${e.origin}|${e.userId}|${e.giftName}|${e.giftId ?? ''}|${e.coins}`);
      use(e);
      if ((++n & 31) === 0 && performance.now() > until) break;
    }
    if (this.head === this.items.length) { this.items.length = 0; this.head = 0; }
    else if (this.head > 4096) { this.items.splice(0, this.head); this.head = 0; }
  }
  clear() { this.items.length = 0; this.head = 0; this.tail.clear(); }
}
