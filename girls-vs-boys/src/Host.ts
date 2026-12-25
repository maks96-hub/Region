import { parseSettings } from './config/settings';
import { ControlChannel } from './control/ControlChannel';
import type { Command, View } from './control/wire';
import type { Mode, Settings, Team } from './core/types';
import { Sound } from './audio/Sound';
import { GiftQueue } from './events/GiftQueue';
import { LiveSource } from './events/LiveSource';
import { TestBot } from './events/TestSource';
import { Game } from './game/Game';
import { Hud } from './hud/Hud';
import { loadArt } from './stage/assets';
import { H, W } from './stage/size';
import { Stage } from './stage/Stage';

const KEY_SETTINGS = 'gvb:settings', KEY_GAME = 'gvb:game';
const read = (k: string): unknown => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* память браузера закрыта: играем без сохранения */ } };

/** Собирает игру из частей и крутит главный цикл */
export class Host {
  readonly game: Game;
  readonly stage = new Stage();
  readonly hud: Hud;
  readonly sound = new Sound();
  readonly queue = new GiftQueue();
  readonly channel = new ControlChannel('game');
  readonly live = new LiveSource(this.channel);
  readonly bot: TestBot;
  private wide = false;
  /** Полный экран: сцена рисуется и за краями кадра 9:16, чёрных полос не остаётся */
  spread(on: boolean) { this.wide = on; this.fit(); }
  onView: (v: View) => void = () => {};
  private last = 0; private hiddenAt = 0; private viewIn = 0; private saveIn = 1; private raf = 0;
  private led: Team | null = null; private ledAt = -99; private near = false; private warned = -99; private frontAt = W / 2;
  private readonly frame = document.createElement('div');

  /** preset — настройки из ссылки для эфира: они главнее сохранённых и не перезаписывают их */
  constructor(private box: HTMLElement, private preset: Settings | null = null) {
    this.game = new Game(preset ?? parseSettings(read(KEY_SETTINGS)));
    this.hud = new Hud(this.game); this.frame.className = 'frame'; this.box.append(this.frame);
    this.bot = new TestBot(() => this.game.settings.gifts, (e) => this.queue.push(e));
  }

  async start(onProgress: (q: number) => void) {
    await this.stage.init(this.frame);
    void this.sound.load(); // звук догружается сам и запуск игры не держит
    const [art] = await Promise.all([loadArt(onProgress), document.fonts.load("900 90px 'Archivo Variable'", 'GIRLS0123'), document.fonts.load("700 30px 'Rubik Variable'", 'AаБ')]);
    this.stage.build(art); this.frame.append(this.hud.root);
    this.wire(); this.apply(this.game.settings, false); this.fit(); new ResizeObserver(() => this.fit()).observe(this.box);
    this.game.restore(read(KEY_GAME)); this.hud.setMode(); this.hud.phase(this.game.phase);
    if (this.game.phase === 'result' && this.game.last) { this.stage.victory(this.game.last.winner); this.hud.result(this.game.last); }
    this.last = performance.now(); this.raf = requestAnimationFrame(this.loop);
    // свёрнутая вкладка не рисует кадры, но время и подарки в ней идут дальше
    setInterval(() => { if (document.hidden) { const now = performance.now(); this.logic(Math.min(5, (now - this.hiddenAt) / 1000)); this.hiddenAt = now; } }, 250);
    document.addEventListener('visibilitychange', () => { this.hiddenAt = this.last = performance.now(); if (document.hidden) this.live.sleep(); else { this.live.wake(); void this.sound.revive(); } });
    addEventListener('pagehide', () => this.save());
  }

  private wire() {
    const { game, stage, hud, sound, live, channel } = this;
    game.on('gift', (g) => { if (document.hidden) return; hud.gift(g); if (!g.banked) stage.gift(g); else sound.play('pop', 0.4); if (g.tier === 'legendary') sound.say('legend', 0.3); });
    game.on('encore', (g) => { if (!document.hidden) stage.gift(g); });
    game.on('phase', ({ phase }) => { if (phase === 'countdown' || phase === 'idle') stage.reset(); if (phase === 'final' && game.lead) stage.finale(game.lead); hud.phase(phase); sound.phase(phase, game.round); if (phase === 'countdown') { this.led = null; this.warned = -99; } });
    game.on('lead', (t) => this.onLead(t));
    game.on('result', (r) => { stage.victory(r.winner); hud.result(r); sound.play(r.winner === 'draw' ? 'draw' : `win_${r.winner}`); sound.say(r.winner === 'draw' ? 'draw' : `${r.winner}_win`, 0.45); this.save(); });
    game.on('mode', () => { this.queue.clear(); hud.setMode(); if (game.mode === 'live') this.bot.rate = 0; });
    stage.onSfx = (n, p, r) => sound.play(n, p, r); stage.onBanner = (g, s) => hud.bannerFor(g, s);
    hud.onTick = (n) => { if (n > 100) { sound.play('count'); sound.say(`n${n - 100}` as 'n1' | 'n2' | 'n3'); } else sound.play('tick', n <= 3 ? 1 : 0.7); };
    hud.onScore = (t) => sound.play(t === 'girls' ? 'ting' : 'bonk');
    live.onGift = (e) => this.queue.push(e);
    channel.onMessage = (m) => { if (m.t === 'cmd') this.run(m.cmd); else if (m.t === 'hello') channel.send({ t: 'view', view: this.view() }); else live.onWire(m); };
    channel.onServer = (up) => live.serverChanged(up);
  }

