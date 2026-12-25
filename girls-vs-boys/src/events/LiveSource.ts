import type { ControlChannel } from '../control/ControlChannel';
import type { Wire } from '../control/wire';
import type { GiftEvent, LinkState, Settings, SourceMode, Via } from '../core/types';
import { extractGifts, normalizeGift, StreakTracker } from './normalize';

/** Просмотр внутри чужой страницы: такие рамки запрещают соединения с программами на компьютере */
const FRAMED = typeof window !== 'undefined' && window.top !== window;
export const HOSTED = typeof location !== 'undefined' && location.protocol === 'https:';

export const cleanName = (s: string) => s.trim().replace(/^https?:\/\/(www\.)?tiktok\.com\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '');
/** Адрес соединения такой же, какой собирает официальный клиент @eulerstream/euler-websocket-sdk */
export const eulerUrl = (name: string, key: string) => `wss://ws.eulerstream.com?${new URLSearchParams({ uniqueId: name, apiKey: key, 'features.bundleEvents': 'true', 'features.schemaVersion': 'v2' })}`;
/** Почему Euler Stream закрыл соединение. wait — через сколько секунд пробовать снова, 0 — без помощи человека не поможет */
const EULER_CLOSE: Record<number, { text: string; wait: number }> = {
  4401: { text: 'Euler Stream не принял ключ. Скопируйте его ещё раз', wait: 0 }, 4403: { text: 'Euler Stream: у этого ключа нет доступа', wait: 0 }, 4400: { text: 'Euler Stream не понял запрос. Проверьте имя аккаунта и ключ', wait: 0 },
  4404: { text: 'Эфир ещё не начался. Ждём, проверка каждые 20 секунд', wait: 20 }, 4005: { text: 'Эфир закончился. Ждём следующий', wait: 20 }, 4429: { text: 'Euler Stream: слишком много подключений сразу. Закройте лишние окна игры', wait: 30 },
};

/** Разрешён ли сайту доступ к программам на этом компьютере. В разных версиях Chrome разрешение называется по-разному, в других браузерах его нет */
async function localNetwork(): Promise<PermissionState | null> {
  if (!HOSTED || !navigator.permissions) return null;
  for (const name of ['loopback-network', 'local-network-access']) try { return (await navigator.permissions.query({ name: name as PermissionName })).state; } catch { /* это имя браузеру незнакомо */ }
  return null;
}
/** Обычный запрос заставляет Chrome показать вопрос о доступе. Само соединение WebSocket спрашивает не во всех версиях */
async function askLocalNetwork(ws: string) {
  if ((await localNetwork()) !== 'prompt') return;
  await fetch(ws.replace(/^ws/, 'http'), { mode: 'no-cors', targetAddressSpace: 'loopback' } as RequestInit).catch(() => {});
}

/**
 * Подарки настоящего эфира. Открытого официального API подарков у TikTok нет, поэтому игра слушает посредника:
 *  — tikfinity: программа TikFinity на этом же компьютере (WebSocket);
 *  — euler: облачный сервис Euler Stream, программа на компьютере не нужна;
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
  private cfg: Settings['source'] = { mode: 'off', username: '', tikfinityUrl: '', eulerKey: '', customUrl: '' };

  constructor(private channel: ControlChannel) {}

  private set(p: Partial<LinkState>) { this.state = { ...this.state, ...p }; this.onState(this.state); }

  /** Переподключается, только если настройки связи действительно изменились */
  apply(cfg: Settings['source'], force = false) {
    const same = (Object.keys(cfg) as Array<keyof typeof cfg>).every((k) => cfg[k] === this.cfg[k]);
    this.cfg = { ...cfg };
    if (!same || force) this.connect();
  }

  connect() {
    this.close(); this.retry = 2000; this.stuck = false;
    const { mode } = this.cfg, my = ++this.run;
    if (mode === 'off') { this.set({ mode, status: 'off', detail: 'Не подключено' }); if (this.channel.serverUp) this.channel.toServer({ t: 'tiktok', action: 'disconnect' }); return; }
    if (FRAMED && !this.channel.serverUp) { this.set({ mode, status: 'error', detail: 'В этом просмотре подключиться к эфиру нельзя. Откройте игру на её сайте' }); return; }
    if (mode === 'bridge') { this.bridge(); return; }
    if (mode === 'euler') { this.euler(my); return; }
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

  private euler(my: number) {
    const name = cleanName(this.cfg.username), key = this.cfg.eulerKey.trim(), mode: SourceMode = 'euler';
    if (!name) { this.set({ mode, status: 'off', detail: 'Впишите имя аккаунта TikTok' }); return; }
    if (!key) { this.set({ mode, status: 'off', detail: 'Впишите ключ Euler Stream' }); return; }
    this.open(eulerUrl(name, key), mode, my);
  }

  private open(url: string, mode: SourceMode, my: number) {
    const who = mode === 'tikfinity' ? 'TikFinity' : mode === 'euler' ? 'Euler Stream' : 'Внешний сервис', via: Via = mode === 'tikfinity' || mode === 'euler' ? mode : 'custom';
    this.set({ mode, status: 'connecting', detail: `${who}: подключаемся…` });
    let ws: WebSocket;
    try { ws = this.ws = new WebSocket(url); } catch { this.set({ status: 'error', detail: `${who}: неверный адрес` }); return; }
    ws.onopen = () => { if (my !== this.run) return; this.retry = 2000; this.set({ status: 'online', detail: `${who} на связи, ждём подарки` }); };
    ws.onmessage = (e) => { if (my === this.run) { this.heard++; this.accept(e.data, via); } };
    if (mode === 'tikfinity') void askLocalNetwork(url);
    ws.onclose = (e) => {
      if (my !== this.run) return;
      const known = mode === 'euler' ? EULER_CLOSE[e.code] : undefined;
      if (known) {
        this.set({ status: known.wait ? 'connecting' : 'error', detail: known.text }); if (!known.wait) { this.stuck = true; return; }
        this.timer = setTimeout(() => { if (my === this.run) this.open(url, mode, my); }, known.wait * 1000); return;
      }
      this.set({ status: 'error', detail: mode === 'tikfinity' ? 'TikFinity не отвечает. Откройте программу TikFinity на этом компьютере' : `${who}: нет связи, пробуем снова` });
      if (mode === 'tikfinity') void localNetwork().then((s) => { if (my === this.run && this.state.status === 'error' && s === 'denied') this.set({ detail: 'Браузер не пускает игру к TikFinity. Нажмите на значок слева от адреса сайта и разрешите доступ к приложениям на этом устройстве' }); });
      this.timer = setTimeout(() => { if (my === this.run) this.open(url, mode, my); }, this.retry);
      this.retry = Math.min(this.retry * 1.6, 30_000);
    };
  }
  /** Телефон на время другого приложения останавливает страницу, и связь может оборваться без предупреждения */
  sleep() { this.asleep = Date.now(); }
  /** Вернулись в игру: не ждём очередной попытки. Если связь на вид цела, но служба молчит, подключаемся заново */
  wake() {
    const { mode } = this.cfg; if (mode === 'off' || mode === 'bridge' || this.stuck) return;
    if (!this.ws || this.ws.readyState > 1) { this.connect(); return; }
    if (mode !== 'euler' || Date.now() - this.asleep < 10_000) return;
    const my = this.run, from = this.heard; setTimeout(() => { if (my === this.run && this.heard === from) this.connect(); }, 8000);
  }
  private asleep = 0; private heard = 0;
  /** Посредник отказал насовсем, например не принял ключ: повторять без человека бесполезно */
  private stuck = false;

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
