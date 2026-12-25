import { Container, Sprite, type Texture } from 'pixi.js';
import { clamp, damp, lerp, rand, smooth } from '../core/math';
import type { Team } from '../core/types';
import { Puppet, type PuppetArt } from './puppet';
import { W } from './size';

export type PoseName = 'push' | 'cheer' | 'super' | 'hit' | 'win';
export type PoseSet = Record<PoseName, PuppetArt>;

interface Foot { x: number; t: number; from: number; to: number; lift: number }
/** losing — команда сейчас проигрывает: лицо злое */
export interface World { losing: boolean; front: number; clash: number; floor: number; energy: number; pressure: number; dt: number; time: number; side: number }

/** Высота персонажа на сцене в пикселях кадра 1080 × 1920 */
const HEIGHT = 705;
/** Рост победителя вместе с поднятой рукой: помещается между надписью и счётом */
/** Насколько ладонь сплющивается о стену, когда персонажа прижало к краю */
const PALM = 0.25;
const WINNER = { girls: 965, boys: 925 };
const COLORS = { girls: { back: [1.0, 0.62, 0.85], front: [0.55, 0.82, 1.0], glow: [1.0, 0.45, 0.75] }, boys: { back: [0.55, 0.85, 1.0], front: [1.0, 0.62, 0.85], glow: [0.35, 0.75, 1.0] } } as const;

/**
 * Боец: переключает позы и двигает скелет. В основной позе ладони упираются в линию фронта,
 * стопы стоят на полу и переступают, когда линия сдвигается, а тело пружинит между ними.
 */
export class Fighter {
  readonly view = new Container();
  readonly mirror = new Container();
  readonly shadow = new Container();
  /** +1 — толкает вправо, −1 — влево */
  readonly dir: 1 | -1;
  pose: PoseName = 'push';
  private puppets = {} as Record<PoseName, Puppet>;
  private scale = 1;
  private old: { p: Puppet; t: number } | null = null;
  private t = 0;
  private life = 0;
  private next: PoseName = 'push';
  private x = 0; private vx = 0; private lastX = 0; private speed = 0;
  private pop = 0; private popV = 0;
  private feet: Record<'F' | 'B', Foot> = { F: { x: 0, t: 1, from: 0, to: 0, lift: 0 }, B: { x: 0, t: 1, from: 0, to: 0, lift: 0 } };
  private ready = false;
  private blink = 0; private blinkIn = 2;
  private mad = 0; private losing = 0;
  /** Насколько персонажа прижало стеной к краю экрана, 0…1 */
  private squeeze = 0;
  /** Предел сжатия: запястье не должно зайти за плечо, иначе рука вывернется */
  private readonly fold: number;
  private flash = 0; private glow = 0; private nod = 0; private nodV = 0;
  private phase = Math.random() * 6;
  private hold = false;
  /** Победный режим: персонаж выходит в центр и вырастает */
  spot = 0; private spotGoal = 0;
  private gone = 0; private goneGoal = 0;
  burst = { x: 0, y: 0, power: 0, color: [1, 1, 1] as [number, number, number] };
  private shadows: Sprite[] = [];

