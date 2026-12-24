import type { Banner, BiomeId, Command, FeedItem, GameSnapshot, GiftAction, GiftEvent, GiftTier, LogItem, Records, Settings, SkinId, Toast, UnknownGift, VehicleId, WeatherId } from '../core/types';
import { clamp, damp, fmt, signed } from '../core/math';
import { live, useGame } from '../core/store';
import { BIOMES, ROUTE_BIOMES } from '../config/biomes';
import { ACHIEVEMENTS, ZERO_COUNTERS, type Counters } from '../config/achievements';
import { EVENTS } from '../config/events';
import { animOf } from '../config/anims';
import { describe, tierOf, WEATHER_LABEL } from '../config/gifts';
import { GOAL } from '../config/route';
import { cloneDefaults, mergeSettings } from '../config/settings';
import { SKINS, VEHICLES, VEHICLE_ORDER } from '../config/vehicles';
import { AudioManager, type Sfx } from '../audio/AudioManager';
import { ControlChannel } from '../control/ControlChannel';
import { Motion } from '../engine/Motion';
import { World } from '../engine/World';
import { U } from '../engine/uniforms';
import { EventManager, type EventHost } from '../events/EventManager';
import { GiftShow } from '../fx/GiftShow';
import { resolveGift } from '../gifts/GiftManager';
import { SaveSystem, type GameSave } from '../save/SaveSystem';
import { TikTokIntegration } from '../tiktok/TikTokIntegration';
import { Effects } from './Effects';
import { Leaderboard } from './Leaderboard';
import { testGift } from './testGifts';

const ZERO_RECORDS: Records = { bestJourneySeconds: null, biggestPush: null, biggestPull: null, topSpeed: 0, bestStreak: null, journeys: 0 };
const TOAST_LIFE: Record<GiftTier, number> = { small: 3.4, medium: 4.2, large: 5.6, epic: 7, legendary: 9 };
type Tone = LogItem['tone'];

/** Сердце игры: принимает подарки и команды, двигает машину и раздаёт работу остальным модулям */
export class GameEngine implements EventHost {
  readonly world: World; readonly motion = new Motion(); readonly effects = new Effects(); readonly board = new Leaderboard(); readonly events: EventManager; readonly show: GiftShow; readonly audio: AudioManager; readonly channel = new ControlChannel('game'); readonly tiktok: TikTokIntegration;
  now = 0; counters: Counters = { ...ZERO_COUNTERS }; records: Records = { ...ZERO_RECORDS };
  private started = false; private paused = false; private elapsed = 0; private peak = 0; private wasFinished = false;
  private base: { id: VehicleId; skin: SkinId } = { id: 'hatch', skin: 'stock' }; private temp: VehicleId | null = null; private tempSkin: SkinId | null = null; private unlocked: VehicleId[] = ['hatch']; private visited: BiomeId[] = []; private achieved: string[] = [];
  private feed: FeedItem[] = []; private logs: LogItem[] = []; private toasts: Array<Toast & { until: number; key: string; meters: number }> = []; private banners: Banner[] = []; private bannerUntil = 0; private unknown = new Map<string, UnknownGift>(); private seq = 0;
  private viewS = 0; private warpK = 0; private warpTo = 0; private landed = false; private boostK = 0; private rewindK = 0; private lastV = 0; private braking = 0;
  /** Портал: мир подменяется за непрозрачным тоннелем, а метры при этом не меняются */
  private portal: { t: number; swap: (() => void) | null; done?: () => void } | null = null; private detour: { from: number; to: number } | null = null;
  private place = ''; private combo = { key: '', n: 0, at: 0 }; private testing = false; private testT = 0; private snapT = 0; private slowT = 0; private saveT = 0; private castT = 0; private adminAt = -99; private others = new Map<string, number>(); private raf = 0; private last = 0; private hiddenTimer = 0; private leaders: GameSnapshot['leaders'] = []; private sabs: GameSnapshot['saboteurs'] = []; private helpers: GameSnapshot['helpers'] = []; private dead = false;

  /** Загружает сохранение и запускает игру на холсте */
  static async create(canvas: HTMLCanvasElement) {
    const save = new SaveSystem(); await save.probe(); const { game, settings } = await save.load(); return new GameEngine(canvas, save, game, settings ? mergeSettings(settings) : cloneDefaults());
  }

