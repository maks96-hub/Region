import type { Phase } from '../core/types';
import type { Sfx } from '../stage/Shows';
import { MUSIC, RECIPES, SR, type SoundName } from './recipes';

/** Не больше стольких одинаковых звуков в секунду: поток подарков не должен превращаться в шум */
const GAP: Partial<Record<SoundName, number>> = { pop: 0.07, whoosh: 0.12, hit: 0.09, cheer: 0.8, cash: 0.1, sparkle: 0.3, charge: 0.4 };

/** Громкость каждого звука относительно остальных */
const PEAK: Record<SoundName, number> = { pop: 0.5, hit: 0.8, whoosh: 0.4, charge: 0.5, blast: 0.95, boom: 0.95, sparkle: 0.42, cash: 0.5, roar: 0.75, engine: 0.55, cheer: 0.55, tick: 0.4, count: 0.7, go: 0.8, victory: 0.9, draw: 0.6 };
/** Приводит запись к нужной громкости и сглаживает последние 30 мс, чтобы конец не щёлкал */
function level(b: AudioBuffer, peak: number, fade = true): AudioBuffer {
  let top = 1e-4; for (let c = 0; c < b.numberOfChannels; c++) for (const v of b.getChannelData(c)) if (Math.abs(v) > top) top = Math.abs(v);
  const k = peak / top, n = b.length, tail = fade ? Math.floor(b.sampleRate * 0.03) : 0; for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] *= k * (i > n - tail ? (n - i) / tail : 1); }
  return b;
}

/** Все звуки собираются из кода один раз при первом нажатии и дальше играют из памяти */
export class Sound {
  muted = false; ready = false;
  /** Звук разрешён браузером. Эффекты и музыка дособираются ещё пару секунд, но кнопка уже работает */
  get live() { return !!this.ctx; }
  private ctx: AudioContext | null = null; private master!: GainNode; private fx!: GainNode; private bed!: GainNode; private tone!: BiquadFilterNode;
  private buf = new Map<SoundName, AudioBuffer>(); private at = new Map<SoundName, number>(); private vol = { fx: 0.8, music: 0.35 }; private stage: Phase = 'idle'; private hot = 0; private music: AudioBufferSourceNode | null = null; private voices = 0; private starting = false;

  /** Браузер разрешает звук только после нажатия. В OBS разрешение не нужно */
  async unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') await this.ctx.resume(); return; }
    if (this.starting) return; this.starting = true;
    const ctx = new AudioContext(); await ctx.resume().catch(() => {});
    if (ctx.state !== 'running') { this.starting = false; void ctx.close(); return; }
    const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -9; limit.ratio.value = 12; limit.attack.value = 0.003; limit.release.value = 0.16;
    this.master = ctx.createGain(); this.fx = ctx.createGain(); this.bed = ctx.createGain(); this.tone = ctx.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 900;
    this.fx.connect(this.master); this.bed.connect(this.tone).connect(this.master); this.master.connect(limit).connect(ctx.destination); this.ctx = ctx; this.volume(this.vol.fx, this.vol.music); this.mute(this.muted);
    for (const [name, [len, make]] of Object.entries(RECIPES) as Array<[SoundName, (typeof RECIPES)[SoundName]]>) { const off = new OfflineAudioContext(2, Math.ceil(len * SR), SR); make(off); this.buf.set(name, level(await off.startRendering(), PEAK[name])); }
    const off = new OfflineAudioContext(2, Math.ceil(MUSIC.length * SR), SR); MUSIC.make(off); const m = level(await off.startRendering(), 0.9, false);
    const src = (this.music = ctx.createBufferSource()); src.buffer = m; src.loop = true; src.loopStart = MUSIC.loop; src.loopEnd = MUSIC.length; src.connect(this.bed); src.start(0, MUSIC.loop); this.ready = true; this.phase(this.stage);
  }
  volume(fx: number, music: number) { this.vol = { fx, music }; if (!this.ctx) return; const t = this.ctx.currentTime; this.fx.gain.setTargetAtTime(fx, t, 0.03); this.bed.gain.setTargetAtTime(music * 1.2, t, 0.1); }
  mute(on: boolean) { this.muted = on; if (this.ctx) this.master.gain.setTargetAtTime(on ? 0 : 1, this.ctx.currentTime, 0.02); }
  /** Музыка приглушена до раунда и раскрывается, когда начинается борьба */
  phase(p: Phase) { this.stage = p; if (!this.ctx) return; const t = this.ctx.currentTime; this.tone.frequency.setTargetAtTime(p === 'play' || p === 'overtime' || p === 'final' ? 15000 : p === 'countdown' ? 2200 : 700, t, p === 'play' ? 0.08 : 0.5); if (p === 'play') this.play('go', 1); }
  update(tense: boolean) { const hot = tense ? 1 : 0; if (hot !== this.hot) { this.hot = hot; if (this.music && this.ctx) this.music.playbackRate.setTargetAtTime(hot ? 1.08 : 1, this.ctx.currentTime, 0.2); } }
  play(name: Sfx | SoundName, power = 1) {
    const { ctx } = this, b = this.buf.get(name as SoundName); if (!ctx || !b || this.voices > 26) return;
    const t = ctx.currentTime, prev = this.at.get(name as SoundName) ?? -9; if (t - prev < (GAP[name as SoundName] ?? 0.05)) return; this.at.set(name as SoundName, t);
    const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = b; src.playbackRate.value = name === 'pop' || name === 'whoosh' || name === 'hit' ? 0.92 + Math.random() * 0.2 : 1; g.gain.value = Math.min(1, power); src.connect(g).connect(this.fx); this.voices++; src.onended = () => { this.voices--; g.disconnect(); }; src.start();
  }
}