  constructor(readonly team: Team, poses: PoseSet, soft: Texture) {
    this.dir = team === 'girls' ? 1 : -1;
    const push = poses.push.data, top = Math.min(...Object.values(push.joints).map((p) => p[1])), foot = this.floorOf(poses.push);
    this.scale = HEIGHT / (foot - top + 30);
    const j = push.joints, palm = Math.abs(j.tipF[0] - j.wrF[0]) * (1 - PALM), near = Math.abs(j.shF[0] + this.dir * (105 + palm) - j.hip[0]); this.fold = clamp(1 - near / Math.abs(j.tipF[0] - j.hip[0]), 0, 0.66);
    for (const name of Object.keys(poses) as PoseName[]) {
      const p = (this.puppets[name] = new Puppet(poses[name])), hip = poses[name].data.joints.hip;
      p.pivot.set(hip[0], this.floorOf(poses[name])); p.scale.set(this.sizeOf(p)); p.visible = name === 'push';
      for (const j of ['hair', 'hairB', 'sash']) p.sk.makeSoft(j, 190, 9);
      for (const j of ['hemL', 'hemC', 'hemR']) p.sk.makeSoft(j, 230, 13);
      const c = COLORS[team];
      for (const [u, k] of [[p.u, 1], [p.mirrorU, 0.6]] as const) { u.uRimA.set([...c.back, 0.55 * k]); u.uRimB.set([...c.front, this.dir]); u.uGlowColor.set(c.glow); }
      this.view.addChild(p);
      const m = new Container(); m.addChild(p.reflection); this.mirror.addChild(m); m.label = name;
    }
    for (let i = 0; i < 3; i++) { const s = new Sprite(soft); s.anchor.set(0.5); s.tint = team === 'girls' ? 0x7a1246 : 0x0d2f78; this.shadows.push(s); this.shadow.addChild(s); }
  }
  private floorOf(a: PuppetArt) { const j = a.data.joints; return a.data.h - 12 > Math.max(j.toF?.[1] ?? 0, j.toB?.[1] ?? 0) ? Math.max(j.toF?.[1] ?? 0, j.toB?.[1] ?? 0) + 14 : a.data.h - 12; }
  private sizeOf(p: Puppet) { return this.scale * (p.art.data.fit ?? 1); }
  get puppet() { return this.puppets[this.pose]; }
  get busy() { return this.pose !== 'push' || this.life > 0; }

  /** Точка на сцене: грудь или голова, куда летят подарки и откуда бьёт свет */
  point(name: 'chest' | 'head' | 'hands' | 'hip'): { x: number; y: number } {
    const p = this.puppet, j = p.sk.j(name === 'hands' ? (p.sk.has('wrF') ? 'wrF' : 'chest') : p.sk.has(name) ? name : 'hip');
    return { x: this.view.x + p.x + (j.x - p.pivot.x) * p.scale.x, y: this.view.y + p.y + (j.y - p.pivot.y) * p.scale.y };
  }

  /** Сменить позу на время. hold — остаться в ней до отдельной команды */
  play(pose: PoseName, seconds = 1, hold = false) {
    if (pose !== this.pose) {
      const prev = this.puppet; if (this.old) this.old.p.visible = false; this.old = { p: prev, t: 0 };
      this.pose = pose; this.puppet.visible = true; this.puppet.sk.settle(); this.popV = 5.2; this.pop = -0.12; this.flash = Math.max(this.flash, 0.5); this.t = 0;
      if (pose === 'push') this.ready = false;
    }
    this.life = seconds; this.hold = hold; this.next = 'push';
  }
  /** Толчок вперёд от подарка */
  shove(power: number) { this.vx += this.dir * power * 520; this.nodV += power * 3.4; this.popV += power * 1.1; this.glow = Math.min(1, this.glow + 0.35 + power * 0.3); }
  /** Соперник толкнул */
  recoil(power: number) { this.vx -= this.dir * power * 420; this.nodV -= power * 5; }
  light(x: number, y: number, power: number, color: [number, number, number]) { const b = this.burst; b.x = x; b.y = y; b.power = Math.max(b.power, power); b.color = color; }
  flashNow(v: number) { this.flash = Math.max(this.flash, v); }
  setSpot(on: boolean) { this.spotGoal = on ? 1 : 0; }
  setGone(on: boolean) { this.goneGoal = on ? 1 : 0; }
  show(on: boolean) { this.view.visible = this.shadow.visible = on; for (const m of this.mirror.children) m.renderable = on; }
  home() { this.show(true); this.spotGoal = 0; this.goneGoal = 0; this.hold = false; this.play('push', 0); }

