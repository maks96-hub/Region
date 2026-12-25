import type { Wire } from './wire';

type Envelope = Wire & { id?: string };

/**
 * Связь окна игры с панелью управления.
 * В одном браузере хватает BroadcastChannel. Если игра запущена через свой сервер,
 * сообщения идут ещё и через него: тогда игра может стоять в OBS, а панель — открыта на телефоне.
 */
export class ControlChannel {
  serverUp = false;
  onMessage: (m: Wire) => void = () => {};
  onServer: (up: boolean) => void = () => {};
  private bc: BroadcastChannel | null = null;
  private ws: WebSocket | null = null;
  private seen = new Set<string>();
  private wait = 1000;
  private dead = false;
  private n = 0;
  private readonly me = Math.random().toString(36).slice(2, 10);

  constructor(private role: 'game' | 'panel') {
    if (typeof BroadcastChannel !== 'undefined') { this.bc = new BroadcastChannel('girls-vs-boys'); this.bc.onmessage = (e) => this.take(e.data as Envelope); }
    void this.findServer();
  }

  /** Свой сервер есть, только если страницу отдал он сам (или разработка с прокси) */
  private async findServer() {
    if (location.protocol !== 'http:') return; // на сайте в интернете своего сервера нет
    try {
      const r = await fetch('/api/health', { cache: 'no-store' });
      if (r.ok && ((await r.json()) as { app?: string }).app === 'girls-vs-boys') this.open();
    } catch { /* сайт без сервера: работаем в пределах браузера */ }
  }
  private open() {
    if (this.dead) return;
    const ws = (this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?role=${this.role}`));
    ws.onopen = () => { this.wait = 1000; this.serverUp = true; this.onServer(true); };
    ws.onmessage = (e) => { try { this.take(JSON.parse(String(e.data)) as Envelope); } catch { /* не наше сообщение */ } };
    ws.onclose = () => {
      if (this.serverUp) { this.serverUp = false; this.onServer(false); }
      if (!this.dead) setTimeout(() => this.open(), this.wait);
      this.wait = Math.min(this.wait * 1.6, 10_000);
    };
  }
  /** Одно сообщение может прийти двумя путями */
  private take(m: Envelope) {
    if (!m || typeof m !== 'object') return;
    if (m.id) { if (this.seen.has(m.id)) return; this.seen.add(m.id); if (this.seen.size > 500) this.seen.delete(this.seen.values().next().value!); }
    this.onMessage(m);
  }
  send(m: Wire) {
    const id = `${this.me}-${++this.n}`; this.seen.add(id);
    this.bc?.postMessage({ ...m, id });
    if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ ...m, id }));
  }
  toServer(m: Wire) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  dispose() { this.dead = true; this.bc?.close(); this.ws?.close(); }
}
