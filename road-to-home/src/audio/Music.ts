import type { BiomeId } from '../core/types';
import { rng } from '../core/math';

interface Style { bpm: number; root: number; minor: boolean; prog: number[]; lead: OscillatorType; pad: number; drums: number; swing: number; dens: number }
const S = (bpm: number, root: number, minor: boolean, prog: number[], lead: OscillatorType, pad: number, drums: number, dens: number, swing = 0): Style => ({ bpm, root, minor, prog, lead, pad, drums, swing, dens });
/** У каждой локации своя тональность, темп и характер — музыка меняется вместе с пейзажем */
const STYLES: Record<BiomeId, Style> = {
  countryside: S(92, 55, false, [0, 4, 5, 3], 'triangle', 0.7, 0.6, 0.5, 0.12), mountains: S(80, 50, false, [0, 5, 3, 4], 'sine', 1, 0.35, 0.4), desert: S(88, 52, true, [0, 5, 6, 0], 'sawtooth', 0.6, 0.6, 0.4, 0.08), jungle: S(104, 57, true, [0, 3, 0, 4], 'triangle', 0.5, 0.9, 0.6, 0.1), snow: S(72, 60, false, [5, 3, 0, 4], 'sine', 1, 0.15, 0.45), megacity: S(100, 53, true, [0, 5, 2, 6], 'square', 0.8, 1, 0.55),
  coast: S(96, 57, false, [0, 3, 4, 3], 'triangle', 0.7, 0.75, 0.5, 0.1), autumn: S(84, 50, true, [0, 3, 6, 2], 'triangle', 0.9, 0.4, 0.45, 0.14), industrial: S(94, 48, true, [0, 0, 5, 6], 'sawtooth', 0.6, 1, 0.35), future: S(108, 54, true, [0, 5, 3, 6], 'square', 1, 0.9, 0.6), canyon: S(82, 52, true, [0, 6, 5, 6], 'sawtooth', 0.7, 0.5, 0.35, 0.08), village: S(90, 60, false, [0, 5, 1, 4], 'triangle', 0.6, 0.45, 0.55, 0.16),
  home: S(76, 55, false, [0, 3, 5, 4], 'sine', 1, 0.2, 0.5), moon: S(64, 49, true, [0, 5, 2, 3], 'sine', 1.2, 0, 0.3), candy: S(118, 60, false, [0, 5, 3, 4], 'square', 0.5, 0.8, 0.7, 0.1), underwater: S(66, 51, true, [0, 3, 5, 2], 'sine', 1.2, 0, 0.35),
};
const MAJ = [0, 2, 4, 5, 7, 9, 11], MIN = [0, 2, 3, 5, 7, 8, 10], hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