  constructor(canvas: HTMLCanvasElement, private save: SaveSystem, g: GameSave | null, private settings: Settings) {
    if (g) { this.motion.set(g.distance); this.started = g.started; this.elapsed = g.elapsed; this.base = { id: g.vehicle in VEHICLES ? g.vehicle : 'hatch', skin: g.skin ?? 'stock' }; this.unlocked = g.unlocked?.length ? g.unlocked : ['hatch']; this.visited = g.visited ?? []; this.achieved = g.achievements ?? []; this.counters = { ...ZERO_COUNTERS, ...g.counters }; this.records = { ...ZERO_RECORDS, ...g.records }; this.board.load(g.board); this.peak = g.peak ?? g.distance; }
    const s = (this.viewS = this.motion.distance); this.world = new World(canvas, settings, this.base.id, this.base.skin, s); if (g) this.world.env.hour = g.hour;
    this.audio = new AudioManager(settings.audio); this.events = new EventManager(this); this.tiktok = new TikTokIntegration(this.channel);
    this.show = new GiftShow(this.world, { sfx: (n, v) => this.sfx(n, v), fireworks: (t) => this.events.fireworks(t), sky: (t) => { if (t === 'legendary') { const e = this.world.env; e.aurora = e.rainbow = 1; this.effects.add({ id: 'sky', label: 'Небо в честь подарка', tone: 'rare', onEnd: () => { e.aurora = e.rainbow = 0; } }, 45, this.now); } } });
    this.motion.onPhase = (p, dir, to) => this.phase(p, dir, to); this.world.env.onThunder = (d, near) => window.setTimeout(() => this.sfx('thunder', 0.35 + near * 0.5), d * 300); this.world.fx.onBoom = () => this.sfx('boom', 0.22); this.world.hero.onMorphMid = () => { const p = this.world.hero.pos.clone(); p.y += 0.8; this.world.fx.burst(p, 50, 7, { colors: ['#ffc23a', '#fff0c0'], life: 0.9, size: 0.3, glow: true, hdr: 4, drag: 1.4, up: 3, kind: 2 }); };
    this.tiktok.onGift = (e) => this.gift(e); this.channel.onMessage = (m, from) => { if (m.t === 'cmd') { this.adminAt = this.now; this.command(m.cmd); } else if (m.t === 'hello') { if (m.role === 'admin') { this.adminAt = this.now; this.channel.send({ t: 'settings', settings: this.settings }); this.castT = 0; } } else if (m.t === 'snap') this.others.set(from, performance.now()); else this.tiktok.onWire(m); };
    this.channel.onServer = (up) => this.tiktok.serverChanged(up); if (save.server) this.channel.connectServer(); if (settings.tiktok.autoConnect) this.tiktok.apply(settings.tiktok);
    this.wasFinished = this.motion.distance >= GOAL - 0.6; if (this.wasFinished) { this.motion.finished = true; this.finishScreen(); this.world.director.lock('finish', 1e9); }
    this.place = this.loc.name; useGame.setState({ settings, error: null }); this.publish();
    addEventListener('resize', this.onResize); addEventListener('pagehide', this.onHide); document.addEventListener('visibilitychange', this.onVisible); this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); this.hiddenTimer = window.setInterval(this.background, 1000);
  }
  private get loc() { return this.world.loc.at(this.motion.distance); }
  private get vehicle() { return this.temp ?? this.base.id; }
  private get skinNow() { return this.tempSkin ?? this.base.skin; }
  private get running() { return this.started && !this.paused && !this.motion.finished; }

  // ————————————————— кадр —————————————————
  private frame = (t: number) => {
    if (this.dead) return; this.raf = requestAnimationFrame(this.frame); const raw = (t - this.last) / 1000; this.last = t; if (raw <= 0) return; const dt = Math.min(raw, 0.1);
    try { this.tick(dt); this.world.render(dt); this.world.measure(raw); } catch (e) { console.error(e); useGame.setState({ error: e instanceof Error ? e.message : String(e) }); cancelAnimationFrame(this.raf); this.dead = true; }
  };
  /** Вкладку свернули: рисовать нечего, но дорога и подарки идут своим чередом */
  private background = () => { if (!document.hidden || this.dead) { return; } const t = performance.now(); let left = Math.min(120, (t - this.last) / 1000); this.last = t; while (left > 0) { const dt = Math.min(0.1, left); left -= dt; this.now += dt; this.effects.update(this.now); this.show.flush(); if (this.running && !this.portal) { this.elapsed += dt; this.motion.barrier = null; this.motion.step(dt, this.cruise()); } } this.progress(); this.viewS = this.motion.distance; this.storeGame(); this.publish(); this.cast(); };
  private onVisible = () => { if (document.hidden) { this.storeGame(); return; } this.last = performance.now(); this.events.onJump(); this.warpK = 0; this.landed = true; this.world.jump(this.motion.distance, true); };
  private onResize = () => { const c = this.world.canvas; this.world.resize(c.clientWidth || innerWidth, c.clientHeight || innerHeight); };
  private onHide = () => { this.show.flush(); this.save.beacon(this.dump()); };

  private cruise() { return (this.settings.baseSpeed / 3.6) * VEHICLES[this.vehicle].speed * this.effects.speed; }

  /** Один шаг игры без отрисовки. Вынесен отдельно, чтобы его можно было прогнать в проверках */
  tick(dt: number) {
    this.now += dt; const m = this.motion, w = this.world; this.effects.update(this.now); if (this.running) { this.elapsed += dt; if (this.settings.autoEvents || this.events.current || this.events.queued) this.events.update(dt, this.settings.autoEvents, this.settings.eventIntervalSec); else this.events.update(dt, false, 60); } else this.events.update(dt, false, 60);
    if (this.testing) { this.testT -= dt; if (this.testT <= 0) { this.testT = 0.9 + Math.random() * 2.6; const g = testGift(this.settings.gifts); if (g) this.gift(g); } }
    // движение
    const inWarp = m.phase === 'warp'; if (this.portal) this.portalStep(dt); else if (this.running) m.step(dt, this.cruise(), inWarp && (!this.landed || !w.road.ready)); else m.v = damp(m.v, 0, 2.2, dt);
    if (m.phase === 'warp') { this.warpK = damp(this.warpK, 1.06, 5.5, dt); if (!this.landed) { this.viewS = clamp(this.viewS + m.v * dt, 0, GOAL); if (this.warpK > 0.985) { this.landed = true; this.viewS = this.warpTo; this.events.onJump(); this.checkDetour(this.warpTo); w.jump(this.warpTo); } } else this.viewS = this.warpTo; } else if (!this.portal) { this.warpK = damp(this.warpK, m.phase === 'charge' ? m.t * m.t * 0.2 : -0.02, m.phase === 'charge' ? 6 : 3.4, dt); this.viewS = m.distance; }
    this.warpK = clamp(this.warpK, 0, 1); const v = m.v, cr = Math.max(8, this.cruise());
    const boost = m.phase === 'charge' ? 0.5 + m.t * 0.5 : m.phase === 'warp' ? 1 : m.pending > 20 || v > cr * 1.35 ? clamp((v / cr - 1) * 0.55, 0.12, 1) : this.effects.speed > 1.3 ? 0.4 : 0; this.boostK = damp(this.boostK, v > 0 ? boost : 0, 4, dt); const rew = v < -2 ? clamp(-v / 40, 0.3, 1) : 0; if (rew && !this.rewindK) this.sfx('rewind'); this.rewindK = rew ? damp(this.rewindK, rew, 6, dt) : this.rewindK < 0.02 ? 0 : damp(this.rewindK, 0, 5, dt);
    const acc = (v - this.lastV) / dt; this.lastV = v; this.braking = damp(this.braking, acc < -3.5 && v > -0.5 ? 1 : 0, 8, dt); this.show.speed = this.warpK > 0.5 ? 0 : v; this.show.pending = m.phase === 'drive' ? m.pending : 1e6; if (this.running && v * 3.6 > this.records.topSpeed) this.records.topSpeed = v * 3.6;
    w.step(dt, { s: this.viewS, v, now: this.now, boost: this.boostK, rewind: this.rewindK, warp: this.warpK, warpDir: m.phase === 'warp' ? m.dir : 1, braking: this.braking > 0.4, lane: 0, dayMinutes: this.settings.dayMinutes, idle: !this.running || Math.abs(v) < 0.4 }); this.show.update(dt);
    const b = w.loc.at(this.viewS).biome; this.audio.update(dt, { v, load: this.boostK, vehicle: this.vehicle, biome: b.id, weather: w.env.weather, rain: U.uWet.value * (w.env.weather === 'rain' || w.env.weather === 'storm' ? 1 : 0), wind: w.env.weather === 'storm' || w.env.weather === 'sandstorm' ? 1 : 0, night: w.env.night, tunnel: w.tunnel, warp: this.warpK, running: this.running, finished: m.finished });
    live.distance = m.distance; live.kmh = Math.abs(v) * 3.6; live.pending = m.pending;
    this.progress(); this.bannerStep();
    this.slowT -= dt; if (this.slowT <= 0) { this.slowT = 1; this.leaders = this.board.top(10); this.helpers = this.board.helpers(5); this.sabs = this.board.saboteurs(5); this.checkAchievements(); const t = performance.now(); for (const [k, at] of this.others) if (t - at > 4000) this.others.delete(k); }
    this.snapT -= dt; if (this.snapT <= 0) { this.snapT = 0.125; this.publish(); } this.castT -= dt; if (this.castT <= 0) { this.castT = this.now - this.adminAt < 10 ? 0.35 : 1.5; this.cast(); }
    this.saveT -= dt; if (this.saveT <= 0) { this.saveT = 5; this.storeGame(); }
  }

  private phase(p: 'drive' | 'charge' | 'warp' | 'exit', dir: 1 | -1, to: number) {
    if (p === 'charge') { this.sfx('warp'); this.world.director.lock('warp', 5); } else if (p === 'warp') { if (this.warpTo !== to || !this.landed) this.landed = false; this.warpTo = to; if (this.world.director.shot !== 'warp') this.world.director.lock('warp', 6); if (this.motion.t === 0) this.counters.warps++; } else if (p === 'exit') { this.sfx('warpOut'); this.world.director.unlock(); this.world.director.cut('wide', 5); this.world.director.hit(0.5); const v = this.world.hero.pos; this.world.fx.ring(v, 26, 1.1, dir > 0 ? '#ffc23a' : '#ff5a4a', 3); }
  }

  // ————————————————— порталы —————————————————
  private openPortal(swap: () => void, done?: () => void) { if (this.portal) return false; this.portal = { t: 0, swap, done }; this.sfx('teleport'); this.world.director.lock('warp', 3); return true; }
  private portalStep(dt: number) {
    const p = this.portal!; p.t += dt; const m = this.motion; m.v = damp(m.v, Math.max(this.cruise(), 20), 2, dt);
    if (p.swap) { this.warpK = damp(this.warpK, 1.06, 5, dt); this.viewS = Math.min(GOAL, this.viewS + m.v * dt); if (this.warpK > 0.985) { p.swap(); p.swap = null; this.events.onJump(); this.viewS = m.distance; this.world.jump(m.distance); } }
    else { this.viewS = m.distance; this.warpK = 1; if (p.t > 1.5 && this.world.road.ready) { this.portal = null; this.sfx('warpOut', 0.6); this.world.director.unlock(); this.world.director.cut('wide', 6); p.done?.(); } }
  }
  private visit(biome: BiomeId, length: number, instantNote: string) {
    const go = () => { const s = this.motion.distance, from = Math.max(0, s - 500); this.world.loc.clearOverrides(); this.world.road.path.clearInjected(); this.world.loc.override(biome, from, length + 500, 0); this.detour = { from, to: Math.min(from + length + 500, GOAL - 200) }; this.place = this.loc.name; };
    return this.openPortal(go, () => { const b = BIOMES[biome]; if (b.secret) this.counters.secrets++; if (!this.visited.includes(biome)) this.visited.push(biome); this.banner({ kind: 'location', title: b.names[0], sub: b.tagline, tone: b.secret ? 'rare' : 'info' }); this.log(`${instantNote}: ${b.names[0]}`, 'rare'); });
  }
  /** Уехали с подменённого участка — возвращаем обычную карту */
  private checkDetour(at: number) { if (this.detour && (at < this.detour.from + 1 || at > this.detour.to)) { this.detour = null; this.world.loc.clearOverrides(); } }

  // ————————————————— ход путешествия —————————————————
  private progress() {
    const m = this.motion, d = m.distance; if (!this.started) return;
    if (this.detour && !this.portal && m.phase === 'drive' && (d > this.detour.to - 60 || d < this.detour.from + 60) && d < GOAL - 3000) this.openPortal(() => { this.detour = null; this.world.loc.clearOverrides(); this.place = ''; });
    if (m.phase === 'drive' && !this.portal) { const l = this.loc; if (l.name !== this.place) { this.place = l.name; if (!this.visited.includes(l.biome.id)) this.visited.push(l.biome.id); this.banner({ kind: 'location', title: l.name, sub: l.biome.tagline }); } }
    if (d > this.peak) { const a = Math.floor(this.peak / 100_000), b = Math.floor(d / 100_000); this.peak = d; if (b > a && b < 10) { this.banner({ kind: 'milestone', title: `${fmt(b * 100_000)} м`, sub: `До дома осталось ${fmt(GOAL - b * 100_000)} м` }); this.events.fireworks(7); this.sfx('achievement'); } this.checkUnlocks(); }
    if (m.finished && !this.wasFinished) this.finish(); this.wasFinished = m.finished;
  }
  private checkUnlocks(quiet = false) { const fresh = VEHICLE_ORDER.filter((v) => !this.unlocked.includes(v) && this.peak >= VEHICLES[v].unlockAt); if (!fresh.length) return; this.unlocked.push(...fresh); const id = fresh[fresh.length - 1]; this.base = { id, skin: 'stock' }; this.applyCar(); if (quiet) return; this.sfx('unlock'); this.banner({ kind: 'vehicle', title: VEHICLES[id].name, sub: `Новая машина. ${VEHICLES[id].note}`, tone: 'rare' }); this.log(`Открыта машина: ${VEHICLES[id].name}`, 'rare'); }
  private applyCar(instant = this.show?.covered ?? false) { const h = this.world.hero; if (h.id === this.vehicle && h.skin === this.skinNow) return; if (!instant) this.sfx('morph'); h.transform(this.vehicle, this.skinNow, instant); }
  private checkAchievements(quiet = false) { const f = { distance: this.motion.distance, totalGifts: this.board.totalGifts, viewers: this.board.size, unlocked: this.unlocked, visited: this.visited, records: this.records, c: this.counters }; for (const a of ACHIEVEMENTS) if (!this.achieved.includes(a.id) && a.done(f)) { this.achieved.push(a.id); if (quiet) continue; this.banner({ kind: 'achievement', title: a.title, sub: a.note, tone: 'good' }); this.sfx('achievement', 0.8); this.log(`Достижение: ${a.title}`, 'good'); } }
  private finish() {
    this.counters.homes++; this.records.journeys++; const best = this.records.bestJourneySeconds; if (best === null || this.elapsed < best) this.records.bestJourneySeconds = Math.round(this.elapsed); this.events.clear(); this.effects.clear(); this.banners = []; this.events.fireworks(40); this.sfx('home'); this.world.director.lock('finish', 1e9); this.log('Мы дома! 1 000 000 метров позади', 'rare'); this.finishScreen(best === null || this.elapsed < best); this.storeGame();
  }
  private finishScreen(best = false) { useGame.setState({ finish: { seconds: this.elapsed, gifts: this.board.totalGifts, coins: this.board.totalCoins, viewers: this.board.size, best, heroes: this.board.helpers(5) }, banner: null }); }

  // ————————————————— подарки —————————————————
  gift(e: GiftEvent) {
    const r = resolveGift(this.settings, e), test = e.source === 'test'; if (!r.known) { const k = e.giftName || `#${e.giftId}`, u = this.unknown.get(k) ?? { name: e.giftName, giftId: e.giftId, coins: e.coins, picture: e.picture, count: 0 }; u.count += e.count; this.unknown.set(k, u); if (this.unknown.size > 40) this.unknown.delete(this.unknown.keys().next().value!); }
    const move = r.actions.reduce((s, a) => s + (a.type === 'move' ? a.meters : 0), 0), factor = move ? this.effects.factor(move) : 1, active = this.started && !this.motion.finished, meters = active ? Math.round(move * factor) : 0;
    // серия одного зрителя
    const key = `${e.userId}|${r.name}`; this.combo = this.combo.key === key && this.now - this.combo.at < 8 ? { key, n: this.combo.n + e.count, at: this.now } : { key, n: e.count, at: this.now }; if (this.combo.n > this.counters.bestCombo) this.counters.bestCombo = this.combo.n; if (this.combo.n > (this.records.bestStreak?.count ?? 1)) this.records.bestStreak = { name: e.userName, gift: r.name, count: this.combo.n };
    if (move > 0) this.counters.pushes += e.count; else if (move < 0) this.counters.pulls += e.count;
    const tier = tierOf(r.rule, r.coins * Math.min(e.count, 100), meters), others = r.actions.filter((a) => a.type !== 'move'); this.toast(e, r.name, r.icon, tier, meters, factor, others, test, active);
    const apply = () => {
      let credited = 0; if (meters) credited = Math.round(this.motion.add(meters)); this.board.add(e, r.coins, credited, Date.now());
      if (credited > (this.records.biggestPush?.meters ?? 0)) this.records.biggestPush = { name: e.userName, meters: credited }; if (credited < -(this.records.biggestPull?.meters ?? 0)) this.records.biggestPull = { name: e.userName, meters: -credited };
      if (active) { for (const a of others) this.perform(a); this.events.gift(meters, e.count); }
    };
    this.show.show({ anim: animOf(r.rule, move, tier !== 'small' && tier !== 'medium'), icon: r.icon, tier, meters: move, count: e.count }, apply, active && !this.portal && this.motion.phase !== 'warp');
    const f = this.feed[0]; if (f && f.user === e.userName && f.gift === r.name && this.now - f.at < 10) this.feed[0] = { ...f, count: f.count + e.count, meters: f.meters + meters, at: this.now, text: f.meters + meters ? `${signed(f.meters + meters)} м` : f.text }; else this.feed = [{ id: ++this.seq, user: e.userName, avatar: e.avatar, gift: r.name, icon: r.icon, count: e.count, meters, text: meters ? `${signed(meters)} м` : others.length ? describe(others[0]) : active ? 'Спасибо за подарок' : 'Подарок принят', test, at: this.now }, ...this.feed].slice(0, 12);
  }
  private toast(e: GiftEvent, name: string, icon: string, tier: GiftTier, meters: number, factor: number, others: GiftAction[], test: boolean, active: boolean) {
    const key = `${e.userId}|${name}`, old = this.toasts.find((t) => t.key === key && this.now < t.until + 0.4), order: GiftTier[] = ['small', 'medium', 'large', 'epic', 'legendary'];
    const sum = (old?.meters ?? 0) + meters, tr = old && order.indexOf(old.tier) > order.indexOf(tier) ? old.tier : tier, notes = others.map((a) => describe(a)), headline = sum ? `${signed(sum)} м` : notes.shift() ?? (active ? 'Спасибо!' : 'Подарок принят'); if (sum && factor > 1) notes.unshift(`бонус ×${String(Math.round(factor * 100) / 100).replace('.', ',')}`);
    const t = { id: old?.id ?? ++this.seq, key, tier: tr, user: e.userName, avatar: e.avatar, icon, gift: name, count: (old?.count ?? 0) + e.count, headline, sub: notes.join(' · '), tone: (sum < 0 ? 'bad' : sum > 0 ? 'good' : 'info') as Tone, test, until: this.now + TOAST_LIFE[tr], meters: sum };
    this.toasts = old ? this.toasts.map((x) => (x === old ? t : x)) : [t, ...this.toasts]; if (this.toasts.length > 4) { const i = this.toasts.findLastIndex((x) => x.tier === 'small'); this.toasts.splice(i > 0 ? i : this.toasts.length - 1, 1); } this.pushToasts();
  }
  private pushToasts() { useGame.setState({ toasts: this.toasts.map(({ until: _u, key: _k, meters: _m, ...t }) => t) }); }

  private perform(a: GiftAction) {
    if (a.type === 'speed') this.effects.add(a.factor >= 1 ? { id: 'speed-up', label: `Турбо ×${String(a.factor).replace('.', ',')}`, tone: 'good', speed: a.factor } : { id: 'speed-down', label: 'Притормозили', tone: 'bad', speed: a.factor }, a.seconds, this.now);
    else if (a.type === 'weather') { const pool: WeatherId[] = ['rain', 'storm', 'snow', 'fog', 'clear']; const id = a.weather === 'random' ? pool[Math.floor(Math.random() * pool.length)] : a.weather; this.weather(id, a.seconds); this.effects.add({ id: 'weather', label: WEATHER_LABEL[id], tone: id === 'clear' ? 'good' : 'bad', speed: id === 'storm' ? 0.8 : 1 }, a.seconds, this.now); }
    else if (a.type === 'vehicle') this.lend(a.vehicle, a.seconds);
    else if (a.type === 'bonus') this.effects.add({ id: 'bonus', label: `Метры ×${String(a.factor).replace('.', ',')}`, tone: 'good', forward: a.factor }, a.seconds, this.now);
    else if (a.type === 'event') this.events.trigger(a.event);
    else if (a.type === 'location') { if (a.biome === 'secret') this.secret(); else { const pool = ROUTE_BIOMES.filter((b) => b !== this.loc.biome.id); this.visit(a.biome === 'random' ? pool[Math.floor(Math.random() * pool.length)] : a.biome, 6000, 'Портал'); } }
  }
  /** Машина по подарку: остаётся в гараже навсегда, а за рулём — на время */
  private lend(v: VehicleId | 'next' | 'random', seconds: number) {
    const now = this.vehicle, i = VEHICLE_ORDER.indexOf(now), pool = VEHICLE_ORDER.filter((x) => x !== now), id = v === 'next' ? VEHICLE_ORDER[(i + 1) % VEHICLE_ORDER.length] : v === 'random' ? pool[Math.floor(Math.random() * pool.length)] : v; if (!this.unlocked.includes(id)) this.unlocked.push(id);
    if (seconds > 0) { this.temp = id; this.effects.add({ id: 'vehicle', label: VEHICLES[id].name, tone: 'rare', onEnd: () => { this.temp = null; this.applyCar(); } }, seconds, this.now); } else { this.temp = null; this.base = { id, skin: 'stock' }; } this.applyCar(); this.banner({ kind: 'vehicle', title: VEHICLES[id].name, sub: VEHICLES[id].note, tone: 'rare' });
  }

  // ————————————————— то, чем пользуются события —————————————————
  reward(meters: number, reason: string) { const n = Math.round(this.motion.add(Math.round(meters * (meters > 0 ? Math.min(2, this.effects.factor(1)) : 1)))); this.log(`${reason}: ${signed(n)} м`, n >= 0 ? 'good' : 'bad'); this.banner({ kind: 'event', title: `${signed(n)} м`, sub: reason, tone: n >= 0 ? 'good' : 'bad' }); }
  log(text: string, tone: Tone) { this.logs = [{ id: ++this.seq, text, tone, at: this.now }, ...this.logs].slice(0, 30); }
  banner(b: Omit<Banner, 'id'>) { if (this.motion.finished || (b.kind === 'location' && !this.settings.hud.showLocation)) return; if (b.kind === 'location') this.banners = this.banners.filter((x) => x.kind !== 'location'); this.banners.push({ ...b, id: ++this.seq }); if (this.banners.length > 5) this.banners.splice(0, this.banners.length - 5); }
  private bannerStep() { const cur = useGame.getState().banner; if (cur && this.now > this.bannerUntil) useGame.setState({ banner: null }); if (this.now > this.bannerUntil + 0.45 && this.banners.length) { this.bannerUntil = this.now + (this.banners.length > 2 ? 2.4 : 3.8); useGame.setState({ banner: this.banners.shift()! }); } const n = this.toasts.length; this.toasts = this.toasts.filter((t) => this.now < t.until); if (n !== this.toasts.length) this.pushToasts(); }
  sfx(name: Sfx, volume = 1) { this.audio?.play(name, volume); }
  weather(id: WeatherId, seconds: number) { this.world.env.force(id, seconds, this.now); }
  skin(skin: SkinId, seconds: number) { this.tempSkin = skin; this.effects.add({ id: 'skin', label: `${SKINS[skin]} · метры ×1,25`, tone: 'rare', forward: 1.25, onEnd: () => { this.tempSkin = null; this.applyCar(); } }, seconds, this.now); this.applyCar(); }
  secret() { if (this.motion.distance > GOAL - 16_000) { this.events.trigger('aurora'); return; } this.visit(this.world.loc.randomSecret(), 3500, 'Секретная локация'); }

  // ————————————————— команды панели —————————————————
  command(c: Command) {
    const m = this.motion; switch (c.name) {
      case 'start': void this.unlockAudio(); if (!this.started) { this.started = true; this.place = this.loc.name; if (!this.visited.includes(this.loc.biome.id)) this.visited.push(this.loc.biome.id); this.banner({ kind: 'location', title: this.loc.name, sub: 'Путь домой начинается: 1 000 000 метров' }); this.sfx('horn', 0.8); } this.paused = false; break;
      case 'pause': this.paused = true; break; case 'resume': this.paused = false; this.started = true; break;
      case 'newJourney': this.reset(false); break; case 'resetAll': this.reset(true); break;
      case 'setDistance': this.teleport(c.meters); break; case 'addMeters': { const n = Math.round(m.add(c.meters)); if (n) this.log(`Стример: ${signed(n)} м`, n > 0 ? 'good' : 'bad'); this.started = true; break; }
      case 'setSpeed': this.settings = { ...this.settings, baseSpeed: clamp(c.kmh, 5, 400), rev: this.settings.rev + 1 }; this.shareSettings(); break;
      case 'setLocation': if (m.distance < GOAL - 12_000) this.visit(c.biome, 10_000, 'Стример выбрал'); break;
      case 'setVehicle': this.effects.remove('vehicle'); this.effects.remove('skin'); this.base = { id: c.vehicle, skin: c.skin ?? 'stock' }; if (!this.unlocked.includes(c.vehicle)) this.unlocked.push(c.vehicle); this.applyCar(); break;
      case 'setWeather': this.weather(c.weather, 180); break; case 'setTime': this.world.env.hour = clamp(c.hour, 0, 23.99); break;
      case 'event': { if (c.event !== 'random' && !(c.event in EVENTS)) break; const id = this.events.trigger(c.event); this.log(`Стример запустил: ${EVENTS[id].name}`, 'info'); break; }
      case 'testGift': { const g = this.settings.gifts.find((x) => x.id === c.giftId); if (g) { const n = clamp(Math.floor(c.count) || 1, 1, 1000), user = c.user?.trim() || 'Тестовый зритель'; this.gift({ key: `t${++this.seq}`, source: 'test', giftName: g.name, giftId: g.giftId, coins: g.coins, count: n, userId: `test:${user}`, userName: user }); } break; }
      case 'testStorm': this.testing = c.on; this.testT = 0; break;
      case 'settings': this.settings = { ...mergeSettings(c.settings), rev: Math.max(this.settings.rev, c.settings.rev) + 1 }; this.shareSettings(); break;
      case 'resetLeaders': this.board.reset(); this.feed = []; break; case 'clearTest': this.board.clearTest(); this.feed = this.feed.filter((f) => !f.test); break; case 'reconnect': this.tiktok.apply(this.settings.tiktok, true); break;
    } this.slowT = 0; this.snapT = 0; this.castT = 0; if (c.name !== 'settings') this.saveT = Math.min(this.saveT, 0.5);
  }
  private shareSettings() { const s = this.settings; this.world.apply(s); this.onResize(); this.audio.apply(s.audio); this.tiktok.apply(s.tiktok); this.save.saveSettings(s); useGame.setState({ settings: s }); this.channel.send({ t: 'settings', settings: s }); }
  private teleport(to: number) { this.show.flush(); this.events.clear(); this.portal = null; this.detour = null; this.world.loc.clearOverrides(); this.motion.barrier = null; this.motion.set(to); this.wasFinished = false; useGame.setState({ finish: null }); this.world.director.unlock(); this.world.director.cut('side', 20); this.viewS = this.motion.distance; this.warpK = 1; this.landed = true; this.peak = Math.max(this.peak, this.motion.distance); this.world.road.path.clearInjected(); this.world.jump(this.viewS, true); this.place = ''; this.banners = []; this.bannerUntil = 0; this.checkUnlocks(true); this.checkAchievements(true); if (this.motion.distance >= GOAL - 0.6) this.motion.finished = true; }
  private reset(all: boolean) { this.effects.clear(); this.temp = this.tempSkin = null; this.peak = 0; this.unlocked = ['hatch']; this.base = { id: 'hatch', skin: 'stock' }; this.visited = []; this.elapsed = 0; this.applyCar(true); this.teleport(0); this.world.env.hour = 9; this.feed = []; this.logs = []; this.toasts = []; this.banners = []; this.pushToasts(); if (all) { this.board.reset(); this.records = { ...ZERO_RECORDS }; this.counters = { ...ZERO_COUNTERS }; this.achieved = []; this.unknown.clear(); this.testing = false; this.started = false; } this.paused = false; this.storeGame(); }
  async unlockAudio() { const ok = await this.audio.unlock(); useGame.setState({ audioLocked: !ok }); return ok; }

  // ————————————————— состояние наружу —————————————————
  private dump(): GameSave { return { v: 1, at: Date.now(), distance: this.motion.finished ? GOAL : clamp(this.motion.target, 0, GOAL), peak: this.peak, hour: this.world.env.hour, elapsed: this.elapsed, started: this.started, finished: this.motion.finished, vehicle: this.base.id, skin: this.base.skin, unlocked: this.unlocked, visited: this.visited, achievements: this.achieved, counters: this.counters, records: this.records, board: this.board.dump() }; }
  private cast() { const snap = useGame.getState().snap; if (snap) this.channel.send({ t: 'snap', snap }); }
  private storeGame() { this.save.saveGame(this.dump()); }
  private publish() {
    const m = this.motion, l = this.loc, st = this.settings; const snap: GameSnapshot = {
      now: this.now, testing: this.testing, unknown: [...this.unknown.values()], paused: this.paused, started: this.started, running: this.running, finished: m.finished, distance: m.distance, speed: Math.abs(m.v) * 3.6, goal: GOAL, biome: l.biome.id, biomeName: l.name, nextBiomeName: l.next?.name ?? '', nextBiomeIn: l.next ? Math.max(0, l.next.at - m.distance) : 0,
      vehicle: this.vehicle, vehicleName: VEHICLES[this.vehicle].name, skin: this.skinNow, unlocked: [...this.unlocked], weather: this.world.env.weather, time: this.world.env.hour, totalGifts: this.board.totalGifts, totalCoins: this.board.totalCoins, elapsed: this.elapsed, pending: m.pending, multiplier: this.effects.factor(1), warping: m.phase === 'warp' || !!this.portal, effects: this.effects.view(), challenge: this.events.challenge, feed: this.feed, log: this.logs, leaders: this.leaders, helpers: this.helpers, saboteurs: this.sabs, viewers: this.board.size, records: { ...this.records }, achievements: [...this.achieved], visited: [...this.visited], integration: this.tiktok.state, fps: Math.round(this.world.fps), instances: 1 + this.others.size,
    }; void st; useGame.setState({ snap, linked: true });
  }
  dispose() { this.dead = true; cancelAnimationFrame(this.raf); clearInterval(this.hiddenTimer); removeEventListener('resize', this.onResize); removeEventListener('pagehide', this.onHide); document.removeEventListener('visibilitychange', this.onVisible); this.storeGame(); this.tiktok.dispose(); this.channel.close(); this.world.dispose(); }
}
