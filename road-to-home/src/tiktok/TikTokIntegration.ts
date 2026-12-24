import type { GiftEvent, IntegrationState, Settings } from '../core/types';
import type { ControlChannel, Wire } from '../control/ControlChannel';
import { HOSTED } from '../core/env';
import { extractGifts, normalizeGift, StreakTracker } from './normalize';

/**
 * Приём подарков из TikTok LIVE. У TikTok нет открытого официального API подарков, поэтому игра
 * не ходит в TikTok сама, а слушает посредника: программу TikFinity, свой сервер-мост или любой WebSocket.
 * Если связи нет, статус честно показывает «не подключено» — подарки никогда не выдумываются.
 */
export class TikTokIntegration {
  state: IntegrationState = { mode: 'off', status: 'off', detail: 'Не подключено', received: 0, lastGift: null };
  private ws: WebSocket | null = null; private timer = 0; private retry = 2000; private tracker = new StreakTracker(); private st: Settings['tiktok'] | null = null; private gen = 0;
  onGift: ((g: GiftEvent) => void) | null = null; onState: ((s: IntegrationState) => void) | null = null;
  constructor(private channel: ControlChannel) {}

  private set(p: Partial<IntegrationState>) { this.state = { ...this.state, ...p }; this.onState?.(this.state); }
  /** Применяет настройки; переподключается, только если изменилось что-то важное */
  apply(t: Settings['tiktok'], force = false) { const same = this.st && this.st.mode === t.mode && this.st.username === t.username && this.st.tikfinityUrl === t.tikfinityUrl && this.st.customUrl === t.customUrl; this.st = { ...t }; if (!same || force) this.connect(); }

  connect() {
    const t = this.st; if (!t) return; this.stop(); const my = ++this.gen; this.retry = 2000;
    if (t.mode === 'off') { this.set({ mode: 'off', status: 'off', detail: 'Не подключено' }); if (this.channel.serverUp) this.channel.send({ t: 'tiktok', action: 'disconnect' }); return; }
    if (t.mode === 'bridge') return this.bridge();
    const url = (t.mode === 'tikfinity' ? t.tikfinityUrl : t.customUrl).trim();
    if (!url) { this.set({ mode: t.mode, status: 'off', detail: 'Не указан адрес WebSocket' }); return; }
    if (!/^wss?:\/\//.test(url)) { this.set({ mode: t.mode, status: 'error', detail: 'Адрес должен начинаться с ws:// или wss://' }); return; }
    this.open(url, my);
  }
  private bridge() {
    const name = this.st!.username.trim().replace(/^@/, '');
    if (!this.channel.serverUp) { this.set({ mode: 'bridge', status: 'error', detail: HOSTED ? 'На сайте этот способ не работает. Выберите «Через TikFinity»' : 'Сервер-мост не запущен. Запустите игру командой npm start' }); return; }
    if (!name) { this.set({ mode: 'bridge', status: 'off', detail: 'Укажите имя аккаунта TikTok' }); return; }
    this.set({ mode: 'bridge', status: 'connecting', detail: `Подключаемся к эфиру @${name}…` }); this.channel.send({ t: 'tiktok', action: 'connect', username: name });
  }
  private open(url: string, my: number) {
    const mode = this.st!.mode, who = mode === 'tikfinity' ? 'TikFinity' : 'Внешний сервис'; this.set({ mode, status: 'connecting', detail: `${who}: подключаемся…` }); let ws: WebSocket;
    try { ws = this.ws = new WebSocket(url); } catch { this.set({ status: 'error', detail: `${who}: неверный адрес` }); return; }
    ws.onopen = () => { if (my !== this.gen) return; this.retry = 2000; this.set({ status: 'online', detail: `${who} на связи, ждём подарки` }); };
    ws.onmessage = (e) => { if (my === this.gen) this.accept(e.data, mode === 'tikfinity' ? 'tikfinity' : 'custom'); };
    ws.onclose = () => { if (my !== this.gen) return; this.set({ status: 'error', detail: mode === 'tikfinity' ? `TikFinity не отвечает. Откройте программу TikFinity на этом компьютере${HOSTED ? '. Если браузер спросит про доступ к локальной сети, разрешите' : ''}` : 'Нет связи с внешним сервисом, пробуем снова' }); this.timer = window.setTimeout(() => my === this.gen && this.open(url, my), this.retry); this.retry = Math.min(this.retry * 1.6, 30_000); };
  }
  private stop() { this.gen++; clearTimeout(this.timer); const w = this.ws; this.ws = null; if (w) { w.onclose = w.onmessage = w.onopen = null; w.close(); } }

  /** Разбирает сообщение посредника. Мусор и чужие события пропускаются молча */
  accept(data: unknown, source: GiftEvent['source']) {
    let msg: unknown = data; if (typeof data === 'string') { if (data.length > 2_000_000) return 0; try { msg = JSON.parse(data); } catch { return 0; } } let n = 0;
    for (const raw of extractGifts(msg)) { const g = normalizeGift(raw); if (!g) continue; const ev = this.tracker.push(g, source); if (!ev) continue; n++; this.set({ received: this.state.received + ev.count, lastGift: `${ev.giftName || `№ ${ev.giftId}`} ×${ev.count}` }); this.onGift?.(ev); } return n;
  }
  /** Сообщения своего сервера */
  onWire(m: Wire) {
    if (m.t === 'gift' && this.st && this.st.mode !== 'off') { if (m.source === 'bridge' && this.st.mode !== 'bridge') return; this.accept({ event: 'gift', data: m.data }, m.source); }
    else if (m.t === 'tiktok-status' && this.st?.mode === 'bridge') this.set({ mode: 'bridge', status: m.status, detail: m.detail });
  }
  serverChanged(up: boolean) { if (this.st?.mode === 'bridge') { if (up) this.connect(); else this.set({ status: 'error', detail: 'Сервер-мост отключился' }); } }
  dispose() { this.stop(); }
}
