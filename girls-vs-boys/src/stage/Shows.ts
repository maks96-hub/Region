import gsap from 'gsap';
import { Container, Sprite, type Texture } from 'pixi.js';
import { pick, rand } from '../core/math';
import { comboRate } from '../audio/Sound';
import type { SoundName } from '../audio/names';
import { rival, type ScoredGift, type Team, type Tier } from '../core/types';
import type { Fighter } from './Fighter';
import type { Particles, Shape } from './Particles';
import { W } from './size';

/** Точка за краем экрана на стороне команды: d > 0 — слева */
const off = (d: number, n: number, side: number) => (d > 0 ? -n - side : W + n + side);

export interface ShowStage {
  fighters: Record<Team, Fighter>;
  add: Particles; solid: Particles;
  back: Container; front: Container;
  icon(id: string): Texture;
  soft: Texture; ring: Texture; ray: Texture;
  floor: number;
  /** Сколько сцены видно сбоку от кадра: подарки влетают из-за этого края */
  side: number;
  /** И сколько сверху */
  top: number;
  /** Удар команды: толкает линию фронта, соперника и камеру */
  strike(team: Team, power: number): void;
  shake(power: number): void;
  dim(v: number, seconds: number): void;
  flash(team: Team, v: number): void;
  sfx(name: SoundName, power?: number, rate?: number): void;
  banner(g: ScoredGift, seconds: number): void;
  lite: boolean;
}

export const TINT = {
  girls: { main: 0xff5fa8, light: 0xffc4e0, deep: 0xc2186b, rgb: [1.0, 0.42, 0.72] as [number, number, number] },
  boys: { main: 0x3fa4ff, light: 0xbfe4ff, deep: 0x1452d6, rgb: [0.35, 0.72, 1.0] as [number, number, number] },
} as const;
const GOLD: [number, number, number] = [1.0, 0.82, 0.38];
const SIGN: Record<Team, Shape> = { girls: 'heart', boys: 'bolt' };

type Act = 'drop' | 'barrage' | 'fly' | 'ram' | 'giant' | 'cannon' | 'petals';
/** У каждого подарка своя сцена. Незнакомый подарок получает сцену по цене */
const ACTS: Record<string, Act> = { rosa: 'petals', crown: 'drop', hearts: 'barrage', swan: 'fly', galaxy: 'giant', universe: 'giant', friends: 'drop', gamepad: 'barrage', glasses: 'drop', moneygun: 'cannon', car: 'ram', lion: 'giant' };
/** И свой голос. Незнакомый подарок говорит голосом команды */
const VOICES: Record<string, SoundName> = { rosa: 'harp', crown: 'crown', hearts: 'hearts', swan: 'swan', galaxy: 'warp', universe: 'warp', friends: 'chain', gamepad: 'arcade', glasses: 'scratch', moneygun: 'cash', car: 'engine', lion: 'roar' };
const voiceOf = (g: ScoredGift): SoundName => VOICES[g.rule?.icon ?? ''] ?? (g.team === 'girls' ? 'harp' : 'arcade');
const MAX_ORBS = 5, MAX_SHOWS = 5;
const RANK: Record<Tier, number> = { small: 0, medium: 1, large: 2, epic: 3, legendary: 4 };

/**
 * Режиссёр подарков. Мелкие подарки летят к персонажу шариками, дорогие получают отдельную сцену.
 * Сцены идут по очереди. Если подарков слишком много, лишние мелкие сливаются в один удар,
 * а самые дешёвые сцены заменяются шариком: очки при этом уже засчитаны.
 */
export class Shows {
  private orbs: Record<Team, number> = { girls: 0, boys: 0 };
  private saved: Record<Team, number> = { girls: 0, boys: 0 };
  private queue: ScoredGift[] = [];
  private playing: gsap.core.Timeline | null = null;
  private live = new Set<gsap.core.Animation>();
  private cheered: Record<Team, number> = { girls: -9, boys: -9 };
  private clock = 0;
  constructor(private s: ShowStage) {}