  update(w: World) {
    const { dt } = w; this.t += dt; this.phase += dt * (2.1 + w.energy * 3.6);
    if (!this.hold && this.life > 0 && (this.life -= dt) <= 0 && this.pose !== 'push') this.play(this.next, 0);
    this.spot = damp(this.spot, this.spotGoal, this.spotGoal ? 4.2 : 9, dt); this.gone = this.goneGoal ? Math.min(1, this.gone + dt * 1.15) : damp(this.gone, 0, 10, dt);

    // общая пружина корпуса между линией фронта и опорой
    const push = this.puppets.push, pj = push.art.data.joints, reach = Math.abs(pj.tipF[0] - pj.hip[0]) * this.scale;
    const line = w.front + w.clash * 0.85, room = (this.dir > 0 ? line : W - line) + w.side; this.squeeze = damp(this.squeeze, clamp((470 - room) / 320), 18, dt);
    // у края руки сгибаются, и персонаж остаётся в кадре, прижатый к стене
    const goal = line - this.dir * (reach * (1 - this.squeeze * this.fold) - 8 + (1 - w.pressure) * 16 * (1 - this.squeeze));
    if (this.x === 0) this.x = this.lastX = goal;
    const n = Math.min(4, Math.ceil(dt / 0.009)), h = dt / Math.max(1, n);
    for (let i = 0; i < n; i++) { this.vx += ((goal - this.x) * 120 - this.vx * 13) * h; this.x += this.vx * h; this.nodV += (-this.nod * 160 - this.nodV * 14) * h; this.nod += this.nodV * h; this.popV += (-this.pop * 260 - this.popV * 17) * h; this.pop += this.popV * h; }
    this.speed = damp(this.speed, dt > 0 ? (this.x - this.lastX) / dt : 0, 12, dt); this.lastX = this.x;
    this.flash = damp(this.flash, 0, 12, dt); this.glow = damp(this.glow, 0, 3.2, dt); this.burst.power = damp(this.burst.power, 0, 5, dt);

    // лицо меняется не от каждого очка: команда должна отставать хотя бы треть секунды
    this.losing = clamp(this.losing + (w.losing ? dt : -dt) / 0.35, 0, 1); this.mad = damp(this.mad, this.losing > (this.mad > 0.5 ? 0.01 : 0.99) ? 1 : 0, 14, dt);
    this.stepBlink(dt);
    this.pose === 'push' ? this.animPush(w) : this.animShow(w);
    if (this.old) { this.old.t += dt; const k = 1 - this.old.t / 0.09; if (k <= 0) { this.old.p.visible = false; this.old = null; } else { this.old.p.u.uFade = k; this.old.p.u.uFlash[3] = 0.75; } }
    this.finish(w);
  }

  private stepBlink(dt: number) { this.blinkIn -= dt; if (this.blinkIn < 0) { this.blink = 1; this.blinkIn = rand(1.8, 4.6); } this.blink = Math.max(0, this.blink - dt * 7.5); }

  // ——— толкает линию фронта ———
  private animPush(w: World) {
    const p = this.puppets.push, sk = p.sk, k = this.scale, d = this.dir, e = w.energy, s = Math.sin(this.phase), s2 = Math.sin(this.phase * 2 + 0.6);
    const toImg = (x: number) => (x - this.x) / (k * (1 - this.squeeze * 0.14)) + p.pivot.x;
    // усилие: корпус подаётся вперёд рывками, отстающая команда проседает и отклоняется назад
    // surge — толчок прямо сейчас: свой бросает вперёд, чужой отбрасывает назад
    const q = this.squeeze, surge = clamp((d * w.clash) / 150, -1, 1) * (1 - q * 0.7), strain = (0.45 + 0.55 * Math.max(0, s)) * (0.5 + e * 0.8), back = ((0.5 - w.pressure) * 2 - surge * 0.9) * (1 - q);
    sk.reset();
    sk.move('hip', d * (s * (7 + e * 13) - back * 22), (6 + e * 9) * strain + Math.abs(back) * 10 + s2 * 2);
    sk.rot('waist', d * (0.018 * s + 0.03 * strain - back * 0.085)); sk.rot('chest', d * (0.02 * s2 + this.nod * 0.05 - back * 0.055));
    sk.rot('neck', d * (-0.03 * s + this.nod * 0.10 + back * 0.08)); sk.rot('head', d * (0.02 * s2 + this.nod * 0.08));
    sk.fat.set('chest', 0.012 + 0.014 * Math.sin(this.phase * 0.9)); sk.solve();

    // ладони упёрты в линию фронта
    const contact = toImg(w.front + w.clash) - d * 10, tremble = (Math.sin(this.phase * 9.1) * 1.6 + Math.sin(this.phase * 13.7)) * e;
    for (const c of ['F', 'B'] as const) {
      if (!sk.has(`wr${c}`)) continue;
      const wr = sk.j(`wr${c}`), tip = sk.j(`tip${c}`), flat = 1 - PALM * q, palm = Math.abs(tip.rx - wr.rx) * flat;
      sk.reach(`sh${c}`, `el${c}`, `wr${c}`, contact - d * palm * (c === 'F' ? 1 : 1.04), wr.ry + s2 * 3 + tremble + (c === 'F' ? 0 : -tremble), 1.12); sk.tip(`wr${c}`, `tip${c}`, d * 0.02 * s, flat);
    }

    // стопы стоят на полу и переступают вслед за линией
    for (const c of ['F', 'B'] as const) {
      const f = this.feet[c], an = sk.j(`an${c}`), home = this.x + (an.rx - p.pivot.x) * k;
      if (!this.ready) { f.x = home; f.t = 1; }
      const other = this.feet[c === 'F' ? 'B' : 'F'];
      if (f.t >= 1 && other.t >= 0.75 && Math.abs(home - f.x) > 30) { f.t = 0; f.from = f.x; f.to = home + clamp(this.speed * 0.12, -46, 46); f.lift = clamp(Math.abs(f.to - f.x) * 0.42, 14, 40); }
      let up = 0;
      if (f.t < 1) { f.t = Math.min(1, f.t + w.dt * (5.2 + Math.abs(this.speed) * 0.012)); f.x = lerp(f.from, f.to, smooth(f.t)); up = Math.sin(f.t * Math.PI) * f.lift; }
      const far = clamp(home - f.x, -90, 90); if (Math.abs(home - f.x) > 90) f.x = home - far;
      sk.reach(`hp${c}`, `kn${c}`, `an${c}`, toImg(f.x), an.ry - up / k, 1.05); sk.tip(`an${c}`, `to${c}`, d * (up / 40) * 0.35);
    }
    this.ready = true;
    sk.springs(w.dt, this.x / k, 0);
    p.x = this.x; p.y = 0; p.rotation = 0; p.scale.set(k * (1 - this.pop * 0.35) * (1 - q * 0.14), k * (1 + this.pop) * (1 + q * 0.025));
    p.upload(); this.placeShadows(p, 1);
  }

