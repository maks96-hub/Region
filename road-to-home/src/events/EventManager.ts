import * as THREE from 'three';
import type { Banner, Challenge, EventId, LogItem, SkinId, WeatherId } from '../core/types';
import { EVENTS, EVENT_ORDER } from '../config/events';
import { GOAL, HOME_LENGTH } from '../config/route';
import { U } from '../engine/uniforms';
import type { Motion } from '../engine/Motion';
import type { World } from '../engine/World';
import type { Effects } from '../game/Effects';
import type { Counters } from '../config/achievements';
import type { Sfx } from '../audio/AudioManager';
import { smoothstep } from '../core/math';
import { Balloons, HERD, Herd, Meteors, Rival, Rocks, Ufo } from './actors';

/** Всё, что события могут сделать с игрой. Движок передаёт сюда себя */
export interface EventHost {
  readonly world: World; readonly motion: Motion; readonly effects: Effects; readonly counters: Counters; readonly now: number;
  reward(meters: number, reason: string): void;
  log(text: string, tone: LogItem['tone']): void;
  banner(b: Omit<Banner, 'id'>): void;
  sfx(name: Sfx, volume?: number): void;
  weather(id: WeatherId, seconds: number): void;
  skin(skin: SkinId, seconds: number): void;
  secret(): void;
}
/** Событие, которое занимает дорогу целиком. Одновременно идёт только одно */
interface Stage { id: EventId; update(dt: number): boolean; gift?(meters: number, count: number): void; challenge?(): Challenge | null; end(): void }

const AMBIENT = new Set<EventId>(['rain', 'storm', 'fogbank', 'rainbow', 'double', 'puncture', 'aurora', 'balloons', 'fireworks', 'rarecar']);
const FIREWORK = ['#ff5a4a', '#ffd24a', '#5af5e2', '#ff8ad0', '#8ad0ff', '#b8ff7a'];

/** Режиссёр неожиданностей: выбирает момент, ставит события в очередь и следит, чтобы они не мешали друг другу */
export class EventManager {
  private stage: Stage | null = null; private queue: EventId[] = []; private wait = 75; private recent: EventId[] = []; private balloons: Balloons | null = null; private fw = 0; private fwT = 0;
  private hourBack: { from: number; to: number; t: number } | null = null; private savedHour: number | null = null;
  constructor(private g: EventHost) {}

  get current() { return this.stage?.id ?? null; }
  get challenge() { return this.stage?.challenge?.() ?? null; }
  get queued() { return this.queue.length; }

  /** Запуск по подарку, из панели или по случаю. Возвращает, что именно началось */
  trigger(id: EventId | 'random'): EventId {
    const e = id === 'random' ? this.pick(true) : id; if (AMBIENT.has(e)) this.ambient(e); else if (this.stage || this.busy) { if (this.queue.length < 6) this.queue.push(e); } else this.start(e); return e;
  }
  private get busy() { return this.g.motion.phase !== 'drive'; }
  private pick(any = false): EventId {
    const s = this.g.motion.distance, near = s > GOAL - HOME_LENGTH - 1500, list = EVENT_ORDER.filter((e) => EVENTS[e].weight > 0 && !this.recent.includes(e) && !(near && ['megabridge', 'megatunnel', 'secret', 'ufo'].includes(e)) && this.allowed(e)), sum = list.reduce((a, e) => a + (any ? Math.sqrt(EVENTS[e].weight) : EVENTS[e].weight), 0); let r = Math.random() * sum;
    for (const e of list) { r -= any ? Math.sqrt(EVENTS[e].weight) : EVENTS[e].weight; if (r <= 0) return e; } return 'fireworks';
  }
  /** В космосе не бывает дождя, а под водой — воздушных шаров */
  private allowed(e: EventId) { const b = this.g.world.loc.at(this.g.motion.distance).biome; return !b.secret || ['double', 'puncture', 'rarecar', 'fireworks', 'rival'].includes(e); }

  gift(meters: number, count: number) { this.stage?.gift?.(meters, count); }