  /** Лидера объявляем, только когда он сменился по-настоящему: первый подарок раунда и частые перемены диктор пропускает */
  private onLead(t: Team | null) {
    if (!t || this.game.phase !== 'play' || document.hidden) return; const was = this.led; this.led = t; if (!was || was === t) return;
    this.sound.play(`lead_${t}`); if (this.stage.time - this.ledAt > 7) { this.ledAt = this.stage.time; this.sound.say(`${t}_lead`, 0.3); }
  }
  /** Стена у края: зовём проигрывающих на помощь */
  private warn(wall: number, on: boolean) {
    const a = Math.abs(wall); if (a < 0.62) this.near = false; if (!on || this.near || a < 0.8 || a >= 1) return; this.near = true;
    if (this.stage.time - this.warned > 12) { this.warned = this.stage.time; this.sound.play('alarm'); this.sound.say(wall > 0 ? 'boys_push' : 'girls_push', 0.35); }
  }

  private apply(s: Settings, store = true) {
    this.game.apply(s); this.stage.setQuality(s.quality); this.sound.volume(s.sound, s.music); this.sound.voiceOn = s.voice; this.hud.apply(s); this.live.apply(s.source);
    this.stage.floor = Math.max(1290, Math.min(1660, 1560 + Math.max(0, s.safeTop - 120) * 0.5 - s.safeBottom * 0.5));
    this.hud.root.style.setProperty('--st', String(s.safeTop)); this.hud.root.style.setProperty('--fl', String(this.stage.floor));
    if (store && !this.preset) write(KEY_SETTINGS, s);
  }

  /** Все кнопки панели приходят сюда, откуда бы панель ни была открыта */
  run(c: Command) {
    const { game } = this;
    switch (c.c) {
      case 'gift': if (c.event.origin === 'test') this.queue.push(c.event); break; // панель не вправе подделать настоящий подарок
      case 'start': game.start(); break;
      case 'finish': game.finish(); break;
      case 'stop': this.bot.rate = 0; this.queue.clear(); game.stop(); break;
      case 'pause': game.paused = c.on && game.phase !== 'idle' && game.phase !== 'final' && game.phase !== 'result'; break;
      case 'mode': game.setMode(c.mode); break;
      case 'settings': this.apply(parseSettings(c.settings)); break;
      case 'reset-stats': game.resetStats(c.mode); this.save(); break;
      case 'reset-wins': game.resetWins(c.mode); this.save(); break;
      case 'bot': this.bot.rate = game.mode === 'test' ? Math.max(0, Math.min(5000, c.rate)) : 0; if (this.bot.rate && game.phase === 'idle') game.start(); break;
      case 'reconnect': this.live.apply(game.settings.source, true); break;
      case 'mute': this.sound.mute(c.on); break;
      case 'sound-check': this.sound.mute(false); this.sound.play('go'); this.sound.say('next', 0.25); break;
    }
    this.viewIn = 0;
  }

  view(): View {
    const g = this.game;
    return {
      mode: g.mode, phase: g.phase, round: g.round, time: g.time, paused: g.paused, muted: this.sound.muted, heard: this.sound.live, bot: this.bot.rate, wins: { ...g.wins[g.mode] }, score: { ...g.score }, bank: { ...g.bank }, ledgers: g.ledgers, history: g.history.slice(0, 12),
      top: { girls: g.top('girls', 5), boys: g.top('boys', 5) }, unknown: [...g.unknown.values()].slice(0, 30), link: this.live.state, settings: g.settings, server: this.channel.serverUp, fps: Math.round(this.stage.fps),
      queue: { size: this.queue.size, received: this.queue.received, merged: this.queue.merged },
    };
  }
  private save() { write(KEY_GAME, this.game.snapshot()); }

  private logic(dt: number) {
    this.bot.tick(dt); this.queue.drain((e) => this.game.add(e)); this.game.hold = !document.hidden && this.stage.shows.waiting > 0; this.game.tick(dt);
    if ((this.saveIn -= dt) <= 0) { this.saveIn = 1.5; if (this.game.mode === 'live') this.save(); }
    if ((this.viewIn -= dt) <= 0) { this.viewIn = 0.2; this.hud.link(this.live.state.mode === 'off' || this.live.state.status === 'online'); const v = this.view(); this.onView(v); this.channel.send({ t: 'view', view: v }); }
  }
  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop);
    const real = Math.min(1, Math.max(0, (now - this.last) / 1000)); this.last = now; this.logic(real);
    const dt = Math.min(real, 0.05), { game } = this, p = game.phase, on = p === 'play' || p === 'overtime' || p === 'final', wall = p === 'idle' ? 0 : game.wall;
    this.stage.update(dt, wall, on && !game.paused); this.hud.update(dt);
    // музыка ускоряется, когда раунд вот-вот решится: стена у края или кончается время
    const x = this.stage.frontX, slide = on && dt > 0 ? Math.abs(x - this.frontAt) / dt : 0; this.frontAt = x; this.warn(wall, p === 'play');
    this.sound.update(dt, Math.abs(wall), slide, on && !game.paused && (Math.abs(wall) > 0.8 || (p !== 'final' && game.settings.limitSeconds > 0 && game.time <= 10)));
  };
  /** Кадр 9:16 вписывается в доступное место целиком */
  private fit() {
    const { width, height } = this.box.getBoundingClientRect(); if (!width || !height) return;
    const k = Math.min(width / W, height / H); this.frame.style.width = `${W * k}px`; this.frame.style.height = `${H * k}px`; this.hud.root.style.setProperty('--k', String(k)); this.stage.resize(W * k, H * k, this.wide ? (width / k - W) / 2 : 0, this.wide ? (height / k - H) / 2 : 0);
  }
  setMode(m: Mode) { this.run({ c: 'mode', mode: m }); }
  dispose() { cancelAnimationFrame(this.raf); this.live.dispose(); this.channel.dispose(); }
}
