import { Application, Container } from 'pixi.js';
import type { SoundName } from '../audio/names';
import { clamp, damp } from '../core/math';
import { rival, TEAMS, type ScoredGift, type Settings, type Team, type Winner } from '../core/types';
import type { Art } from './assets';
import { Backdrop } from './Backdrop';
import { Fighter } from './Fighter';
import { makeAtlas, Particles } from './Particles';
import { Shows, TINT } from './Shows';
import { H, W } from './size';

/** Как далеко стена уходит от середины, пока раунд не решён */
const REACH = 372;
/** Дальше этого от середины толчок стену не выбросит: проигрывающий остаётся в кадре */
const LIMIT = 396;
const HEAT: Record<ScoredGift['tier'], number> = { small: 0.10, medium: 0.24, large: 0.5, epic: 0.8, legendary: 1 };

/** Картинка игры. Правил не знает: получает счёт и подарки, отвечает за движение, свет и эффекты */
export class Stage {
  readonly app = new Application();
  fighters!: Record<Team, Fighter>;
  shows!: Shows;
  onSfx: (name: SoundName, power: number, rate?: number) => void = () => {};
  onBanner: (g: ScoredGift, seconds: number) => void = () => {};
  fps = 60;
  floor = 1560;
  private world = new Container();
  private back = new Container(); private front = new Container();
  private backdrop!: Backdrop; private add!: Particles; private solid!: Particles;
  private heat: Record<Team, number> = { girls: 0, boys: 0 };
  /** Толчок: насколько стену сейчас качнуло от её места. push — сам качок, clash — он же с учётом края */
  private push = 0; private pushV = 0; private clash = 0; private shakeV = 0;
  /** Где стоит стена, в пикселях сцены */
  frontX = W / 2;
  /** Секунд с запуска сцены */
  time = 0;
  private shock = 0;
  private dimGoal = 0; private dimRate = 4;
  private winner: Winner | null = null; private winAt = 0; private confettiAt = 0;
  /** Финал: стена уезжает за край. t — секунды с начала движения, x0 — откуда поехала */
  private run: { team: Team; t: number; x0: number; out: boolean } | null = null;
  private quality: Settings['quality'] = 'auto';
  private slow = 0; private level = 2;
  private box = { w: W, h: H };
  /** Сколько сцены видно за краями кадра 9:16, в пикселях сцены. Ноль везде, кроме полного экрана */
  margin = { x: 0, y: 0 };

  async init(host: HTMLElement) {
    // некоторые площадки запрещают странице создавать код на лету: тогда берётся вариант Pixi без него
    try { new Function('return 1')(); } catch { await import('pixi.js/unsafe-eval'); }
    await this.app.init({ width: W, height: H, antialias: false, resolution: 1, autoDensity: false, preference: 'webgl', powerPreference: 'high-performance', backgroundAlpha: 1, backgroundColor: 0x14060f, autoStart: false, sharedTicker: false });
    this.app.canvas.className = 'stage-canvas'; host.prepend(this.app.canvas);
  }
  build(art: Art) {
    const atlas = makeAtlas(); this.backdrop = new Backdrop(); this.solid = new Particles(atlas, 700, false); this.add = new Particles(atlas, 700, true);
    this.fighters = { girls: new Fighter('girls', art.poses.girls, art.soft), boys: new Fighter('boys', art.poses.boys, art.soft) };
    const { girls, boys } = this.fighters;
    this.world.addChild(this.backdrop.view, this.back, girls.mirror, boys.mirror, girls.shadow, boys.shadow, boys.view, girls.view, this.solid.view, this.front, this.add.view);
    this.app.stage.addChild(this.world);
    const self = this;
    this.shows = new Shows({
      fighters: this.fighters, add: this.add, solid: this.solid, back: this.back, front: this.front, icon: art.icon, soft: art.soft, ring: art.ring, ray: art.ray,
      get floor() { return self.floor; }, get side() { return self.margin.x; }, get top() { return self.margin.y; }, get lite() { return self.level === 0; },
      strike: (t, p) => this.strike(t, p), shake: (p) => { this.shakeV = Math.min(34, Math.max(this.shakeV, p)); }, dim: (v, s) => { this.dimGoal = v; this.dimRate = 3 / Math.max(0.05, s); },
      flash: (t, v) => { const i = t === 'girls' ? 0 : 1; this.backdrop.u.uPulse[i] = Math.max(this.backdrop.u.uPulse[i], v * 1.6); this.shock = Math.max(this.shock, v); },
      sfx: (n, p = 1, r = 1) => this.onSfx(n, p, r), banner: (g, s) => this.onBanner(g, s),
    });
  }