  update(dt: number, auto: boolean, interval: number) {
    if (this.stage) { if (this.stage.update(dt)) { const s = this.stage; this.stage = null; s.end(); this.wait = Math.max(this.wait, 12); } } else if (!this.busy && Math.abs(this.g.motion.pending) < 300 && this.queue.length) this.start(this.queue.shift()!);
    if (auto && !this.stage && !this.queue.length) { this.wait -= dt; if (this.wait <= 0 && !this.busy && this.g.motion.distance < GOAL - 2500) { this.trigger(this.pick()); this.wait = interval * (0.7 + Math.random() * 0.6); } }
    if (this.balloons) { this.balloons.update(dt, this.g.motion.distance, this.g.motion.v); if (this.balloons.gone) { this.balloons.dispose(); this.balloons = null; } }
    if (this.fw > 0) { this.fw -= dt; this.fwT -= dt; if (this.fwT <= 0) { this.fwT = 0.22 + Math.random() * 0.4; this.rocket(); } }
    if (this.hourBack) { const h = this.hourBack; h.t = Math.min(1, h.t + dt / 5); this.g.world.env.hour = (((h.from + (h.to - h.from) * smoothstep(0, 1, h.t)) % 24) + 24) % 24; if (h.t >= 1) this.hourBack = null; }
  }
  /** Прыжок на другой метр: всё, что стояло на старом месте дороги, там и остаётся */
  onJump() { if (this.stage && ['animals', 'roadblock', 'meteors', 'rival'].includes(this.stage.id)) { const s = this.stage; this.stage = null; s.end(); } if (this.balloons) { this.balloons.dispose(); this.balloons = new Balloons(this.g.world, this.g.motion.target); } }
  fireworks(seconds: number) { this.fw = Math.max(this.fw, seconds); }
  clear() { const s = this.stage; this.stage = null; s?.end(); this.queue = []; this.balloons?.dispose(); this.balloons = null; this.fw = 0; this.hourBack = null; this.g.world.env.aurora = this.g.world.env.rainbow = 0; }

  private rocket() { const w = this.g.world, v = new THREE.Vector3(), s = Math.min(this.g.motion.distance + (Math.random() - 0.35) * 90, GOAL + 80), u = -(26 + Math.random() * 60); w.road.point(Math.max(0, s), u, v); w.fx.firework(v.x, w.hero.pos.y + 2, v.z, FIREWORK[Math.floor(Math.random() * FIREWORK.length)]); this.g.sfx('launch', 0.5); }
  /** Плавно перевести часы (по кратчайшему пути вперёд) */
  private toHour(h: number) { const from = this.g.world.env.hour; let to = h; while (to < from - 0.01) to += 24; this.hourBack = { from, to, t: 0 }; }

  private announce(id: EventId, title?: string, note?: string) { const i = EVENTS[id]; this.g.counters.events++; this.recent = [id, ...this.recent].slice(0, 5); this.g.banner({ kind: 'event', title: title ?? i.name, sub: note ?? i.note, tone: i.tone }); this.g.log(title ?? i.name, i.tone); this.g.sfx(i.tone === 'bad' ? 'alarm' : i.tone === 'rare' ? 'rare' : 'event'); }

  // ————— события-настроения: идут параллельно со всем остальным —————
  private ambient(id: EventId) {
    const { effects: fx, now } = this.g, i = EVENTS[id], env = this.g.world.env; this.announce(id);
    // красивое в небе надо успеть показать: камера ненадолго поднимает взгляд
    if ((id === 'rainbow' || id === 'aurora' || id === 'balloons' || id === 'fireworks') && !this.stage) this.g.world.director.lock('sky', id === 'fireworks' ? 21 : 15);
    if (id === 'rain') { this.g.weather('rain', i.seconds); fx.add({ id: 'ev-rain', label: i.name, tone: i.tone }, i.seconds, now); }
    else if (id === 'storm') { this.g.weather('storm', i.seconds); fx.add({ id: 'ev-storm', label: i.name, tone: i.tone, speed: 0.8 }, i.seconds, now); }
    else if (id === 'fogbank') { this.g.weather('fog', i.seconds); fx.add({ id: 'ev-fog', label: i.name, tone: i.tone, speed: 0.85 }, i.seconds, now); }
    else if (id === 'rainbow') { env.rainbow = 1; if (['rain', 'storm', 'fog'].includes(env.weather)) this.g.weather('clear', i.seconds); fx.add({ id: 'ev-rainbow', label: 'Радуга ×1,5', tone: i.tone, forward: 1.5, onEnd: () => { env.rainbow = 0; } }, i.seconds, now); }
    else if (id === 'double') fx.add({ id: 'ev-double', label: 'Метры ×2', tone: i.tone, forward: 2, back: 2 }, i.seconds, now);
    else if (id === 'puncture') { this.g.world.hero.flat = 1; this.g.sfx('pop'); fx.add({ id: 'ev-flat', label: i.name, tone: i.tone, speed: 0.35, onEnd: () => { this.g.world.hero.flat = 0; this.g.log('Колесо заменили, едем дальше', 'good'); } }, i.seconds, now); }
    else if (id === 'aurora') { if (this.savedHour === null) this.savedHour = env.hour; this.toHour(23.2); env.aurora = 1; this.g.weather('clear', i.seconds); fx.add({ id: 'ev-aurora', label: i.name, tone: i.tone, forward: 1.25, onEnd: () => { env.aurora = 0; if (this.savedHour !== null) this.toHour(this.savedHour + i.seconds / 60); this.savedHour = null; } }, i.seconds, now); }
    else if (id === 'balloons') { this.balloons?.dispose(); this.balloons = new Balloons(this.g.world, this.g.motion.distance); fx.add({ id: 'ev-balloons', label: 'Шары: вперёд ×2', tone: i.tone, forward: 2, onEnd: () => { if (this.balloons) this.balloons.leaving = true; } }, i.seconds, now); }
    else if (id === 'fireworks') { this.fireworks(i.seconds); if (env.hour > 6 && env.hour < 19.5) { if (this.savedHour === null) this.savedHour = env.hour; this.toHour(21.3); fx.add({ id: 'ev-salute', label: i.name, tone: i.tone, onEnd: () => { if (this.savedHour !== null) this.toHour(this.savedHour + 0.3); this.savedHour = null; } }, i.seconds, now); } }
    else if (id === 'rarecar') this.g.skin((['gold', 'chrome', 'neon'] as SkinId[])[Math.floor(Math.random() * 3)], i.seconds);
  }