  // ——— радость, суперудар, отлёт, победа ———
  private animShow(w: World) {
    const p = this.puppet, sk = p.sk, t = this.t, d = this.dir; let y = 0, x = this.x - d * 30, r = 0, sx = 1, sy = 1; sk.reset();
    const hop = (rate: number, height: number) => { const q = (t * rate) % 1, up = Math.sin(q * Math.PI); y -= up * height; const land = Math.max(0, 1 - Math.min(q, 1 - q) * 7); sy *= 1 - land * 0.075; sx *= 1 + land * 0.05; return { up, side: Math.floor(t * rate) % 2 ? 1 : -1 }; };
    if (this.pose === 'cheer') {
      x = this.x + d * 34; const j = hop(2.05, 52); r = j.side * 0.05 * j.up;
      sk.rot('chest', 0.05 * j.side * j.up); sk.rot('neck', -0.09 * j.side * j.up); sk.rot('shF', 0.17 * Math.sin(t * 16)); sk.rot('shB', -0.17 * Math.sin(t * 16 + 0.6)); sk.rot('elF', 0.12 * Math.sin(t * 16 + 1)); sk.rot('elB', -0.12 * Math.sin(t * 16 + 1.5));
      sk.rot('hpF', 0.10 * j.up); sk.rot('hpB', -0.10 * j.up); sk.rot('knF', 0.18 * j.up * j.side); sk.rot('knB', 0.16 * j.up * j.side);
    } else if (this.pose === 'super') {
      const g = smooth(t / 0.45), shake = Math.sin(t * 61) * 2.4 * g; x += shake; y -= 46 * g + Math.sin(t * 5) * 9; x += d * 52;
      sk.rot('waist', -d * 0.05 * g + 0.012 * Math.sin(t * 7)); sk.rot('chest', 0.02 * Math.sin(t * 6)); sk.rot('neck', 0.03 * Math.sin(t * 5 + 1)); sk.rot('shF', 0.05 * Math.sin(t * 9)); sk.rot('shB', -0.05 * Math.sin(t * 9 + 1)); sk.rot('elF', 0.04 * Math.sin(t * 23)); sk.rot('elB', 0.04 * Math.sin(t * 21));
      sk.rot('hpF', 0.05 * Math.sin(t * 4)); sk.rot('hpB', -0.05 * Math.sin(t * 4 + 0.7)); sk.rot('knF', 0.08 * Math.sin(t * 4)); this.glow = Math.max(this.glow, 0.75 * g);
    } else if (this.pose === 'hit') {
      const q = clamp(t / 0.95), arc = Math.sin(Math.min(1, q * 1.25) * Math.PI); x = this.x + d * (105 - 85 * (1 - (1 - q) ** 3) * (1 - smooth((q - 0.72) / 0.28) * 0.65)); y -= 120 * arc; r = -d * (0.07 * arc);
      const f = Math.sin(t * 19) * (1 - q); sk.rot('neck', -d * 0.16 * arc); sk.rot('shF', 0.45 * f); sk.rot('shB', -0.45 * f); sk.rot('elF', 0.3 * f); sk.rot('hpF', 0.25 * f); sk.rot('hpB', -0.25 * f); sk.rot('knF', 0.3 * f); sk.rot('knB', -0.3 * f);
    } else {
      const j = hop(1.7, 46), b = Math.sin(t * 1.7 * Math.PI); r = 0.035 * b;
      sk.rot('waist', 0.05 * b); sk.rot('chest', -0.05 * b); sk.rot('neck', 0.07 * b); sk.rot('shF', 0.12 * Math.sin(t * 10.7)); sk.rot('elF', 0.14 * Math.sin(t * 10.7 + 0.8)); sk.rot('shB', -0.025 * Math.sin(t * 5.3 + 0.4)); sk.rot('hpF', 0.05 * j.up); sk.rot('hpB', -0.05 * j.up); sk.rot('knF', 0.1 * j.up);
    }
    x = clamp(x, 150, W - 150); // прыжок и удар видны целиком, даже когда стена у самого края
    // победитель выходит в центр, проигравший улетает за край
    const tall = WINNER[this.team] / (p.pivot.y * this.sizeOf(p)), big = lerp(1, tall, this.spot); x = lerp(x, 540, this.spot); y += this.spot * 14;
    if (this.gone > 0) { const g = this.gone; x = lerp(this.x, 540 - d * (1500 + w.side), g * g * 0.6 + g * 0.4); y -= Math.sin(Math.min(1, g * 1.1) * Math.PI) * 420; r = -d * g * 5.5; }
    sk.solve(); const size = this.sizeOf(p); sk.springs(w.dt, x / size, y / size);
    p.x = x; p.y = y; p.rotation = r; const k = size * big; p.scale.set(k * sx * (1 - this.pop * 0.35), k * sy * (1 + this.pop));
    p.upload(); this.placeShadows(p, clamp(1 + y / 420, 0.25, 1) * (1 - this.gone));
  }