  private strike(t: Team, power: number) {
    const f = this.fighters[t], r = this.fighters[rival(t)]; f.shove(power); r.recoil(power * 1.1); this.pushV += f.dir * 2300 * power ** 0.6; this.shock = Math.max(this.shock, power * 0.4); this.shakeV = Math.max(this.shakeV, Math.min(9, power * 7));
    const i = t === 'girls' ? 0 : 1; this.backdrop.u.uPulse[i] = Math.min(1.4, this.backdrop.u.uPulse[i] + power * 0.5);
    const y = f.point('hands').y; if (f.pose === 'push' && r.pose === 'push') this.add.burst(this.level ? 9 : 4, { shape: 'spark', x: this.frontX + this.clash, y, life: 0.32, size: 74, end: 14, drag: 3, tint: 0xffffff }, [240, 760]);
  }
  gift(g: ScoredGift) { this.heat[g.team] = Math.min(1, this.heat[g.team] + HEAT[g.tier]); this.shows.gift(g); }

  /** Победитель известен: после последней сцены стена уезжает за край вместе с проигравшим */
  finale(team: Team) { this.shows.last(team); this.run = { team, t: 0, x0: 0, out: false }; }

  victory(winner: Winner) {
    const pushed = !!this.run?.out; this.run = null; this.shows.clear(); this.winner = winner; this.winAt = this.time; this.confettiAt = 0.35;
    if (winner === 'draw') { for (const t of TEAMS) this.fighters[t].play('cheer', 99, true); return; }
    const f = this.fighters[winner], l = this.fighters[rival(winner)]; if (!pushed) { l.play('hit', 99, true); l.flashNow(1); l.setGone(true); this.shakeV = 26; this.onSfx('boom', 1); } f.play('win', 99, true); f.setSpot(true); this.shock = 1.4;
    this.world.setChildIndex(f.view, this.world.getChildIndex(this.solid.view) - 1);
  }
  /** Новый раунд: бойцы возвращаются на середину */
  reset() {
    this.run = null;
    if (this.winner) { this.winner = null; this.world.setChildIndex(this.fighters.girls.view, this.world.getChildIndex(this.solid.view) - 1); }
    for (const t of TEAMS) { this.fighters[t].home(); this.heat[t] = 0; } this.shows.clear();
  }