  // ————— события на дороге —————
  private start(id: EventId) {
    const w = this.g.world, m = this.g.motion, s = m.distance, sec = EVENTS[id].seconds;
    if (id === 'animals') this.stage = this.animals(s);
    else if (id === 'roadblock') this.stage = this.roadblock(s, sec);
    else if (id === 'rival') this.stage = this.rival(sec);
    else if (id === 'ufo') this.stage = this.ufo();
    else if (id === 'meteors') this.stage = this.meteors(sec);
    else if (id === 'megabridge' || id === 'megatunnel') {
      const bridge = id === 'megabridge', from = s + 420, len = bridge ? 1100 : 900; if (!w.road.path.inject(bridge ? 'bridge' : 'tunnel', from, len)) { this.trigger('fireworks'); return; }
      w.road.rebuildFrom(from - 160); this.announce(id); let lock = false;
      this.stage = { id, update: () => { const d = m.distance - from; if (!lock && d > 120) { lock = true; w.director.lock(bridge ? 'wide' : 'low', 12); } return d > len || d < -900 || m.phase === 'warp'; }, end: () => this.g.log(bridge ? 'Мост-гигант пройден' : 'Свет в конце тоннеля', 'good') };
    } else if (id === 'secret') { this.g.counters.events++; this.recent = [id, ...this.recent].slice(0, 5); this.g.secret(); } else this.ambient(id);
  }
  /** Точка впереди, где машина успеет красиво затормозить, не на мосту и не в тоннеле */
  private spot(s: number, ahead: number) { const p = this.g.world.road.path; let at = s + ahead; for (let i = 0; i < 12; i++) { if (!p.featuresBetween(at - 25, at + 40).length) return at; at += 40; } return at; }

