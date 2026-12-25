import type { Phase } from '../core/types';
import { EFFECTS, LOOPS, LOOP_FROM, VOICE, soundUrl, spec, voiceUrl, type LoopName, type SoundName, type VoiceLine } from './names';

/** Ступени без полутонов: серия подарков поднимается по ним и не спорит с музыкой */
const STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19];
/** Во сколько раз выше звучит n-й подарок подряд */
export const comboRate = (n: number) => 2 ** (STEPS[n <= STEPS.length ? Math.max(0, n - 1) : STEPS.length - 4 + (n % 4)] / 12);
/** Последними грузятся тяжёлые файлы музыки: удары и отсчёт нужны раньше */
const ORDER: Array<[string, string]> = [...(Object.keys(EFFECTS) as SoundName[]).map((n) => [n, soundUrl(n)] as [string, string]), ...(Object.keys(VOICE) as VoiceLine[]).map((n) => [`voice_${n}`, voiceUrl(n)] as [string, string]), ...(Object.keys(LOOPS) as LoopName[]).reverse().map((n) => [n, soundUrl(n)] as [string, string])];

/** Весь звук игры: эффекты, диктор, музыка в два слоя и скрежет стены */
export class Sound {
  muted = false; ready = false; voiceOn = true;
  /** Браузер разрешил звук, и он идёт */
  get live() { return this.ctx?.state === 'running'; }
  /** Звук разрешили или остановили */
  onLive: () => void = () => {};
  private ctx: AudioContext | null = null; private master!: GainNode; private out!: GainNode; private fx!: GainNode; private bed!: GainNode; private tone!: BiquadFilterNode; private duckBed!: GainNode; private duckFx!: GainNode; private mic!: GainNode;
  private buf = new Map<string, AudioBuffer>(); private at = new Map<string, number>(); private vol = { fx: 0.8, music: 0.35 }; private stage: Phase = 'idle';
  private loops = new Map<LoopName, { src: AudioBufferSourceNode; gain: GainNode }>(); private hot = false; private slide = 0; private beat = 0; private voices = 0; private late: Array<{ at: number; go(): void }> = [];
  private line: { src: AudioBufferSourceNode; gain: GainNode; rank: number; till: number } | null = null;

  /** Файлы грузятся и раскладываются в память заранее, ещё до первого нажатия: тогда звук есть сразу. Пропавший файл игру не останавливает */
  async load() {
    const dec = new OfflineAudioContext(2, 1, 44100), list = [...ORDER];
    const worker = async () => { for (let x = list.shift(); x; x = list.shift()) try { const r = await fetch(x[1]); if (!r.ok) throw new Error(String(r.status)); this.buf.set(x[0], await dec.decodeAudioData(await r.arrayBuffer())); } catch (e) { console.warn(`Нет звука ${x[1]}`, e); } };
    await Promise.all([worker(), worker(), worker(), worker()]); this.ready = true; this.startLoops();
  }

  /**
   * Браузер разрешает звук только после нажатия, поэтому unlock() вызывается на каждом. Ждать ответа от resume() нельзя:
   * пока нажатия не было, Chrome не отвечает вовсе. О разрешении сообщает statechange. В OBS звук включается без нажатий
   */
  unlock() {
    if (!this.ctx) this.build();
    if (this.ctx!.state !== 'running') void this.ctx!.resume().catch(() => {});
  }
  private build() {
    // iPhone иначе глушит игру вместе со звонком, когда включён беззвучный режим
    try { const s = (navigator as unknown as { audioSession?: { type: string } }).audioSession; if (s) s.type = 'playback'; } catch { /* старый Safari */ }
    const ctx = (this.ctx = new AudioContext());
    const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -8; limit.ratio.value = 12; limit.attack.value = 0.003; limit.release.value = 0.16;
    const g = () => ctx.createGain(); this.master = g(); this.fx = g(); this.bed = g(); this.mic = g(); this.duckBed = g(); this.duckFx = g(); this.tone = ctx.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 900;
    this.fx.connect(this.duckFx).connect(this.master); this.bed.connect(this.tone).connect(this.duckBed).connect(this.master); this.mic.connect(this.master);
    // ограничитель браузера сам добавляет громкость, поэтому после него оставляем запас, чтобы звук не хрипел
    this.out = g(); this.out.gain.value = 0.68; this.master.connect(limit).connect(this.out).connect(ctx.destination);
    this.volume(this.vol.fx, this.vol.music); this.mute(this.muted); ctx.onstatechange = () => this.changed(); this.changed();
  }
  private changed() {
    if (this.live) { this.startLoops(); const now = performance.now(); for (const x of this.late.splice(0)) if (now - x.at < 600) x.go(); }
    this.onLive();
  }
  /** Нажатие, которое разрешает звук, обычно само его и вызывает: такой звук ждёт разрешения доли секунды */
  private later(go: () => void) { if (this.ctx) { this.late.push({ at: performance.now(), go }); if (this.late.length > 12) this.late.shift(); } }
  /** После возвращения из другого приложения телефон часто оставляет звук остановленным, иногда ещё и сообщает, что он идёт */
  async revive() {
    const { ctx } = this; if (!ctx) return; this.unlock(); const t = ctx.currentTime; await new Promise((r) => setTimeout(r, 500));
    if (this.live && ctx.currentTime === t) { await ctx.suspend().catch(() => {}); this.unlock(); }
  }
  private startLoops() {
    const { ctx } = this; if (!ctx || !this.live || !this.ready || this.loops.size) return; const when = ctx.currentTime + 0.05;
    for (const n of Object.keys(LOOPS) as LoopName[]) {
      const b = this.buf.get(n); if (!b) continue; const src = ctx.createBufferSource(), gain = ctx.createGain();
      src.buffer = b; src.loop = true; src.loopStart = LOOP_FROM; src.loopEnd = LOOP_FROM + LOOPS[n].length; gain.gain.value = n === 'music' ? 1 : 0; src.connect(gain).connect(n === 'grind' ? this.fx : this.bed); src.start(when, LOOP_FROM); this.loops.set(n, { src, gain });
    }
    this.filter(this.stage);
  }
  volume(fx: number, music: number) { this.vol = { fx, music }; if (!this.ctx) return; const t = this.ctx.currentTime; this.fx.gain.setTargetAtTime(fx, t, 0.03); this.mic.gain.setTargetAtTime(Math.min(1, fx * 1.2), t, 0.03); this.bed.gain.setTargetAtTime(music * 2, t, 0.1); }
  mute(on: boolean) { this.muted = on; if (this.ctx) this.master.gain.setTargetAtTime(on ? 0 : 1, this.ctx.currentTime, 0.02); }

