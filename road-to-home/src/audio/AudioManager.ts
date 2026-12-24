import type { BiomeId, Settings, VehicleId, WeatherId } from '../core/types';
import { VEHICLES } from '../config/vehicles';
import { clamp, rng } from '../core/math';
import { Music } from './Music';

export type Sfx =
  | 'launch' | 'boom' | 'alarm' | 'rare' | 'event' | 'pop' | 'horn' | 'moo' | 'quack' | 'win' | 'fail' | 'rocks' | 'ufo' | 'teleport' | 'thunder'
  | 'coin' | 'gift' | 'giftBig' | 'warp' | 'warpOut' | 'rewind' | 'morph' | 'achievement' | 'unlock' | 'home'
  | 'punch' | 'whoosh' | 'boing' | 'squeak' | 'thud' | 'note' | 'roar' | 'spray' | 'splat' | 'cash' | 'magic' | 'swirl';

/** Из чего складывается фон локации: громкость каждого слоя 0..1 */
interface Bed { wind: number; birds?: number; crickets?: number; sea?: number; city?: number; machines?: number; jungle?: number; drone?: number; gulls?: number; bells?: number; bubbles?: number }
const BEDS: Record<BiomeId, Bed> = {
  countryside: { wind: 0.25, birds: 0.8, crickets: 0.8 }, mountains: { wind: 0.6, birds: 0.3, bells: 0.5, crickets: 0.3 }, desert: { wind: 0.75, crickets: 0.4 }, jungle: { wind: 0.15, birds: 1, jungle: 0.8, crickets: 1 },
  snow: { wind: 0.9 }, megacity: { wind: 0.1, city: 1 }, coast: { wind: 0.3, sea: 1, gulls: 0.8 }, autumn: { wind: 0.5, birds: 0.35, crickets: 0.4 }, industrial: { wind: 0.25, city: 0.4, machines: 1 },
  future: { wind: 0.1, city: 0.35, drone: 0.5 }, canyon: { wind: 0.8, birds: 0.1 }, village: { wind: 0.2, birds: 0.7, bells: 0.35, crickets: 0.7 }, home: { wind: 0.2, birds: 0.8, crickets: 0.9 }, moon: { wind: 0, drone: 1 }, candy: { wind: 0.15, bells: 0.9 }, underwater: { wind: 0, bubbles: 1, drone: 0.6 },
};
type Layer = { gain: GainNode; level: number };

/** Весь звук синтезируется на лету: ни одного файла, никаких лицензий и загрузок */
export class AudioManager {
  ctx: BaseAudioContext | null = null; private out!: GainNode; private bus!: Record<'music' | 'engine' | 'ambience' | 'sfx', GainNode>; private verb!: ConvolverNode; private white!: AudioBuffer; private brown!: AudioBuffer;
  private o1!: OscillatorNode; private o2!: OscillatorNode; private o3!: OscillatorNode; private eg!: GainNode; private ef!: BiquadFilterNode; private tyre!: GainNode; private tyreF!: BiquadFilterNode; private whine!: GainNode; private rumbleG!: GainNode;
  private layers = {} as Record<'wind' | 'rain' | 'sea' | 'city' | 'machines' | 'jungle' | 'drone', Layer>; private birdT = 1; private cricketT = 0; private gullT = 4; private bellT = 3; private rpm = 0.3; private gear = 0; private rnd = rng(77); private last: Partial<Record<Sfx, number>> = {}; music: Music | null = null; private muffle!: BiquadFilterNode;
  constructor(private st: Settings['audio']) {}