  private animals(s: number): Stage {
    const { world: w, motion: m } = this.g, b = w.loc.at(s).biome.id, h = HERD[b] ?? HERD.countryside!, at = this.spot(s, 150 + m.v * 2.2), herd = new Herd(w, at, h.kind, h.n), t0 = this.g.now; m.barrier = at; this.announce('animals', h.name); let near = false, horn = 0, done = false;
    return {
      id: 'animals', gift: (mt) => { if (mt > 0) { herd.hurry(); this.g.sfx('horn', 0.7); } },
      update: (dt) => { const d = at - m.distance; if (!near && d < 95) { near = true; w.director.lock('event', 26); } herd.update(dt, d < 62); if (near && d < 6) { horn -= dt; if (horn <= 0) { horn = 4 + Math.random() * 3; this.g.sfx(h.kind === 'cow' ? 'moo' : h.kind === 'duck' ? 'quack' : 'horn', 0.6); } } if (herd.clear && !done) { done = true; m.barrier = null; this.g.counters.animals++; this.g.log('Все перешли, спасибо за терпение', 'good'); w.director.unlock(); w.director.cut('side', 20); } return (done && m.distance > at + 90) || m.distance < at - 1500 || this.g.now - t0 > 90; },
      end: () => { m.barrier = null; herd.dispose(); w.director.unlock(); },
    };
  }
  private roadblock(s: number, sec: number): Stage {
    const { world: w, motion: m } = this.g, need = 12, at = this.spot(s, 170 + m.v * 2.2), rocks = new Rocks(w, at, need, w.loc.at(s).biome.ground.rock); m.barrier = at; this.announce('roadblock'); let progress = 0, until = 0, over = false, near = false; const t0 = this.g.now;
    const open = (win: boolean) => { over = true; m.barrier = null; w.director.unlock(); w.director.cut('side', 16); if (win) { this.g.counters.blocksCleared++; this.g.sfx('win'); this.g.reward(500, 'Завал разобран'); } else { rocks.blast(99); this.g.sfx('fail'); this.g.reward(-300, 'Пришлось ехать в объезд'); } };
    return {
      id: 'roadblock', gift: (_m, n) => { if (over) return; progress += n; rocks.blast(Math.min(n, 12)); this.g.sfx('rocks'); w.director.hit(0.25); if (progress >= need) open(true); },
      challenge: () => (over ? null : { title: 'Завал на дороге', hint: 'Любой подарок убирает камень', progress, goal: need, until: until || this.g.now + sec, total: sec, tone: 'bad' }),
      update: (dt) => { rocks.update(dt); const d = at - m.distance; if (!near && d < 95) { near = true; w.director.lock('event', sec + 12); until = this.g.now + sec; } if (!over && until && this.g.now > until) open(false); return (over && m.distance > at + 110) || (over && m.distance < at - 700) || this.g.now - t0 > sec + 70; },
      end: () => { m.barrier = null; rocks.dispose(); w.director.unlock(); },
    };
  }
  private rival(sec: number): Stage {
    const { world: w, motion: m } = this.g, car = new Rival(w), until = this.g.now + sec, goal = 500; let push = 0, over = 0, win = false; this.announce('rival'); w.traffic.quiet = true; this.g.sfx('horn', 0.6);
    const finish = (ok: boolean) => { win = ok; over = 0.001; if (ok) { this.g.counters.rivalsWon++; this.g.sfx('win'); this.g.reward(1000, 'Обошли соперника'); } else { this.g.sfx('fail'); this.g.reward(-200, 'Соперник ушёл вперёд'); } };
    return {
      id: 'rival', gift: (mt) => { if (!over) push = Math.max(0, push + mt); },
      challenge: () => (over ? null : { title: 'Гонка с соперником', hint: 'Подарки «вперёд» помогают обойти', progress: Math.min(goal, Math.round(push)), goal, until, total: sec, tone: 'rare' }),
      update: (dt) => { const k = Math.min(1, push / goal); if (!over) { if (push >= goal) finish(true); else if (this.g.now > until) finish(false); } else over += dt; car.update(dt, m.distance, m.v, over ? (win ? -60 : 90) * Math.min(1, over / 2.5) : 7.2 - k * 13 + Math.sin(this.g.now * 0.9) * 0.9, U.uNight.value); return over > 4.5; },
      end: () => { car.dispose(); w.traffic.quiet = false; },
    };
  }
  private ufo(): Stage {
    const { world: w } = this.g, ship = new Ufo(w); let t = 0, sent = false; this.announce('ufo'); w.director.lock('sky', 11); this.g.sfx('ufo');
    return {
      id: 'ufo', update: (dt) => {
        t += dt; ship.y = t < 2.6 ? 46 - 34 * smoothstep(0, 2.6, t) : t > 8.4 ? 12 + 60 * smoothstep(8.4, 10.6, t) : 12; const hold = t > 2.8 && t < 7.4; w.lift = hold ? 4.6 : 0; ship.update(dt, t, hold ? 1 : 0); w.weightlessBoost = hold ? 1 : 0;
        if (hold && Math.random() < dt * 40) { const p = w.hero.pos, a = Math.random() * 6.28, r = Math.random() * 2.8; w.fx.emit({ x: p.x + Math.cos(a) * r, y: p.y + 0.3, z: p.z + Math.sin(a) * r, vy: 6, life: 1.3, size: 0.16, color: '#9afff0', hdr: 3, glow: true, drag: 0 }); }
        if (!sent && t > 7.2) { sent = true; const good = Math.random() < 0.62, n = Math.round((good ? 500 + Math.random() * 3500 : -(200 + Math.random() * 1300)) / 50) * 50; this.g.sfx('teleport'); this.g.reward(n, good ? 'НЛО подбросило вперёд' : 'НЛО вернуло назад'); } return t > 10.8;
      }, end: () => { w.lift = 0; w.weightlessBoost = 0; ship.dispose(); },
    };
  }
  private meteors(sec: number): Stage {
    const { world: w, motion: m } = this.g, rain = new Meteors(w); let t = 0, next = 1.2, n = 0; this.announce('meteors'); w.director.lock('sky', sec - 4); rain.onHit = (near) => { w.director.hit(near * 0.75); this.g.sfx('boom', 0.3 + near * 0.7); };
    return { id: 'meteors', update: (dt) => { t += dt; next -= dt; if (next <= 0 && t < sec - 5) { next = 0.45 + Math.random() * 1.1; n++; rain.spawn(m.distance + m.v * 1.6 + (Math.random() - 0.35) * 34, -(9 + Math.random() * (n % 4 ? 60 : 8))); } rain.update(dt, m.distance); return t > sec; }, end: () => { rain.dispose(); this.g.reward(200, 'Подобрали осколок метеорита'); } };
  }
}
