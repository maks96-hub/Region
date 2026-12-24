import type { Records, Settings, SkinId, VehicleId, ViewerStats, BiomeId } from '../core/types';
import type { Counters } from '../config/achievements';

export interface GameSave {
  v: 1; at: number; distance: number; /** Самая дальняя точка этого путешествия */ peak?: number; hour: number; elapsed: number; started: boolean; finished: boolean;
  vehicle: VehicleId; skin: SkinId; unlocked: VehicleId[]; visited: BiomeId[]; achievements: string[]; counters: Counters; records: Records;
  board: { viewers: ViewerStats[]; totalGifts: number; totalCoins: number };
}
const K = { game: 'road-to-home.game', settings: 'road-to-home.settings' };
const read = <T>(k: string): T | null => { try { const s = localStorage.getItem(k); return s ? (JSON.parse(s) as T) : null; } catch { return null; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

/**
 * Хранит прогресс в браузере, а если запущен свой сервер — ещё и в файле на диске.
 * При загрузке берётся более свежая копия, так что OBS и обычный браузер не спорят.
 */
export class SaveSystem {
  server = false; private pending: { game?: GameSave; settings?: Settings } = {}; private busy = false; ok = true;
  constructor(private api = '/api') {}
  async probe() {
    if (location.protocol === 'file:') return false;
    try { const c = new AbortController(), t = setTimeout(() => c.abort(), 1500), r = await fetch(`${this.api}/health`, { signal: c.signal, cache: 'no-store' }); clearTimeout(t); this.server = r.ok && (await r.json())?.app === 'road-to-home'; } catch { this.server = false; }
    return this.server;
  }
  async load(): Promise<{ game: GameSave | null; settings: Settings | null }> {
    let game = read<GameSave>(K.game), settings = read<Settings>(K.settings);
    if (this.server) try {
      const r = (await (await fetch(`${this.api}/state`, { cache: 'no-store' })).json()) as { game?: GameSave; settings?: Settings };
      if (r.game?.v === 1 && (r.game.at ?? 0) > (game?.at ?? 0)) game = r.game; if (r.settings && (r.settings.rev ?? 0) > (settings?.rev ?? -1)) settings = r.settings;
    } catch { /* файл недоступен — остаёмся на локальной копии */ }
    return { game: game?.v === 1 ? game : null, settings };
  }
  saveGame(g: GameSave) { this.ok = write(K.game, g); this.queue({ game: g }); }
  saveSettings(s: Settings) { this.ok = write(K.settings, s); this.queue({ settings: s }); }
  private queue(p: SaveSystem['pending']) { if (!this.server) return; Object.assign(this.pending, p); if (!this.busy) void this.flush(); }
  private async flush() { this.busy = true; while (this.pending.game || this.pending.settings) { const body = JSON.stringify(this.pending); this.pending = {}; try { await fetch(`${this.api}/state`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body }); } catch { break; } await new Promise((r) => setTimeout(r, 1500)); } this.busy = false; }
  /** Последний шанс сохраниться при закрытии вкладки */
  beacon(g: GameSave) { write(K.game, g); if (this.server) navigator.sendBeacon?.(`${this.api}/state`, new Blob([JSON.stringify({ game: g })], { type: 'application/json' })); }
  wipe() { try { localStorage.removeItem(K.game); } catch { /* приватный режим */ } }
}