  setQuality(q: Settings['quality']) { this.quality = q; this.slow = 0; this.setLevel(q === 'low' ? 0 : 2); }
  private setLevel(n: number) { this.level = n; this.backdrop.u.uDetail = n ? 1 : 0; for (const t of TEAMS) this.fighters[t].mirror.visible = n > 0; this.fit(); }
  /** Холст рисуется ровно в пикселях экрана: чётко и без лишней работы */
  resize(w: number, h: number, mx = 0, my = 0) { this.box = { w, h }; this.margin = { x: Math.min(mx, W * 3), y: Math.min(my, H) }; this.fit(); }
  private fit() {
    if (!this.backdrop) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2), cap = this.level === 0 ? 0.6 : this.level === 1 ? 0.8 : 1.35, { x, y } = this.margin, w = W + x * 2, h = H + y * 2;
    // на широком экране сцена больше, поэтому общее число точек тоже ограничено
    this.app.renderer.resize(w, h, Math.min(clamp((this.box.w * dpr) / W, 0.35, cap), cap * Math.sqrt((W * H) / (w * h)) * 1.45)); this.app.stage.position.set(x, y); this.backdrop.u.uReach = 1500 + x * 1.4;
    const c = this.app.canvas.style; c.left = `${(-x / W) * 100}%`; c.top = `${(-y / H) * 100}%`; c.width = `${(w / W) * 100}%`; c.height = `${(h / H) * 100}%`;
  }

  /** share: от −1 (ведут мальчики) до +1 (ведут девочки) */
  update(dt: number, share: number, active: boolean) {
    this.time += dt; this.watch(dt);
    const { u } = this.backdrop, w = this.winner, k = w === 'girls' ? 1 : w === 'boys' ? -1 : 0;
    // стена ходит почти до края, но последние пиксели проходит только при победе
    const run = this.run; if (run && !this.shows.waiting) this.drive(run, dt);
    else this.frontX = damp(this.frontX, w ? (k ? W / 2 + k * 60 : W / 2) : W / 2 + share * REACH, this.shows.charging ? 0.2 : 4.4, dt);
    // стена на пружине: подарок бросает её к сопернику, и она отыгрывает назад. Между подарками бойцы раскачивают её сами
    const sway = active && !w && !run ? (Math.sin(this.time * 2.3) * 0.62 + Math.sin(this.time * 3.7 + 1.1) * 0.38) * (42 + 30 * Math.min(1, this.heat.girls + this.heat.boys)) : 0;
    const n = Math.min(4, Math.ceil(dt / 0.009)), h = dt / Math.max(1, n); for (let i = 0; i < n; i++) { this.pushV += ((sway - this.push) * 62 - this.pushV * 6.2) * h; this.push += this.pushV * h; } this.push = clamp(this.push, -300, 300);
    this.clash = run ? this.push * 0.3 : clamp(this.frontX - W / 2 + this.push, -LIMIT, LIMIT) - (this.frontX - W / 2);
    for (const t of TEAMS) { this.heat[t] = damp(this.heat[t], 0, 0.32, dt); }
    const base = active ? 0.22 : 0.06, press = 0.5 + share * 0.5;
    const hands = this.fighters.girls.point('hands').y;
    this.fighters.girls.update({ front: this.frontX, clash: this.clash, floor: this.floor, energy: Math.min(1, base + this.heat.girls), pressure: press, losing: !w && share < 0, dt, time: this.time, side: this.margin.x });
    this.fighters.boys.update({ front: this.frontX, clash: this.clash, floor: this.floor, energy: Math.min(1, base + this.heat.boys), pressure: 1 - press, losing: !w && share > 0, dt, time: this.time, side: this.margin.x });

    this.shock = damp(this.shock, 0, 5, dt); this.shakeV = damp(this.shakeV, 0, 6, dt);
    u.uTime = this.time % 1000; u.uFront = this.frontX; u.uFloor = this.floor; u.uShock = this.shock; u.uDim = damp(u.uDim, this.dimGoal, this.dimRate, dt);
    u.uHeat[0] = this.heat.girls; u.uHeat[1] = this.heat.boys; u.uPulse[0] = damp(u.uPulse[0], 0, 4.5, dt); u.uPulse[1] = damp(u.uPulse[1], 0, 4.5, dt); u.uClash[0] = this.clash; u.uClash[1] = hands;
    u.uWin = w && k ? clamp(u.uWin + k * dt * 1.7, -1, 1) : damp(u.uWin, 0, 9, dt); if (Math.abs(u.uWin) < 0.002) u.uWin = 0;

    // искры в точке схватки и праздник победителя
    if (!w && Math.random() < dt * (active ? 9 + (this.heat.girls + this.heat.boys) * 34 : 3)) this.add.add({ shape: 'spark', x: this.frontX + this.clash, y: hands + (Math.random() - 0.5) * 130, ...this.fling(), life: 0.4, size: 60, end: 10, tint: Math.random() < 0.5 ? TINT.girls.light : TINT.boys.light });
    if (w && this.time - this.winAt > this.confettiAt) { this.confettiAt += 1.25; this.shows.confetti(w, this.level ? 90 : 36); this.onSfx('pop', 0.5); }
    this.shows.tick(dt); this.solid.update(dt); this.add.update(dt);
    const s = this.shakeV, t = this.time * 58; this.world.position.set(Math.sin(t) * s * 0.6 + Math.sin(t * 1.7) * s * 0.4, Math.cos(t * 1.3) * s * 0.55); const z = 1 + s * 0.0011; this.world.scale.set(z); this.world.pivot.set((W * (z - 1)) / 2 / z, (H * (z - 1)) / 2 / z);
    this.app.render();
  }
  /** Стена набирает ход, бьёт в край экрана и выталкивает проигравшего */
  private drive(r: NonNullable<Stage['run']>, dt: number) {
    const f = this.fighters[r.team], l = this.fighters[rival(r.team)], d = f.dir, edge = d > 0 ? W + this.margin.x : -this.margin.x;
    if (r.t === 0) { for (const x of [f, l]) if (x.pose !== 'push') x.play('push', 0); r.x0 = this.frontX; this.onSfx('charge', 0.7); } r.t += dt;
    const q = clamp(r.t / 1.05); this.frontX = r.x0 + (edge + d * 260 - r.x0) * q * q * q; this.heat[r.team] = 1;
    if (!r.out) this.shakeV = Math.max(this.shakeV, 3 + q * 9);
    if (!r.out && (this.frontX - edge) * d >= 0) {
      r.out = true; l.show(false); this.shock = 1.5; this.shakeV = 30; this.onSfx('boom', 1); this.onSfx('smash', 0.9); const y = this.floor - 330, c = TINT[r.team];
      this.add.burst(this.level ? 46 : 16, { shape: 'spark', x: edge, y, life: 0.6, size: 170, end: 30, drag: 2, tint: c.light }, [600, 2000]);
      for (const [delay, end] of [[0, 1100], [0.08, 1900]]) this.add.add({ shape: 'ring', x: edge, y, delay, life: 0.55, size: 120, end, tint: c.light });
      const i = r.team === 'girls' ? 0 : 1; this.backdrop.u.uPulse[i] = 1.4;
    }
  }
  private fling() { const a = Math.random() * 6.28, v = 160 + Math.random() * 420; return { vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: a }; }
  /** Если компьютер не успевает, качество снижается само, а не превращается в слайд-шоу */
  private watch(dt: number) {
    if (dt <= 0) return; this.fps = damp(this.fps, 1 / dt, 1.2, dt);
    if (this.quality !== 'auto' || document.hidden || this.time < 4) return;
    this.slow = this.fps < 45 ? this.slow + dt : Math.max(0, this.slow - dt); if (this.slow > 3 && this.level > 0) { this.slow = 0; this.setLevel(this.level - 1); }
  }
  get frontLine() { return this.frontX + this.clash; }
  get stats() { return { particles: this.add.alive + this.solid.alive, shows: this.shows.waiting, level: this.level, front: this.frontX }; }
}