  get waiting() { return this.queue.length + (this.playing ? 1 : 0); }
  /** Сцена готовит удар: стена ждёт его и двигается после попадания */
  get charging() { return !!this.playing && !this.struck; }
  private struck = false;
  /** Раунд решён: доигрываем начатое и одну сцену победителя */
  last(t: Team) { this.queue = this.queue.filter((g) => g.team === t).slice(0, 1); }
  tick(dt: number) { this.clock += dt; }

  gift(g: ScoredGift) {
    if (RANK[g.tier] < 2) { this.orb(g); return; }
    this.queue.push(g); this.queue.sort((a, b) => RANK[b.tier] - RANK[a.tier]);
    while (this.queue.length > MAX_SHOWS) this.orb(this.queue.pop()!);
    this.nextShow();
  }
  /** Конец раунда: незаконченные сцены уступают место победе */
  clear() {
    for (const a of this.live) a.kill(); this.live.clear(); this.playing = null; this.queue = []; this.orbs = { girls: 0, boys: 0 }; this.saved = { girls: 0, boys: 0 };
    for (const c of [this.s.back, this.s.front]) for (const x of c.removeChildren()) x.destroy();
    this.s.dim(0, 0.2);
  }
  private keep<T extends gsap.core.Animation>(a: T): T { this.live.add(a); return a; }
  private sprite(tex: Texture, size: number, layer: Container, add = false): Sprite { const x = new Sprite(tex); x.anchor.set(0.5); x.width = x.height = size; if (add) x.blendMode = 'add'; layer.addChild(x); return x; }
  private cheer(team: Team, every: number) {
    const f = this.s.fighters[team]; if (f.pose !== 'push' || this.clock - this.cheered[team] < every) return;
    this.cheered[team] = this.clock; f.play('cheer', 0.97); this.s.sfx('cheer');
  }

