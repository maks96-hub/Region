import type { ControlChannel } from '../control/ControlChannel';
import type { Wire } from '../control/wire';
import type { GiftEvent, LinkState, Settings, SourceMode, Via } from '../core/types';
import { extractGifts, normalizeGift, StreakTracker } from './normalize';

/** Просмотр внутри чужой страницы: такие рамки запрещают соединения с программами на компьютере */
const FRAMED = typeof window !== 'undefined' && window.top !== window;
export const HOSTED = typeof location !== 'undefined' && location.protocol === 'https:';

/**
 * Подарки настоящего эфира. Открытого официального API подарков у TikTok нет, поэтому игра слушает посредника:
 *  — tikfinity: программа TikFinity на этом же компьютере (WebSocket);
 *  — bridge: свой сервер из папки server, который читает эфир через tiktok-live-connector;
 *  — custom: любой другой сервис с WebSocket.
 * Новый способ добавляется сюда же: достаточно вызвать accept() с сообщением.
 * Нет связи — статус честно говорит об этом, подарки не выдумываются.
 */
export class LiveSource {
  state: LinkState = { mode: 'off', status: 'off', detail: 'Не подключено', received: 0, lastGift: null };
  onGift: (e: GiftEvent) => void = () => {};
  onState: (s: LinkState) => void = () => {};
  private ws: WebSocket | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private retry = 2000;
  private run = 0;
  private tracker = new StreakTracker();
  private cfg: Settings['source'] = { mode: 'off', username: '', tikfinityUrl: '', customUrl: '' };

  constructor(private channel: ControlChannel) {}

  private set(p: Partial<LinkState>) { this.state = { ...this.state, ...p }; this.onState(this.state); }

  /** Переподключается, только если настройки связи действительно изменились */
  apply(cfg: Settings['source'], force = false) {
    const same = (Object.keys(cfg) as Array<keyof typeof cfg>).every((k) => cfg[k] === this.cfg[k]);
    this.cfg = { ...cfg };
    if (!same || force) this.connect();
  }

  connect() {
    this.close(); this.retry = 2000;
    const { mode } = this.cfg, my = ++this.run;
    if (mode === 'off') { this.set({ mode, status: 'off', detail: 'Не подключено' }); if (this.channel.serverUp) this.channel.toServer({ t: 'tiktok', action: 'disconnect' }); return; }
    if (FRAMED && !this.channel.serverUp) { this.set({ mode, status: 'error', detail: 'В этом просмотре подключиться к эфиру нельзя. Запустите игру на своём компьютере командой npm run play' }); return; }
    if (mode === 'bridge') { this.bridge(); return; }
    const url = (mode === 'tikfinity' ? this.cfg.tikfinityUrl : this.cfg.customUrl).trim();
    if (!url) { this.set({ mode, status: 'off', detail: 'Укажите адрес WebSocket' }); return; }
    if (!/^wss?:\/\//.test(url)) { this.set({ mode, status: 'error', detail: 'Адрес должен начинаться с ws:// или wss://' }); return; }
    this.open(url, mode, my);
  }

  private bridge() {
    const name = this.cfg.username.trim().replace(/^@/, ''), mode: SourceMode = 'bridge';
    if (!this.channel.serverUp) { this.set({ mode, status: 'error', detail: HOSTED ? 'На сайте этот способ не работает: выберите TikFinity или запустите игру на компьютере' : 'Сервер игры не запущен. Запустите игру командой npm start' }); return; }
    if (!name) { this.set({ mode, status: 'off', detail: 'Впишите имя аккаунта TikTok' }); return; }
    this.set({ mode, status: 'connecting', detail: `Подключаемся к эфиру @${name}…` });
    this.channel.toServer({ t: 'tiktok', action: 'connect', username: name });
  }

  private open(url: string, mode: SourceMode, my: number) {
    const who = mode === 'tikfinity' ? 'TikFinity' : 'Внешний сервис', via: Via = mode === 'tikfinity' ? 'tikfinity' : 'custom';
    this.set({ mode, status: 'connecting', detail: `${who}: подключаемся…` });
    let ws: WebSocket;
    try { ws = this.ws = new WebSocket(url); } catch { this.set({ status: 'error', detail: `${who}: неверный адрес` }); return; }
    ws.onopen = () => { if (my !== this.run) return; this.retry = 2000; this.set({ status: 'online', detail: `${who} на связи, ждём подарки` }); };
    ws.onmessage = (e) => { if (my === this.run) this.accept(e.data, via); };
    ws.onclose = () => {
      if (my !== this.run) return;
      this.set({ status: 'error', detail: mode === 'tikfinity' ? `TikFinity не отвечает. Откройте программу TikFinity на этом компьютере${HOSTED ? ' и разрешите сайту доступ к локальной сети' : ''}` : 'Нет связи с внешним сервисом, пробуем снова' });
      this.timer = setTimeout(() => { if (my === this.run) this.open(url, mode, my); }, this.retry);
      this.retry = Math.min(this.retry * 1.6, 30_000);
    };
  }
  private close() {
    this.run++; clearTimeout(this.timer);
    const w = this.ws; this.ws = null;
    if (w) { w.onclose = w.onmessage = w.onopen = null; w.close(); }
  }

  /** Разбирает сообщение посредника. Мусор и чужие события пропускаются молча */
  accept(data: unknown, via: Via): number {
    let msg = data;
    if (typeof data === 'string') { if (data.length > 2_000_000) return 0; try { msg = JSON.parse(data); } catch { return 0; } }
    let n = 0, last = '';
    for (const raw of extractGifts(msg)) {
      const g = normalizeGift(raw), e = g && this.tracker.push(g, 'live', via);
      if (!e) continue;
      n += e.count; last = `${e.giftName || `№ ${e.giftId}`} ×${e.count}, ${e.userName}`; this.onGift(e);
    }
    if (n) this.set({ received: this.state.received + n, lastGift: last });
    return n;
  }

  /** Сообщения своего сервера: подарки из эфира и чужие запросы POST /api/gift */
  onWire(m: Wire) {
    if (m.t === 'gift') { if (m.via === 'webhook' || this.cfg.mode === 'bridge') this.accept({ event: 'gift', data: m.data }, m.via); }
    else if (m.t === 'tiktok-status' && this.cfg.mode === 'bridge') this.set({ mode: 'bridge', status: m.status, detail: m.detail });
  }
  serverChanged(up: boolean) {
    if (this.cfg.mode !== 'bridge') return;
    if (up) this.connect(); else this.set({ status: 'error', detail: 'Сервер игры отключился' });
  }
  dispose() { this.close(); }
}
