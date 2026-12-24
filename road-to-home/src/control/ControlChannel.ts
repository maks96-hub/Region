import type { Command, GameSnapshot, Settings } from '../core/types';

/** Сообщения между окном игры, панелью управления и сервером-мостом */
export type Wire =
  | { t: 'cmd'; cmd: Command } | { t: 'snap'; snap: GameSnapshot } | { t: 'settings'; settings: Settings } | { t: 'hello'; role: Role } | { t: 'bye' }
  | { t: 'gift'; source: 'bridge' | 'webhook'; data: unknown } | { t: 'tiktok'; action: 'connect' | 'disconnect'; username?: string } | { t: 'tiktok-status'; status: 'off' | 'connecting' | 'online' | 'error'; detail: string };
export type Role = 'game' | 'admin';
type Packet = Wire & { id: string; from: string };

/**
 * Связывает окна двумя путями сразу: BroadcastChannel (вкладки одного браузера) и WebSocket через свой сервер
 * (OBS, телефон, второй компьютер). Дубликаты отсекаются по номеру сообщения.
 */
export class ControlChannel {
  readonly id = Math.random().toString(36).slice(2, 10); private bc: BroadcastChannel | null = null; private ws: WebSocket | null = null; private seen: string[] = []; private n = 0; private retry = 1000; private closed = false; private timer = 0;
  onMessage: ((m: Wire, from: string) => void) | null = null; onServer: ((up: boolean) => void) | null = null;
  constructor(readonly role: Role) { try { this.bc = new BroadcastChannel('road-to-home'); this.bc.onmessage = (e) => this.take(e.data as Packet); } catch { /* старый браузер: остаётся сервер */ } }
  get serverUp() { return this.ws?.readyState === WebSocket.OPEN; }

  /** Подключается к своему серверу. Вызывать, только если он отвечает на /api/health */
  connectServer() {
    if (this.ws || this.closed || location.protocol === 'file:') return; const ws = (this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?role=${this.role}`));
    ws.onopen = () => { this.retry = 1000; this.onServer?.(true); this.send({ t: 'hello', role: this.role }); }; ws.onmessage = (e) => { try { this.take(JSON.parse(String(e.data)) as Packet); } catch { /* не наш формат */ } };
    ws.onclose = () => { this.ws = null; this.onServer?.(false); if (!this.closed) { this.timer = window.setTimeout(() => this.connectServer(), this.retry); this.retry = Math.min(this.retry * 1.8, 20_000); } };
  }
  private take(p: Packet) { if (!p || typeof p !== 'object' || p.from === this.id) return; if (p.id) { if (this.seen.includes(p.id)) return; this.seen.push(p.id); if (this.seen.length > 200) this.seen.splice(0, 100); } this.onMessage?.(p, p.from ?? 'server'); }
  send(m: Wire) { const p: Packet = { ...m, id: `${this.id}-${++this.n}`, from: this.id }; try { this.bc?.postMessage(p); } catch { /* канал закрыт */ } if (this.serverUp) this.ws!.send(JSON.stringify(p)); }
  close() { this.closed = true; clearTimeout(this.timer); this.bc?.close(); this.ws?.close(); }
}