  private placeShadows(p: Puppet, a: number) {
    const sk = p.sk, put = (s: Sprite, x: number, wd: number, hg: number, al: number) => { s.position.set(p.x + (x - p.pivot.x) * p.scale.x, 0); s.width = wd * (p.scale.x / this.sizeOf(p)); s.height = hg; s.alpha = al * a; };
    const f = sk.j('toF'), fa = sk.j('anF'), b = sk.j('toB'), ba = sk.j('anB');
    put(this.shadows[0], (f.x + fa.x) / 2, 210, 46, 0.62); put(this.shadows[1], (b.x + ba.x) / 2, 200, 44, 0.55); put(this.shadows[2], sk.j('hip').x, 620, 92, 0.38);
  }

  private finish(w: World) {
    this.view.y = this.shadow.y = w.floor;
    const p = this.puppet, b = this.burst;
    for (const u of [p.u, p.mirrorU]) {
      u.uFade = 1; u.uMad = p.canMad ? this.mad : 0; u.uBlink = p.canBlink ? smooth(Math.min(1, this.blink * 1.6)) * (1 - u.uMad) : 0; u.uFlash[3] = this.flash; u.uGlow = this.glow * 0.8;
      u.uBurst.set([b.color[0], b.color[1], b.color[2], b.power]); u.uBurstPos.set([b.x, b.y]);
    }
    p.mirrorU.uFloor = w.floor;
    for (const m of this.mirror.children) m.visible = m.label === this.pose && this.gone === 0;
    const m = this.mirror.children.find((c) => c.label === this.pose)!;
    m.pivot.copyFrom(p.pivot); m.position.set(p.x, w.floor - p.y); m.rotation = -p.rotation; m.scale.set(p.scale.x, -p.scale.y);
  }
}