  // ——— шарик с подарком ———
  private orb(g: ScoredGift) {
    const { s } = this, t = g.team, medium = RANK[g.tier] >= 1, power = medium ? 0.75 : Math.min(0.36 + Math.log10(g.points + 1) * 0.16, 0.7);
    if (this.orbs[t] >= MAX_ORBS) { this.saved[t] = Math.min(this.saved[t] + power * 0.25, 1); return; }
    this.orbs[t]++;
    const f = s.fighters[t], d = f.dir, size = medium ? 178 : 128, c = TINT[t], from = { x: off(d, 90, s.side), y: s.floor - rand(180, 640) }, node = new Container();
    const halo = new Sprite(s.soft); halo.anchor.set(0.5); halo.width = halo.height = size * 2.1; halo.tint = c.light; halo.alpha = 0.95; halo.blendMode = 'add';
    const icon = new Sprite(s.icon(g.rule?.icon ?? 'gift')); icon.anchor.set(0.5); icon.width = icon.height = size; node.addChild(halo, icon); node.position.set(from.x, from.y); s.front.addChild(node);
    const o = { q: 0 }, up = rand(150, 300), spin = d * rand(0.6, 1.4);
    s.sfx('whoosh', medium ? 0.6 : 0.3);
    const tl = this.keep(gsap.timeline({ onComplete: () => { this.live.delete(tl); } }));
    tl.to(o, {
      q: 1, duration: medium ? 0.66 : rand(0.46, 0.6), ease: 'power1.in',
      onUpdate: () => {
        const p = f.point('chest'), q = o.q; node.x = from.x + (p.x - from.x) * q; node.y = from.y + (p.y - from.y) * q - Math.sin(q * Math.PI) * up; node.rotation = (1 - q) * spin; node.scale.set(0.7 + Math.sin(q * Math.PI) * 0.5);
        if (!s.lite || Math.random() < 0.4) s.solid.add({ shape: SIGN[t], x: node.x, y: node.y, vx: rand(-60, 60), vy: rand(-60, 60), life: 0.45, size: 30, end: 4, tint: pick([c.main, c.light, 0xffffff]), rot: rand(-0.5, 0.5) });
      },
    });
    tl.call(() => {
      this.orbs[t]--; node.destroy({ children: true }); const p = f.point('chest'), total = power + this.saved[t]; this.saved[t] = 0;
      s.add.burst(s.lite ? 6 : 12, { shape: 'spark', x: p.x, y: p.y, life: 0.35, size: 90, end: 20, drag: 3, tint: c.light }, [300, 820]);
      s.solid.burst(medium ? 16 : 7, { shape: SIGN[t], x: p.x, y: p.y, life: 0.8, size: 42, end: 14, drag: 1.6, g: 520, tint: c.main, spin: 2 }, [180, 560], -Math.PI / 2, 4.2);
      s.add.add({ shape: 'ring', x: p.x, y: p.y, life: 0.38, size: 70, end: medium ? 620 : 380, tint: c.light, alpha: 0.9 });
      f.light(p.x + d * 60, p.y - 60, medium ? 1.5 : 1, c.rgb); s.strike(t, total); s.sfx(t === 'girls' ? 'ting' : 'bonk', medium ? 0.95 : 0.7, comboRate(g.combo)); if (medium && (g.rule?.coins ?? g.event.coins) >= 10) s.sfx(voiceOf(g), 0.85);
      if (medium && ACTS[g.rule?.icon ?? ''] === 'petals') this.petals(t, 46);
    });
    // сначала толчок, потом радость: пока руки подняты, толкать нечем
    if (medium) tl.call(() => this.cheer(t, 4.5), undefined, '+=0.55');
  }
  private petals(t: Team, n: number) { const d = this.s.fighters[t].dir; for (let i = 0; i < n; i++) this.s.solid.add({ shape: 'petal', x: off(d, rand(20, 180), this.s.side), y: rand(500, this.s.floor - 100), vx: d * rand(420, 900), vy: rand(-90, 60), g: 60, drag: 0.35, life: rand(1.2, 2.1), delay: rand(0, 0.5), size: rand(34, 62), tint: pick([0xe21d4f, 0xff5a86, 0xffa3bf, 0xb80f3c]), spin: rand(-4, 4), sway: 120 }); }