  /** Музыка приглушена между раундами и раскрывается, когда начинается борьба */
  private filter(p: Phase) { if (this.ctx) this.tone.frequency.setTargetAtTime(p === 'play' || p === 'overtime' || p === 'final' ? 16000 : p === 'idle' ? 800 : 3200, this.ctx.currentTime, p === 'play' ? 0.08 : 0.5); }
  phase(p: Phase, round: number) {
    this.stage = p; this.filter(p);
    if (p === 'countdown') { this.play('round'); this.say(round > 1 ? 'next' : 'intro', 0.5); }
    else if (p === 'play') { this.play('go'); this.say('go'); }
    else if (p === 'overtime') { this.play('alarm'); this.say('overtime', 0.15); }
  }
  /**
   * near — насколько стена близко к краю (0…1), slide — с какой скоростью она едет, tense — раунд вот-вот решится.
   * У края вступает второй слой музыки и бьётся сердце: чем ближе стена, тем чаще
   */
  update(dt: number, near: number, slide: number, tense: boolean) {
    const { ctx } = this; if (!ctx || !this.live) return; const t = ctx.currentTime;
    if (tense !== this.hot) { this.hot = tense; this.loops.get('music_hot')?.gain.gain.setTargetAtTime(tense ? 1 : 0, t, tense ? 0.25 : 0.6); for (const n of ['music', 'music_hot'] as const) this.loops.get(n)?.src.playbackRate.setTargetAtTime(tense ? 1.06 : 1, t, 0.2); this.beat = 0; }
    if (tense && (this.beat -= dt) <= 0) { const k = Math.max(0, Math.min(1, (near - 0.8) / 0.2)); this.beat = 0.95 - k * 0.45; this.play('heart', 0.55 + k * 0.35); }
    const goal = Math.min(1, slide / 700); if (Math.abs(goal - this.slide) > 0.02 || (goal === 0 && this.slide > 0)) { this.loops.get('grind')?.gain.gain.setTargetAtTime(goal ** 0.8 * 0.55, t, goal > this.slide ? 0.05 : 0.16); this.slide = goal; }
  }

  play(name: SoundName, power = 1, rate = 1): void {
    if (!this.live) { this.later(() => this.play(name, power, rate)); return; }
    const { ctx } = this, b = this.buf.get(name), s = spec(name); if (!ctx || !b || this.voices > 28) return;
    const t = ctx.currentTime; if (t - (this.at.get(name) ?? -9) < (s.gap ?? 0.05)) return; this.at.set(name, t);
    const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = b; src.playbackRate.value = s.vary ? rate * (0.92 + Math.random() * 0.18) : rate; g.gain.value = Math.min(1, power); src.connect(g).connect(this.fx); this.voices++; src.onended = () => { this.voices--; g.disconnect(); }; src.start();
  }
  /** Диктор говорит одну реплику за раз. Более важная перебивает, музыка и эффекты на это время тише */
  say(name: VoiceLine, delay = 0): void {
    if (!this.live) { this.later(() => this.say(name, delay)); return; }
    const { ctx } = this, b = this.buf.get(`voice_${name}`); if (!ctx || !b || !this.voiceOn) return;
    const rank = VOICE[name], t = ctx.currentTime + delay, cur = this.line; if (cur && cur.till > t) { if (cur.rank > rank) return; cur.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.02); cur.src.stop(ctx.currentTime + 0.12); }
    const src = ctx.createBufferSource(), gain = ctx.createGain(), till = t + b.duration; src.buffer = b; src.connect(gain).connect(this.mic); src.start(t); src.onended = () => gain.disconnect(); this.line = { src, gain, rank, till }; this.at.set(`voice_${name}`, t);
    for (const [n, k] of [[this.duckBed, 0.4], [this.duckFx, 0.62]] as const) { n.gain.cancelScheduledValues(ctx.currentTime); n.gain.setTargetAtTime(k, Math.max(ctx.currentTime, t - 0.05), 0.03); n.gain.setTargetAtTime(1, till - 0.05, 0.14); }
  }
}