/** Бесконечная дорожная музыка: гармония задана, а мелодия каждый раз собирается из коротких мотивов */
export class Music {
  private step = 0; private next = 0; private id: BiomeId | null = null; private want: BiomeId = 'countryside'; private motif: Array<number | null> = []; private motifB: Array<number | null> = []; private seed = 1; private lp: BiquadFilterNode; private echo: DelayNode; private bar = 0;
  constructor(private c: BaseAudioContext, out: GainNode, private verb: AudioNode, private noise: AudioBuffer) {
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 9000; this.lp.connect(out); this.echo = c.createDelay(1.5); this.echo.delayTime.value = 0.42; const fb = c.createGain(), eg = c.createGain(); fb.gain.value = 0.34; eg.gain.value = 0.3; this.echo.connect(fb); fb.connect(this.echo); this.echo.connect(eg); eg.connect(this.lp);
  }
  private note(st: Style, deg: number) { const sc = st.minor ? MIN : MAJ; return st.root + sc[((deg % 7) + 7) % 7] + 12 * Math.floor(deg / 7); }
  private compose(st: Style) { const r = rng(++this.seed * 7919), pent = [0, 1, 2, 4, 5]; const mk = () => { let p = 7 + pent[Math.floor(r() * 5)]; return Array.from({ length: 16 }, (_, i) => { if (r() > st.dens * (i % 4 === 0 ? 1.35 : i % 2 === 0 ? 0.95 : 0.35)) return null; p += Math.round((r() - 0.5) * 4); p = Math.min(14, Math.max(5, p)); return p; }); }; this.motif = mk(); this.motifB = mk(); }
  private tone(type: OscillatorType, f: number, at: number, a: number, d: number, v: number, cut: number, opts: { det?: number; echo?: number; verb?: number } = {}) { const c = this.c, o = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter(); o.type = type; o.frequency.value = f; o.detune.value = opts.det ?? 0; fl.type = 'lowpass'; fl.frequency.value = cut; g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(v, at + a); g.gain.exponentialRampToValueAtTime(0.0001, at + a + d); o.connect(fl); fl.connect(g); g.connect(this.lp); if (opts.echo) { const e = c.createGain(); e.gain.value = opts.echo; g.connect(e); e.connect(this.echo); } if (opts.verb) { const e = c.createGain(); e.gain.value = opts.verb; g.connect(e); e.connect(this.verb); } o.start(at); o.stop(at + a + d + 0.03); }
  private hit(f: number, type: BiquadFilterType, at: number, d: number, v: number) { const c = this.c, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; fl.type = type; fl.frequency.value = f; g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.0001, at + d); s.connect(fl); fl.connect(g); g.connect(this.lp); s.start(at, (at * 1.37) % 2); s.stop(at + d + 0.02); }
  private kick(at: number, v: number) { const c = this.c, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(120, at); o.frequency.exponentialRampToValueAtTime(42, at + 0.11); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.26); o.connect(g); g.connect(this.lp); o.start(at); o.stop(at + 0.3); }

  tick(biome: BiomeId, night: number, warp: number, on: boolean, ahead = 0.35) {
    const now = this.c.currentTime; this.want = biome; this.lp.frequency.setTargetAtTime(warp > 0.3 ? 480 : 9500 - night * 4200, now, 0.35); if (!on) { this.next = 0; return; }
    if (this.next < now) { this.next = now + 0.08; if (!this.id) this.step = 0; }
    while (this.next < now + ahead) {
      if (this.step % 16 === 0 && (!this.id || (this.want !== this.id && this.bar % 2 === 0))) { this.id = this.want; this.step = 0; this.bar = 0; this.compose(STYLES[this.id]); }
      const st = STYLES[this.id!], len = 60 / st.bpm / 4; this.play(st, this.step % 16, this.next + (this.step % 2 ? len * st.swing : 0), len); this.next += len; this.step++; if (this.step % 16 === 0) { this.bar++; if (this.bar % 16 === 0) this.compose(st); }
    }
  }
  private play(st: Style, i: number, at: number, len: number) {
    const ch = st.prog[Math.floor(this.bar / 1) % 4], bar4 = this.bar % 8;
    if (i === 0) for (const [k, d] of [0, 2, 4, 6].entries()) { if (k === 3 && this.bar % 2) continue; const f = hz(this.note(st, ch + d)); for (const det of [-7, 7]) this.tone('sawtooth', f, at, len * 4, len * 15, 0.017 * st.pad, 900, { det, verb: 0.35 }); }
    if (i === 0 || i === 6 || (i === 10 && this.bar % 2)) { const f = hz(this.note(st, ch) - 24 + (i === 10 ? 7 : 0)); this.tone('triangle', f, at, 0.012, len * (i ? 3 : 5), 0.17, 520); }
    // перебор
    if (i % 2 === 0) { const o = [0, 2, 4, 7, 4, 2, 4, 7][i / 2]; this.tone('triangle', hz(this.note(st, ch + o)), at, 0.004, len * 2.6, 0.036, 2600, { echo: 0.4, verb: 0.2 }); }
    // мелодия: мотив A A B A, каждые восемь тактов отдыхает
    const m = (bar4 % 4 === 2 ? this.motifB : this.motif)[i]; if (m !== null && m !== undefined && this.bar >= 2 && this.bar % 16 < 13) this.tone(st.lead, hz(this.note(st, m)), at, 0.012, len * 3.6, st.lead === 'sine' ? 0.085 : st.lead === 'triangle' ? 0.07 : 0.026, st.lead === 'sawtooth' ? 1500 : 2400, { echo: 0.55, verb: 0.35 });
    if (st.drums > 0 && this.bar >= 1) { const d = st.drums; if (i === 0 || i === 8 || (i === 10 && d > 0.8)) this.kick(at, 0.2 * d); if (i === 4 || i === 12) this.hit(1900, 'bandpass', at, 0.14, 0.12 * d); if (i % 2 === 0) this.hit(7800, 'highpass', at, i % 4 === 2 ? 0.07 : 0.03, 0.03 * d); }
  }
}