  // ——— большие сцены ———
  private nextShow() {
    if (this.playing || !this.queue.length) return;
    this.struck = false; const g = this.queue.shift()!, act = ACTS[g.rule?.icon ?? ''] ?? (RANK[g.tier] >= 3 ? 'giant' : 'drop'), tl = (this.playing = this.keep(gsap.timeline()));
    this[act === 'petals' ? 'drop' : act](g, tl);
    tl.call(() => { this.live.delete(tl); this.playing = null; this.nextShow(); }, undefined, '+=0.12');
  }
  private power(g: ScoredGift) { return 0.9 + RANK[g.tier] * 0.35; }
  private open(g: ScoredGift, tl: gsap.core.Timeline, hold: number) {
    const r = RANK[g.tier]; this.s.banner(g, hold); if (r >= 3) tl.call(() => this.s.dim(r === 4 ? 0.8 : 0.55, 0.3), undefined, 0); if (r >= 3) tl.call(() => this.s.dim(0, 0.35), undefined, hold);
  }
  private charge(t: Team, tl: gsap.core.Timeline, at: number, len: number, hue = TINT[t].light) {
    const { s } = this, f = s.fighters[t];
    tl.call(() => { f.play('super', 99, true); s.sfx('charge', 0.8); }, undefined, at);
    const steps = Math.round(len / 0.06);
    for (let i = 0; i < steps; i++) tl.call(() => { const p = f.point('chest'); for (let k = 0; k < (s.lite ? 1 : 3); k++) { const a = rand(0, 6.28), r = rand(280, 520); s.add.add({ shape: 'spark', x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, vx: -Math.cos(a) * 700, vy: -Math.sin(a) * 700, rot: a, life: 0.4, size: 90, end: 30, tint: hue }); } f.light(p.x, p.y - 80, 0.9, TINT[t].rgb); }, undefined, at + i * 0.06);
  }
  /** Луч от персонажа к сопернику */
  private beam(g: ScoredGift, tl: gsap.core.Timeline, at: number, len = 0.42) {
    const { s } = this, t = g.team, f = s.fighters[t], r = s.fighters[rival(t)], c = TINT[t], pw = this.power(g);
    tl.call(() => {
      const a = f.point('hands'), b = r.point('chest'), box = new Container(); box.position.set(a.x, a.y); box.rotation = Math.atan2(b.y - a.y, b.x - a.x); const L = Math.hypot(b.x - a.x, b.y - a.y) + 60;
      const mk = (h: number, tint: number, al: number) => { const x = new Sprite(s.ray); x.anchor.set(0, 0.5); x.width = L; x.height = h; x.tint = tint; x.alpha = al; x.blendMode = 'add'; box.addChild(x); return x; };
      const w = Math.min(1.45, pw); mk(300 * w, c.main, 0.9); mk(150 * w, c.light, 0.9); mk(64 * w, 0xffffff, 1); s.front.addChild(box); box.scale.y = 0.05;
      this.keep(gsap.to(box.scale, { y: 1, duration: 0.07, ease: 'back.out(3)' })); this.keep(gsap.to(box.scale, { y: 0, duration: 0.18, delay: len, ease: 'power2.in', onComplete: () => box.destroy({ children: true }) }));
      this.impact(t, pw); s.sfx('blast', Math.min(1, 0.6 + pw * 0.2));
    }, undefined, at);
    tl.call(() => { if (f.pose === 'super') f.play('super', 0.32); }, undefined, at + len);
  }
  /** Попадание по сопернику */
  private impact(t: Team, pw: number) {
    this.struck = true; const { s } = this, r = s.fighters[rival(t)], p = r.point('chest'), c = TINT[t], d = s.fighters[t].dir;
    r.play('hit', 0.95); r.flashNow(0.9); r.light(p.x - d * 80, p.y, 2.4, c.rgb); s.strike(t, pw * 1.7); s.shake(pw * 13); s.flash(t, Math.min(0.75, pw * 0.36));
    s.add.add({ shape: 'glow', x: p.x, y: p.y, life: 0.24, size: Math.min(760, 540 * pw), end: 180, tint: c.light, alpha: 0.6 }); for (const [k, e] of [[0, 760], [0.07, 1150]]) s.add.add({ shape: 'ring', x: p.x, y: p.y, delay: k, life: 0.5, size: 90, end: e * pw, tint: c.light });
    s.add.burst(s.lite ? 14 : 34, { shape: 'spark', x: p.x, y: p.y, life: 0.5, size: 150, end: 30, drag: 2.2, tint: c.light }, [500, 1700]);
    s.solid.burst(s.lite ? 12 : 30, { shape: SIGN[t], x: p.x, y: p.y, life: 1.2, size: 58, end: 20, g: 900, drag: 0.9, tint: c.main, spin: 3 }, [300, 1100], -Math.PI / 2, 4.6); s.solid.burst(8, { shape: 'smoke', x: p.x, y: p.y, life: 0.8, size: 150, end: 320, drag: 2, tint: 0xffffff, alpha: 0.6 }, [60, 260]);
  }
  private iconSprite(g: ScoredGift, size: number, layer = this.s.front) { return this.sprite(this.s.icon(g.rule?.icon ?? 'gift'), size, layer); }