  /** Браузер разрешает звук только после действия человека. В OBS разрешение есть сразу */
  async unlock() { if (!this.ctx) { const C = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!C) return false; this.build(new C({ latencyHint: 'playback' })); } const c = this.ctx as AudioContext; if (c.state !== 'running') await Promise.race([c.resume().catch(() => undefined), new Promise((r) => setTimeout(r, 400))]); return c.state === 'running'; }
  get running() { return this.ctx instanceof AudioContext && this.ctx.state === 'running'; }

  build(ctx: BaseAudioContext) {
    this.ctx = ctx; const g = (v: number, to: AudioNode | AudioParam) => { const n = ctx.createGain(); n.gain.value = v; n.connect(to as AudioNode); return n; };
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.22; const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -3; lim.ratio.value = 20; lim.knee.value = 0; lim.attack.value = 0.001; lim.release.value = 0.08; comp.connect(lim); lim.connect(ctx.destination); this.out = g(0, comp);
    this.muffle = ctx.createBiquadFilter(); this.muffle.type = 'lowpass'; this.muffle.frequency.value = 18000; this.muffle.connect(this.out);
    this.bus = { music: g(0, this.out), engine: g(0, this.muffle), ambience: g(0, this.muffle), sfx: g(0, this.out) };
    const len = ctx.sampleRate * 3, mk = () => ctx.createBuffer(1, len, ctx.sampleRate); this.white = mk(); this.brown = mk(); const w = this.white.getChannelData(0), b = this.brown.getChannelData(0); let l = 0; for (let i = 0; i < len; i++) { w[i] = this.rnd() * 2 - 1; l = (l + 0.02 * w[i]) / 1.02; b[i] = l * 3.5; } for (let i = 0; i < 4000; i++) { const k = i / 4000; b[i] = b[i] * k + b[len - 4000 + i] * (1 - k); }
    const ir = ctx.createBuffer(2, ctx.sampleRate * 2.4, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (this.rnd() * 2 - 1) * Math.pow(1 - i / d.length, 2.8); } this.verb = ctx.createConvolver(); this.verb.buffer = ir; const vg = g(0.5, this.out); this.verb.connect(vg);
    const loop = (buf: AudioBuffer, type: BiquadFilterType, f: number, q: number, to: AudioNode, rate = 1) => { const s = ctx.createBufferSource(), flt = ctx.createBiquadFilter(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; flt.type = type; flt.frequency.value = f; flt.Q.value = q; s.connect(flt); flt.connect(to); s.start(0, this.rnd() * 2); return flt; };
    const osc = (type: OscillatorType, f: number, to: AudioNode) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o; };
    // мотор
    this.ef = ctx.createBiquadFilter(); this.ef.type = 'lowpass'; this.ef.frequency.value = 400; this.ef.Q.value = 1.1; this.eg = g(0, this.bus.engine); this.ef.connect(this.eg); this.o1 = osc('sawtooth', 60, g(0.5, this.ef)); this.o2 = osc('square', 30, g(0.28, this.ef)); this.whine = g(0, this.bus.engine); this.o3 = osc('sine', 400, this.whine); this.rumbleG = g(0.3, this.ef); loop(this.brown, 'bandpass', 90, 0.8, this.rumbleG); this.tyre = g(0, this.bus.engine); this.tyreF = loop(this.white, 'bandpass', 700, 0.45, this.tyre);
    // фон
    const layer = (v = 0): Layer => ({ gain: g(v, this.bus.ambience), level: 0 }); for (const k of ['wind', 'rain', 'sea', 'city', 'machines', 'jungle', 'drone'] as const) this.layers[k] = layer();
    const wf = loop(this.brown, 'bandpass', 420, 0.6, this.layers.wind.gain); const lfo = osc('sine', 0.13, g(180, wf.frequency)); void lfo; loop(this.white, 'highpass', 1400, 0.3, this.layers.rain.gain); loop(this.brown, 'lowpass', 500, 0.4, this.layers.rain.gain);
    const sg = g(0.6, this.layers.sea.gain); loop(this.white, 'lowpass', 900, 0.3, sg); osc('sine', 0.11, g(0.42, sg.gain)); loop(this.brown, 'lowpass', 240, 0.5, this.layers.city.gain); loop(this.white, 'bandpass', 1100, 1.5, g(0.05, this.layers.city.gain)); const mg = g(0.5, this.layers.machines.gain); osc('triangle', 55, g(0.35, mg)); osc('sawtooth', 110.6, g(0.05, mg)); loop(this.brown, 'bandpass', 160, 1, mg); osc('sine', 1.7, g(0.22, mg.gain));
    const jg = g(0.05, this.layers.jungle.gain); osc('sine', 4100, jg); osc('square', 17, g(0.05, jg.gain)); osc('sine', 55, g(0.4, this.layers.drone.gain)); osc('sine', 82.6, g(0.22, this.layers.drone.gain)); osc('triangle', 110.4, g(0.08, this.layers.drone.gain));
    this.music = new Music(ctx, this.bus.music, this.verb, this.white); this.apply(this.st);
  }
  apply(st: Settings['audio']) { this.st = st; if (!this.ctx) return; const t = this.ctx.currentTime, set = (n: GainNode, v: number) => n.gain.setTargetAtTime(v, t, 0.12); set(this.out, st.enabled ? st.master * 0.9 : 0); set(this.bus.music, st.music * 1.05); set(this.bus.engine, st.engine * 0.65); set(this.bus.ambience, st.ambience); set(this.bus.sfx, st.sfx * 0.85); }

  /** Вызывается каждый кадр */
  update(dt: number, o: { v: number; load: number; vehicle: VehicleId; biome: BiomeId; weather: WeatherId; rain: number; wind: number; night: number; tunnel: boolean; warp: number; running: boolean; finished: boolean }) {
    const c = this.ctx; if (!c || !this.st.enabled) return; const t = c.currentTime, e = VEHICLES[o.vehicle].engine, sp = Math.abs(o.v), k = 0.07;
    const gears = [0, 9, 17, 26, 38, 60]; let gi = 0; while (gi < gears.length - 1 && sp > gears[gi + 1]) gi++; const lo = gears[gi], hi = gears[gi + 1] ?? 110, want = 0.32 + 0.62 * clamp((sp - lo) / (hi - lo), 0, 1) * (gi ? 0.75 : 1) + (gi ? 0.1 : 0) + o.load * 0.25; if (gi !== this.gear) this.gear = gi; this.rpm += (want - this.rpm) * Math.min(1, dt * 5);
    const f = e.base * (0.7 + this.rpm * 2.1), on = o.running ? 1 : 0.45, hush = 1 - o.warp * 0.85; this.o1.frequency.setTargetAtTime(f, t, k); this.o2.frequency.setTargetAtTime(f / 2 + 0.7, t, k); this.ef.frequency.setTargetAtTime(170 + this.rpm * 620 * (0.5 + e.growl) + o.load * 700, t, k); this.eg.gain.setTargetAtTime((0.13 + 0.2 * e.growl + o.load * 0.12) * on * hush, t, k); this.whine.gain.setTargetAtTime(e.whine * (0.03 + sp * 0.0012) * hush, t, k); this.o3.frequency.setTargetAtTime(220 + sp * 17, t, k); this.tyre.gain.setTargetAtTime(clamp(sp / 45, 0, 1.4) * (0.07 + o.rain * 0.1) * hush, t, k); this.tyreF.frequency.setTargetAtTime(420 + sp * 14, t, k);
    const b = BEDS[o.biome], quiet = 1 - o.warp, day = 1 - o.night, L = this.layers, lv = (x: Layer, v: number) => { if (Math.abs(x.level - v) > 0.004) { x.level = v; x.gain.gain.setTargetAtTime(v, t, 0.9); } };
    lv(L.wind, (b.wind * 0.55 + o.wind * 0.25) * quiet); lv(L.rain, o.rain * 0.2 * quiet); lv(L.sea, (b.sea ?? 0) * 0.3 * quiet); lv(L.city, (b.city ?? 0) * 0.55 * quiet); lv(L.machines, (b.machines ?? 0) * 0.3 * quiet); lv(L.jungle, (b.jungle ?? 0) * 0.35 * quiet); lv(L.drone, (b.drone ?? 0) * 0.35 * quiet); this.muffle.frequency.setTargetAtTime(o.biome === 'underwater' ? 700 : o.tunnel ? 5200 : 18000, t, 0.4);
    // живые голоса локации
    const calm = o.rain > 0.4 || o.warp > 0.3 ? 0 : 1; this.birdT -= dt; if (this.birdT <= 0) { this.birdT = 0.7 + this.rnd() * 4; const p = (b.birds ?? 0) * day * calm; if (this.rnd() < p) this.bird(o.biome === 'jungle'); }
    this.cricketT -= dt; if (this.cricketT <= 0) { this.cricketT = 0.55 + this.rnd() * 0.5; const p = (b.crickets ?? 0) * o.night * calm; if (this.rnd() < p) this.cricket(p); }
    this.gullT -= dt; if (this.gullT <= 0) { this.gullT = 5 + this.rnd() * 9; if (b.gulls && day > 0.4 && calm) this.gull(); } this.bellT -= dt; if (this.bellT <= 0) { this.bellT = 2.5 + this.rnd() * 7; if (b.bells && calm) this.ping(700 + this.rnd() * 900, 0.022 * b.bells, 0.9, 0.7 + this.rnd()); if (b.bubbles) for (let i = 0; i < 5; i++) this.blip(300 + this.rnd() * 500, 900 + this.rnd() * 900, 0.07, 0.03, i * 0.09, 'sine', this.bus.ambience); }
    if (o.running || o.finished) this.music?.tick(o.finished ? 'home' : o.biome, o.night, o.warp, this.st.music > 0.01);
  }

  // ————— кирпичики —————
  private env(v: number, a: number, d: number, at: number, to: AudioNode) { const g = this.ctx!.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(v, at + a); g.gain.exponentialRampToValueAtTime(0.0001, at + a + d); g.connect(to); return g; }
  private blip(f0: number, f1: number, dur: number, v: number, delay = 0, type: OscillatorType = 'sine', to: AudioNode = this.bus.sfx, verb = 0) { const c = this.ctx!, t = c.currentTime + delay, o = c.createOscillator(), g = this.env(v, 0.005, dur, t, to); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); o.connect(g); if (verb) { const s = c.createGain(); s.gain.value = verb; g.connect(s); s.connect(this.verb); } o.start(t); o.stop(t + dur + 0.05); }
  private ping(f: number, v: number, dur: number, delay = 0, to: AudioNode = this.bus.sfx) { for (const [m, k] of [[1, 1], [2.01, 0.42], [3.9, 0.16]]) this.blip(f * m, f * m * 0.998, dur / (0.7 + m * 0.3), v * k, delay, 'sine', to, 0.5); }
  private hiss(type: BiquadFilterType, f0: number, f1: number, dur: number, v: number, delay = 0, q = 0.8, attack = 0.01, verb = 0) { const c = this.ctx!, t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = this.env(v, attack, dur, t, this.bus.sfx); s.buffer = this.white; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + attack + dur); s.connect(f); f.connect(g); if (verb) { const x = c.createGain(); x.gain.value = verb; g.connect(x); x.connect(this.verb); } s.start(t, this.rnd() * 2); s.stop(t + attack + dur + 0.05); }
  private bird(big: boolean) { const n = 2 + Math.floor(this.rnd() * 4), f = (big ? 1300 : 2500) + this.rnd() * 1700, v = 0.014 + this.rnd() * 0.014; for (let i = 0; i < n; i++) this.blip(f * (1 + this.rnd() * 0.25), f * (0.8 + this.rnd() * 0.55), 0.07 + this.rnd() * 0.08, v, i * (0.1 + this.rnd() * 0.05), 'sine', this.bus.ambience, 0.5); }
  private cricket(p: number) { const f = 4300 + this.rnd() * 500; for (let i = 0; i < 4; i++) this.blip(f, f, 0.03, 0.011 * p, i * 0.05, 'triangle', this.bus.ambience); }
  private gull() { const f = 900 + this.rnd() * 250; for (let i = 0; i < 3; i++) this.blip(f * 1.5, f * 0.9, 0.24, 0.022, i * 0.32, 'triangle', this.bus.ambience, 0.6); }

  play(name: Sfx, vol = 1) {
    const c = this.ctx; if (!c || !this.st.enabled || (c instanceof AudioContext && c.state !== 'running')) return; const now = c.currentTime; if (now - (this.last[name] ?? -9) < 0.06) return; this.last[name] = now; const v = vol;
    const arp = (n: number[], step: number, a: number, type: OscillatorType = 'triangle', dur = 0.35) => n.forEach((f, i) => this.blip(f, f, dur, a * v, i * step, type, this.bus.sfx, 0.5));
    switch (name) {
      case 'coin': this.blip(988, 988, 0.08, 0.12 * v, 0, 'triangle'); this.blip(1319, 1319, 0.28, 0.13 * v, 0.07, 'triangle', this.bus.sfx, 0.3); break;
      case 'gift': arp([523, 659, 784, 1047], 0.07, 0.15); this.hiss('highpass', 5000, 9000, 0.3, 0.03 * v, 0.1); break;
      case 'giftBig': arp([392, 523, 659, 784, 1047, 1319], 0.085, 0.17, 'triangle', 0.6); this.blip(98, 49, 0.7, 0.35 * v, 0, 'sine'); this.hiss('bandpass', 500, 6000, 0.7, 0.1 * v, 0, 0.7, 0.35, 0.4); break;
      case 'rewind': this.blip(620, 130, 0.65, 0.12 * v, 0, 'sawtooth'); this.hiss('bandpass', 3800, 600, 0.75, 0.16 * v, 0, 2.5, 0.02); for (let i = 0; i < 7; i++) this.blip(900 - i * 80, 500 - i * 40, 0.05, 0.05 * v, i * 0.085, 'square'); break;
      case 'warp': this.hiss('bandpass', 160, 5200, 0.7, 0.42 * v, 0, 1.2, 1.1, 0.5); this.blip(55, 330, 1.7, 0.24 * v, 0, 'sawtooth', this.bus.sfx, 0.4); this.blip(110, 880, 1.7, 0.1 * v, 0, 'sine'); break;
      case 'warpOut': this.blip(120, 34, 1, 0.55 * v, 0, 'sine'); this.hiss('lowpass', 7000, 240, 1.2, 0.34 * v, 0, 0.5, 0.005, 0.6); break;
      case 'teleport': this.blip(300, 2400, 0.5, 0.12 * v, 0, 'sine', this.bus.sfx, 0.6); this.blip(2400, 200, 0.7, 0.1 * v, 0.4, 'triangle', this.bus.sfx, 0.6); break;
      case 'morph': for (let i = 0; i < 9; i++) this.ping(330 * Math.pow(1.122, i), 0.045 * v, 0.4, i * 0.12); this.hiss('bandpass', 400, 7000, 0.5, 0.12 * v, 0, 3, 1); this.blip(70, 45, 0.4, 0.5 * v, 1.62, 'sine'); break;
      case 'unlock': arp([392, 494, 587, 784, 988], 0.1, 0.15, 'square', 0.22); this.ping(1568, 0.08 * v, 1, 0.5); break;
      case 'achievement': this.ping(784, 0.1 * v, 0.9); this.ping(1175, 0.09 * v, 1.1, 0.12); this.ping(1568, 0.08 * v, 1.4, 0.24); break;
      case 'event': arp([440, 587], 0.12, 0.13); break;
      case 'rare': arp([330, 415, 494, 622, 831], 0.09, 0.12, 'sine', 0.7); break;
      case 'alarm': for (let i = 0; i < 2; i++) { this.blip(560, 560, 0.15, 0.1 * v, i * 0.4, 'square'); this.blip(420, 420, 0.15, 0.1 * v, 0.18 + i * 0.4, 'square'); } break;
      case 'win': arp([523, 659, 784, 1047, 784, 1047], 0.1, 0.17, 'triangle', 0.4); break;
      case 'fail': arp([392, 370, 349, 311], 0.17, 0.13, 'sawtooth', 0.3); break;
      case 'pop': this.hiss('lowpass', 5000, 300, 0.16, 0.6 * v, 0, 0.6, 0.001); this.blip(180, 60, 0.18, 0.4 * v); this.hiss('highpass', 2500, 1800, 1.1, 0.06 * v, 0.08); break;
      case 'horn': for (const f of [392, 494]) { this.blip(f, f, 0.16, 0.08 * v, 0, 'sawtooth'); this.blip(f, f, 0.34, 0.08 * v, 0.24, 'sawtooth'); } break;
      case 'moo': this.blip(150, 118, 1.1, 0.2 * v, 0, 'sawtooth', this.bus.sfx, 0.4); this.blip(302, 236, 1.1, 0.06 * v, 0, 'triangle'); break;
      case 'quack': for (let i = 0; i < 3; i++) this.blip(520, 330, 0.11, 0.1 * v, i * 0.19, 'sawtooth'); break;
      case 'rocks': for (let i = 0; i < 5; i++) { this.hiss('lowpass', 1400 - i * 150, 130, 0.22, 0.35 * v, i * 0.07 * (1 + this.rnd()), 0.8, 0.002); this.blip(120 + this.rnd() * 60, 45, 0.16, 0.25 * v, i * 0.08); } break;
      case 'ufo': for (let i = 0; i < 14; i++) this.blip(420 + Math.sin(i * 1.3) * 160, 560 + Math.cos(i * 1.1) * 190, 0.5, 0.045 * v, i * 0.42, 'sine', this.bus.sfx, 0.7); break;
      case 'launch': this.blip(500 + this.rnd() * 300, 2200, 0.6, 0.035 * v, 0, 'sine', this.bus.sfx, 0.4); break;
      case 'boom': this.blip(110, 28, 0.9, 0.55 * v); this.hiss('lowpass', 2400, 90, 1.1, 0.5 * v, 0, 0.5, 0.002, 0.6); break;
      case 'thunder': this.hiss('lowpass', 900, 60, 2.8, 0.7 * v, 0, 0.5, 0.02, 0.8); this.hiss('highpass', 1600, 700, 0.25, 0.2 * v); this.blip(60, 26, 2, 0.4 * v); for (let i = 0; i < 4; i++) this.hiss('lowpass', 300, 60, 0.7, 0.3 * v, 0.5 + this.rnd() * 1.8, 0.6, 0.05); break;
      // звуки сцен с подарками
      case 'punch': this.blip(150, 38, 0.26, 0.8 * v); this.hiss('lowpass', 2600, 160, 0.13, 0.75 * v, 0, 0.7, 0.001, 0.25); this.hiss('bandpass', 1700, 700, 0.05, 0.6 * v, 0, 1.4, 0.001); this.blip(74, 32, 0.5, 0.4 * v, 0.02); break;
      case 'whoosh': this.hiss('bandpass', 420, 1900, 0.16, 0.6 * v, 0, 1.6, 0.16); break;
      case 'boing': for (let i = 0; i < 6; i++) this.blip(170 + i * 46, 330 - i * 14, 0.13, 0.4 * v * Math.pow(0.78, i), i * 0.075, 'triangle'); break;
      case 'squeak': this.blip(620, 1250, 0.09, 0.3 * v, 0, 'triangle'); this.blip(1180, 560, 0.13, 0.26 * v, 0.1, 'triangle'); break;
      case 'thud': this.blip(120, 40, 0.3, 0.6 * v); this.hiss('lowpass', 700, 120, 0.2, 0.4 * v, 0, 0.6, 0.002, 0.2); break;
      case 'note': arp([659, 988, 1319], 0.055, 0.17, 'square', 0.22); this.blip(82, 41, 0.42, 0.45 * v); this.ping(1319, 0.07 * v, 1.1, 0.16); break;
      case 'roar': for (const [f, k] of [[86, 0.3], [129, 0.2], [61, 0.34]] as const) { this.blip(f * 1.5, f, 0.55, k * v, 0, 'sawtooth', this.bus.sfx, 0.5); this.blip(f * 1.15, f * 0.62, 1.1, k * 0.9 * v, 0.42, 'sawtooth', this.bus.sfx, 0.5); } this.hiss('bandpass', 260, 820, 0.55, 0.55 * v, 0, 1, 0.1, 0.5); this.hiss('bandpass', 760, 170, 1, 0.6 * v, 0.4, 0.9, 0.08, 0.5); break;
      case 'spray': this.hiss('highpass', 3200, 6500, 0.2, 0.26 * v, 0, 0.8, 0.015); this.blip(900, 500, 0.05, 0.06 * v, 0, 'square'); break;
      case 'splat': this.hiss('lowpass', 1500, 180, 0.2, 0.7 * v, 0, 2.2, 0.002); this.blip(300, 70, 0.2, 0.4 * v); for (let i = 0; i < 4; i++) this.blip(420 + this.rnd() * 300, 900 + this.rnd() * 300, 0.06, 0.06 * v, 0.12 + i * 0.07); break;
      case 'cash': this.ping(1760, 0.16 * v, 0.5); this.ping(2217, 0.14 * v, 0.7, 0.07); this.hiss('bandpass', 2600, 3600, 0.05, 0.22 * v, 0, 2, 0.002); break;
      case 'magic': for (let i = 0; i < 12; i++) this.ping(880 * Math.pow(1.0905, i), 0.075 * v, 0.5, i * 0.045); this.hiss('highpass', 5000, 9000, 0.5, 0.05 * v, 0, 0.7, 0.2, 0.5); break;
      case 'swirl': this.blip(120, 1500, 1.35, 0.13 * v, 0, 'sine', this.bus.sfx, 0.7); this.blip(180, 2300, 1.35, 0.07 * v, 0.05, 'triangle', this.bus.sfx, 0.7); this.hiss('bandpass', 300, 3800, 0.3, 0.3 * v, 0, 1.6, 1.1, 0.6); break;
      case 'home': [[392, 494, 587], [440, 523, 659], [494, 587, 784], [523, 659, 784, 1047]].forEach((ch, i) => ch.forEach((f) => this.blip(f, f, i === 3 ? 2.6 : 0.55, 0.1 * v, i * 0.42, 'triangle', this.bus.sfx, 0.7))); break;
    }
  }
}