  /** Подарок падает в луче света прямо на голову, персонаж заряжается и бьёт */
  private drop(g: ScoredGift, tl: gsap.core.Timeline) {
    const { s } = this, f = s.fighters[g.team], r = RANK[g.tier], hold = r >= 3 ? 2.5 : 1.75; this.open(g, tl, hold);
    const p = f.point('head'), light = new Sprite(s.ray); light.anchor.set(0, 0.5); light.rotation = Math.PI / 2; light.position.set(p.x, -40 - s.top); light.width = s.floor + 60 + s.top; light.height = 0; light.tint = 0xfff0c0; light.alpha = 0.75; light.blendMode = 'add'; s.back.addChild(light);
    const x = this.iconSprite(g, 250 + r * 30), k = x.scale.x; x.position.set(p.x, -220); x.scale.set(k * 1.25); s.sfx(voiceOf(g));
    tl.to(light, { height: 430, duration: 0.25, ease: 'power3.out' }, 0).to(x, { y: p.y - 60, duration: 0.55, ease: 'bounce.out' }, 0.08).to(x.scale, { x: k, y: k, duration: 0.5 }, 0.08).to(x, { rotation: 0.16, duration: 0.12, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 0.5);
    for (let i = 0; i < 12; i++) tl.call(() => s.add.add({ shape: 'star', x: x.x + rand(-170, 170), y: x.y + rand(-150, 150), life: 0.6, size: 10, end: rand(50, 100), tint: 0xffe9a8, spin: 2 }), undefined, 0.2 + i * 0.05);
    tl.call(() => { f.light(p.x, p.y - 160, 2, GOLD); s.add.add({ shape: 'ring', x: p.x, y: p.y - 40, life: 0.5, size: 100, end: 760, tint: 0xffe3a0 }); s.solid.burst(18, { shape: 'coin', x: p.x, y: p.y - 60, life: 1, size: 44, end: 40, g: 1300, drag: 0.4, spin: 5 }, [250, 760], -Math.PI / 2, 2.6); }, undefined, 0.36);
    this.charge(g.team, tl, 0.62, hold - 1.1); tl.to(x.scale, { x: 0, y: 0, duration: 0.2, ease: 'back.in(2)' }, hold - 0.72).to(light, { height: 0, duration: 0.25 }, hold - 0.6).call(() => { x.destroy(); light.destroy(); }, undefined, hold - 0.3); this.beam(g, tl, hold - 0.42);
  }

  /** Очередь из подарков: каждый попадает по сопернику */
  private barrage(g: ScoredGift, tl: gsap.core.Timeline) {
    const { s } = this, t = g.team, f = s.fighters[t], r = s.fighters[rival(t)], n = 5, hold = 2.0, c = TINT[t]; this.open(g, tl, hold); s.sfx(voiceOf(g)); this.charge(t, tl, 0, 0.6);
    const shots = Array.from({ length: n }, () => { const x = this.iconSprite(g, 170), k = x.scale.x; x.visible = false; return { x, k }; });
    shots.forEach(({ x, k }, i) => {
      const a = -Math.PI / 2 + (i - 2) * 0.62, at = 0.12 + i * 0.07, go = 0.85 + i * 0.13;
      tl.call(() => { const p = f.point('chest'); x.visible = true; x.position.set(p.x, p.y); s.sfx('pop', 0.35); }, undefined, at).fromTo(x.scale, { x: 0, y: 0 }, { x: k, y: k, duration: 0.3, ease: 'back.out(2.4)' }, at);
      const o = { q: 0 }; tl.to(o, { q: 1, duration: 0.4, ease: 'power2.out', onUpdate: () => { const p = f.point('chest'); x.x = p.x + Math.cos(a) * 330 * o.q; x.y = p.y - 60 + Math.sin(a) * 330 * o.q; } }, at);
      const m = { q: 0, x0: 0, y0: 0 }; tl.call(() => { m.x0 = x.x; m.y0 = x.y; s.sfx('whoosh', 0.5); }, undefined, go).to(m, { q: 1, duration: 0.24, ease: 'power2.in', onUpdate: () => { const p = r.point('chest'); x.x = m.x0 + (p.x - m.x0) * m.q; x.y = m.y0 + (p.y - m.y0) * m.q; x.rotation = m.q * 5 * f.dir; s.add.add({ shape: 'glow', x: x.x, y: x.y, life: 0.25, size: 150, end: 20, tint: c.main }); } }, go);
      tl.call(() => { x.destroy(); if (i === n - 1) { this.impact(t, this.power(g)); s.sfx('blast', 0.9); f.play('super', 0.25); } else { const p = r.point('chest'); r.flashNow(0.7); r.recoil(1.1); s.strike(t, 0.7); s.shake(5); s.sfx('hit', 0.7); s.add.burst(10, { shape: 'spark', x: p.x, y: p.y, life: 0.35, size: 100, end: 20, drag: 3, tint: c.light }, [400, 1000]); s.add.add({ shape: 'ring', x: p.x, y: p.y, life: 0.35, size: 60, end: 460, tint: c.light }); } }, undefined, go + 0.24);
    });
    tl.to({}, { duration: 0.35 }, 0.85 + n * 0.13 + 0.24);
  }

  /** Пролетает через весь экран по дуге и сбивает соперника */
  private fly(g: ScoredGift, tl: gsap.core.Timeline) {
    const { s } = this, t = g.team, f = s.fighters[t], r = s.fighters[rival(t)], d = f.dir, hold = 2.7, c = TINT[t]; this.open(g, tl, hold); this.charge(t, tl, 0.2, 1.3);
    const x = this.iconSprite(g, 470), k = Math.abs(x.scale.x), o = { q: 0 }; x.position.set(off(d, 320, s.side), 760); s.sfx(voiceOf(g));
    tl.to(o, {
      q: 1, duration: 1.95, ease: 'power1.inOut', onUpdate: () => {
        const q = o.q, p = r.point('chest'), sx = off(d, 320, s.side), lx = x.x, ly = x.y; x.x = (1 - q) ** 2 * sx + 2 * q * (1 - q) * (540 - d * 60) + q * q * p.x; x.y = (1 - q) ** 2 * 1180 + 2 * q * (1 - q) * 330 + q * q * p.y; x.rotation = Math.max(-0.5, Math.min(0.5, Math.atan2(x.y - ly, Math.abs(x.x - lx) + 1) * 0.5)) * d; x.scale.set(k * d, k * (1 + Math.sin(q * 34) * 0.07));
        for (let i = 0; i < 2; i++) s.solid.add({ shape: 'petal', x: x.x + rand(-120, 120), y: x.y + rand(-60, 120), vx: -d * rand(40, 160), vy: rand(-20, 80), g: 90, life: 1.3, size: rand(28, 52), tint: pick([0xffffff, 0xffe3ef, c.light]), spin: rand(-3, 3), sway: 90 }); s.add.add({ shape: 'star', x: x.x + rand(-200, 200), y: x.y + rand(-160, 160), life: 0.5, size: 12, end: 60, tint: 0xfff2c4 });
      },
    }, 0.1);
    tl.call(() => { x.destroy(); this.impact(t, this.power(g)); s.sfx('boom'); f.play('super', 0.3); }, undefined, 2.07).to({}, { duration: 0.6 }, 2.1);
  }

  /** Машина влетает из-за спины и таранит соперника */
  private ram(g: ScoredGift, tl: gsap.core.Timeline) {
    const { s } = this, t = g.team, f = s.fighters[t], r = s.fighters[rival(t)], d = f.dir, hold = 2.7; this.open(g, tl, hold);
    const x = this.iconSprite(g, 640); x.scale.x *= -d; /* на картинке машина смотрит влево */ x.position.set(off(d, 400, s.side), s.floor - 130); s.sfx('engine'); tl.call(() => f.play('cheer', 1.6), undefined, 0.3);
    tl.to(x, { x: d > 0 ? 200 : W - 200, duration: 0.8, ease: 'power3.out' }, 0.1).to(x, { rotation: d * -0.05, duration: 0.1, yoyo: true, repeat: 5 }, 0.8).to(x, { x: d > 0 ? 100 : W - 100, duration: 0.3, ease: 'power2.out' }, 0.95);
    for (let i = 0; i < 26; i++) tl.call(() => s.solid.add({ shape: 'smoke', x: x.x - d * 220, y: s.floor - 20, vx: -d * rand(80, 420), vy: rand(-170, -20), life: 0.9, size: 110, end: 300, tint: 0xe6ecff, alpha: 0.75 }), undefined, 0.3 + i * 0.045);
    tl.to(x, { x: () => r.point('chest').x + d * 40, duration: 0.24, ease: 'power3.in' }, 1.32).call(() => { this.impact(t, this.power(g)); s.sfx('boom'); s.shake(30); }, undefined, 1.54).to(x, { x: off(-d, 520, s.side), y: s.floor - 320, rotation: d * 0.5, duration: 0.5, ease: 'power1.in' }, 1.6).call(() => x.destroy(), undefined, 2.15).to({}, { duration: 0.5 }, 2.2);
  }

  /** Гигантский подарок встаёт за спиной команды и бьёт ударной волной */
  private giant(g: ScoredGift, tl: gsap.core.Timeline) {
    const { s } = this, t = g.team, f = s.fighters[t], d = f.dir, top = g.tier === 'legendary', hold = top ? 4.4 : 3.1, c = TINT[t]; this.open(g, tl, hold); this.charge(t, tl, 0.5, hold - 1.5);
    const glow = this.sprite(s.soft, 10, s.back, true), x = this.iconSprite(g, top ? 900 : 660, s.back), k = x.scale.x, hx = f.point('head').x, mid = 540 + d * (top ? 30 : 0), cy = s.floor - 660;
    // ближе к сопернику, а если стена сдвинула туда самого персонажа, то на свободную сторону: подарок должно быть видно
    const cx = Math.abs(hx - mid) > 230 ? mid : Math.max(300, Math.min(780, hx + (hx > 540 ? -350 : 350)));
    glow.tint = c.light; for (const q of [glow, x]) q.position.set(cx, cy); s.sfx(ACTS[g.rule?.icon ?? ''] ? voiceOf(g) : 'warp');
    tl.fromTo(x.scale, { x: 0, y: 0 }, { x: k, y: k, duration: 0.7, ease: 'elastic.out(1,.55)' }, 0).to(glow, { width: 1700, height: 1700, duration: 0.6, ease: 'power2.out' }, 0).fromTo(x, { rotation: -0.35 * d }, { rotation: 0.05 * d, duration: 0.8, ease: 'back.out(2)' }, 0).to(x, { y: cy - 34, duration: 0.55, yoyo: true, repeat: top ? 5 : 3, ease: 'sine.inOut' }, 0.7);
    const n = top ? 44 : 26; for (let i = 0; i < n; i++) tl.call(() => { const a = i * 0.7, R = rand(330, 620); s.add.add({ shape: pick<Shape>(['star', 'glow', 'star']), x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R, vx: -Math.sin(a) * 420, vy: Math.cos(a) * 420, life: 0.9, size: 30, end: 110, tint: pick([c.light, 0xfff0b8, 0xffffff]), tx: cx, ty: cy, pull: 3 }); f.light(cx, cy, 1.2, c.rgb); }, undefined, 0.3 + (i * (hold - 1.4)) / n);
    if (top) for (let i = 0; i < 3; i++) tl.call(() => { s.add.add({ shape: 'ring', x: cx, y: cy, life: 0.8, size: 200, end: 2300, tint: c.light }); s.shake(12); s.strike(t, 0.9); s.sfx('hit', 0.8); s.solid.burst(20, { shape: SIGN[t], x: cx, y: cy, life: 1.3, size: 64, end: 24, g: 420, tint: c.main, spin: 3 }, [400, 1200]); }, undefined, 1.1 + i * 0.62);
    tl.to(x.scale, { x: k * 0.82, y: k * 0.82, duration: 0.22, ease: 'power2.in' }, hold - 0.72).to(x.scale, { x: k * 1.7, y: k * 1.7, duration: 0.3, ease: 'power3.out' }, hold - 0.48).to([x, glow], { alpha: 0, duration: 0.28 }, hold - 0.46).call(() => { x.destroy(); glow.destroy(); }, undefined, hold - 0.1);
    this.beam(g, tl, hold - 0.5, 0.5); tl.call(() => { s.sfx('boom'); s.add.add({ shape: 'ring', x: cx, y: cy, life: 0.7, size: 200, end: 2600, tint: 0xffffff }); this.confetti(t, top ? 90 : 40); }, undefined, hold - 0.48).to({}, { duration: 0.55 }, hold);
  }

  /** Пушка обстреливает соперника купюрами */
  private cannon(g: ScoredGift, tl: gsap.core.Timeline) {
    const { s } = this, t = g.team, f = s.fighters[t], r = s.fighters[rival(t)], d = f.dir, hold = 3.0; this.open(g, tl, hold);
    const x = this.iconSprite(g, 460), k = Math.abs(x.scale.x), low = d * (f.point('head').x - W / 2) < -330, y = s.floor - (low ? 215 : 670), home = d > 0 ? 190 : W - 190; x.scale.x = k * d; // у самого края пушка бьёт от пояса, чтобы не закрыть лицо
    x.position.set(off(d, 320, s.side), y); s.sfx('whoosh'); tl.to(x, { x: home, duration: 0.45, ease: 'back.out(1.6)' }, 0).call(() => f.play('cheer', 2), undefined, 0.4).to(x, { rotation: d * 0.28, duration: 0.25 }, 0.4);
    for (let i = 0; i < 22; i++) tl.call(() => { const p = r.point('chest'), mx = x.x + d * 190, my = x.y + 50, a = Math.atan2(p.y - my, p.x - mx) + rand(-0.22, 0.22), v = rand(1050, 1500); x.x = home - d * 22; for (let q = 0; q < 3; q++) s.solid.add({ shape: Math.random() < 0.75 ? 'bill' : 'coin', x: mx, y: my, vx: Math.cos(a) * v, vy: Math.sin(a) * v + rand(-120, 120), g: 640, drag: 0.7, life: rand(0.9, 1.6), size: rand(66, 100), spin: rand(-7, 7), sway: 60, rot: rand(0, 6) }); s.add.add({ shape: 'glow', x: mx, y: my, life: 0.1, size: 260, end: 120, tint: 0xfff0b0 }); r.recoil(0.42); r.flashNow(0.28); s.strike(t, 0.22); s.shake(3.4); if (i % 3 === 0) s.sfx('cash', 0.6); }, undefined, 0.68 + i * 0.066).to(x, { x: home, duration: 0.05 }, 0.7 + i * 0.066);
    tl.call(() => { this.impact(t, this.power(g)); s.sfx('blast'); }, undefined, 2.2).to(x, { x: off(d, 400, s.side), duration: 0.35, ease: 'back.in(1.4)' }, 2.35).call(() => x.destroy(), undefined, 2.72).to({}, { duration: 0.3 }, 2.72);
  }

  confetti(t: Team | 'draw', n: number) {
    const set = t === 'girls' ? [0xff5fa8, 0xffc4e0, 0xffffff, 0xffd76a] : t === 'boys' ? [0x3fa4ff, 0xbfe4ff, 0xffffff, 0xffd76a] : [0xff5fa8, 0x3fa4ff, 0xffffff, 0xffd76a];
    for (const side of [1, -1]) for (let i = 0; i < n / 2; i++) { const a = -Math.PI / 2 + side * rand(0.12, 0.62), v = rand(1100, 2300); this.s.solid.add({ shape: Math.random() < 0.84 || t === 'draw' ? 'confetti' : SIGN[t], x: off(side, 20, this.s.side), y: this.s.floor + rand(0, 160), vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 900, drag: 0.85, life: rand(2.2, 3.8), size: rand(26, 52), tint: pick(set), rot: rand(0, 6), spin: rand(-6, 6), sway: 130 }); }
  }
}
