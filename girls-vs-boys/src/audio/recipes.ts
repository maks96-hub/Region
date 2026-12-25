/** Все звуки игры записаны здесь как рецепты: ни одного чужого файла, поэтому на эфире нет вопросов об авторских правах */
export type SoundName = 'pop' | 'hit' | 'cheer' | 'charge' | 'blast' | 'boom' | 'sparkle' | 'whoosh' | 'roar' | 'engine' | 'cash' | 'tick' | 'count' | 'go' | 'victory' | 'draw';
type Ctx = OfflineAudioContext;
export const SR = 44100;
const midi = (m: number) => 440 * 2 ** ((m - 69) / 12);

let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), span = (a: number, b: number) => a + rnd() * (b - a);
const cache = new WeakMap<Ctx, AudioBuffer>();
function noiseBuffer(c: Ctx) { let b = cache.get(c); if (!b) { b = c.createBuffer(2, SR * 2, SR); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; } cache.set(c, b); } return b; }

/** Огибающая: время от начала звука и громкость в этот момент */
type Env = Array<[number, number]>;
function shape(p: AudioParam, at: number, env: Env) { p.setValueAtTime(Math.max(1e-4, env[0][1]), at + env[0][0]); for (let i = 1; i < env.length; i++) { const v = Math.max(1e-4, env[i][1]); p.exponentialRampToValueAtTime(v, at + env[i][0]); } }
interface Tone { at?: number; type?: OscillatorType; f: number | Env; env: Env; pan?: number; to?: AudioNode; q?: number; low?: number | Env; detune?: number }
function tone(c: Ctx, { at = 0, type = 'sine', f, env, pan = 0, to = c.destination, low, q = 0.7, detune = 0 }: Tone) {
  const o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(); o.type = type; o.detune.value = detune; if (typeof f === 'number') o.frequency.value = f; else shape(o.frequency, at, f);
  let head: AudioNode = o; if (low !== undefined) { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = q; if (typeof low === 'number') l.frequency.value = low; else shape(l.frequency, at, low); o.connect(l); head = l; }
  g.gain.value = 0; shape(g.gain, at, env); p.pan.value = pan; head.connect(g).connect(p).connect(to); o.start(at); o.stop(at + env[env.length - 1][0] + 0.02);
}
interface Hiss { at?: number; kind?: BiquadFilterType; f: number | Env; q?: number; env: Env; pan?: number; to?: AudioNode; rate?: number }
function hiss(c: Ctx, { at = 0, kind = 'bandpass', f, q = 1, env, pan = 0, to = c.destination, rate = 1 }: Hiss) {
  const s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = noiseBuffer(c); s.loop = true; s.playbackRate.value = rate; l.type = kind; l.Q.value = q; if (typeof f === 'number') l.frequency.value = f; else shape(l.frequency, at, f);
  g.gain.value = 0; shape(g.gain, at, env); p.pan.value = pan; s.connect(l).connect(g).connect(p).connect(to); s.start(at, rnd() * 1.5); s.stop(at + env[env.length - 1][0] + 0.02);
}
function space(c: Ctx, seconds: number, wet: number) {
  const n = Math.floor(seconds * SR), ir = c.createBuffer(2, n, SR); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let y = 0; for (let i = 0; i < n; i++) { const k = i / n; y += ((rnd() * 2 - 1) - y) * (0.75 - k * 0.55); d[i] = y * (1 - k) ** 2.6; } }
  const inp = c.createGain(), v = c.createConvolver(), w = c.createGain(); v.buffer = ir; w.gain.value = wet; inp.connect(c.destination); inp.connect(v).connect(w).connect(c.destination); return inp;
}
function crush(c: Ctx, amount: number, to: AudioNode) { const w = c.createWaveShaper(), curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; curve[i] = Math.tanh(x * amount) / Math.tanh(amount); } w.curve = curve; w.oversample = '2x'; w.connect(to); return w; }
const brass = (c: Ctx, at: number, notes: number[], len: number, g: number, to: AudioNode) => { for (const n of notes) for (const d of [-9, 0, 8]) tone(c, { at, type: 'sawtooth', f: midi(n), detune: d, pan: d / 24, low: [[0, 500], [0.06, 3800], [len, 900]], env: [[0, 0.001], [0.025, g], [len * 0.7, g * 0.7], [len, 0.001]], to }); };
const bell = (c: Ctx, at: number, n: number, g: number, len: number, to: AudioNode, pan = 0) => { tone(c, { at, f: midi(n), env: [[0, 0.001], [0.003, g], [len, 0.001]], to, pan }); tone(c, { at, f: midi(n) * 2.76, env: [[0, 0.001], [0.002, g * 0.36], [len * 0.35, 0.001]], to, pan }); if (midi(n) * 5.4 < 18000) tone(c, { at, f: midi(n) * 5.4, env: [[0, 0.001], [0.002, g * 0.14], [len * 0.12, 0.001]], to, pan }); };
/** Толпа: два десятка голосов, каждый тянет своё «у-у-у» */
function crowd(c: Ctx, at: number, len: number, g: number, to: AudioNode) {
  for (let i = 0; i < 20; i++) {
    const f = span(190, 520), a = at + span(0, 0.22), l = len * span(0.65, 0.98) - 0.22, pan = span(-0.8, 0.8), band = c.createBiquadFilter(), b2 = c.createBiquadFilter(), mix = c.createGain();
    band.type = b2.type = 'bandpass'; band.frequency.value = span(620, 860); band.Q.value = 3.5; b2.frequency.value = span(1100, 1500); b2.Q.value = 5; mix.gain.value = 1; band.connect(mix); b2.connect(mix); mix.connect(to);
    const src = c.createGain(); src.connect(band); src.connect(b2); tone(c, { at: a, type: 'sawtooth', f: [[0, f * 0.8], [0.18, f * span(1.1, 1.35)], [l, f * span(0.85, 1)]], env: [[0, 0.001], [0.12, g * span(0.5, 1)], [l * 0.6, g * 0.6], [l, 0.001]], pan, to: src });
  }
  hiss(c, { at, f: 1500, q: 0.5, env: [[0, 0.001], [0.25, g * 0.8], [len * 0.6, g * 0.4], [len, 0.001]], to });
}

export const RECIPES: Record<SoundName, [number, (c: Ctx) => void]> = {
  pop: [0.22, (c) => { tone(c, { f: [[0, 320], [0.05, 980], [0.16, 1240]], env: [[0, 0.001], [0.006, 0.42], [0.18, 0.001]] }); tone(c, { type: 'triangle', f: [[0, 640], [0.05, 1960]], env: [[0, 0.001], [0.004, 0.12], [0.09, 0.001]] }); }],
  hit: [0.4, (c) => { tone(c, { f: [[0, 210], [0.12, 58]], env: [[0, 0.001], [0.003, 0.9], [0.3, 0.001]] }); hiss(c, { kind: 'lowpass', f: [[0, 5200], [0.09, 500]], env: [[0, 0.5], [0.12, 0.001]] }); hiss(c, { f: 1700, q: 1.4, env: [[0, 0.3], [0.045, 0.001]] }); }],
  whoosh: [0.6, (c) => { hiss(c, { f: [[0, 320], [0.24, 2700], [0.52, 480]], q: 1.3, env: [[0, 0.001], [0.22, 0.6], [0.54, 0.001]], pan: -0.1 }); hiss(c, { f: [[0, 900], [0.26, 6200], [0.45, 1800]], q: 0.8, env: [[0, 0.001], [0.24, 0.16], [0.46, 0.001]], pan: 0.2 }); }],
  charge: [1.15, (c) => { const o = space(c, 0.7, 0.25); for (const [t, d] of [['sawtooth', -7], ['sawtooth', 7], ['square', 0]] as Array<[OscillatorType, number]>) tone(c, { type: t, detune: d, f: [[0, 90], [1.05, 720]], low: [[0, 260], [1.05, 5200]], q: 5, env: [[0, 0.001], [0.25, 0.05], [1, 0.17], [1.08, 0.001]], to: o }); hiss(c, { f: [[0, 500], [1.05, 8200]], q: 2.2, env: [[0, 0.001], [1, 0.3], [1.08, 0.001]], to: o }); }],
  blast: [1.3, (c) => { const o = space(c, 1, 0.3), d = crush(c, 3, o); tone(c, { f: [[0, 260], [0.5, 34]], env: [[0, 0.001], [0.004, 0.85], [0.75, 0.001]], to: o }); tone(c, { type: 'sawtooth', f: [[0, 1500], [0.3, 110]], low: [[0, 7000], [0.4, 420]], env: [[0, 0.001], [0.004, 0.24], [0.42, 0.001]], to: d }); hiss(c, { kind: 'lowpass', f: [[0, 11000], [0.8, 240]], env: [[0, 0.6], [0.1, 0.36], [0.95, 0.001]], to: o }); }],
  boom: [2.1, (c) => { const o = space(c, 1.7, 0.45); tone(c, { f: [[0, 120], [0.5, 31], [1.4, 27]], env: [[0, 0.001], [0.005, 1], [0.4, 0.65], [1.6, 0.001]], to: o }); hiss(c, { kind: 'lowpass', f: [[0, 4200], [0.2, 750], [1.5, 110]], env: [[0, 0.9], [0.15, 0.5], [1.7, 0.001]], to: o }); for (let i = 0; i < 9; i++) hiss(c, { at: span(0.08, 0.9), f: span(500, 2600), q: 2.5, env: [[0, 0.09], [span(0.03, 0.09), 0.001]], pan: span(-0.7, 0.7), to: o }); }],
  sparkle: [1.6, (c) => { const o = space(c, 1.2, 0.4), scale = [84, 86, 88, 91, 93, 96, 98, 100, 103]; for (let i = 0; i < 13; i++) bell(c, i * 0.055 + span(0, 0.015), scale[Math.min(8, Math.floor(i * 0.7))] + (rnd() < 0.2 ? 12 : 0), 0.13, 0.55, o, span(-0.7, 0.7)); }],
  cash: [0.85, (c) => { const o = space(c, 0.6, 0.2); for (let i = 0; i < 7; i++) hiss(c, { at: i * 0.048, f: span(2800, 4400), q: 2.5, env: [[0, 0.24], [0.028, 0.001]], pan: span(-0.4, 0.4), to: o }); bell(c, 0.3, 91, 0.26, 0.42, o, -0.15); bell(c, 0.37, 96, 0.28, 0.46, o, 0.15); }],
  roar: [1.9, (c) => {
    const o = space(c, 1.3, 0.35), d = crush(c, 5, o), am = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(), form = c.createBiquadFilter(); am.gain.value = 0.55; lfo.type = 'sawtooth'; lfo.frequency.value = 27; lg.gain.value = 0.42; lfo.connect(lg).connect(am.gain); lfo.start(); lfo.stop(1.9); form.type = 'lowpass'; form.Q.value = 3; shape(form.frequency, 0, [[0, 240], [0.35, 1350], [1.6, 260]]); am.connect(form).connect(d);
    for (const x of [0, 9, -12]) tone(c, { type: 'sawtooth', detune: x, f: [[0, 62], [0.35, 104], [1.6, 44]], env: [[0, 0.001], [0.2, 0.34], [1, 0.3], [1.65, 0.001]], to: am }); hiss(c, { f: [[0, 320], [0.4, 1000], [1.5, 300]], q: 0.7, env: [[0, 0.001], [0.22, 0.8], [1, 0.5], [1.65, 0.001]], to: am });
  }],
  engine: [1.7, (c) => {
    const o = space(c, 0.7, 0.18), d = crush(c, 4, o); const rev: Env = [[0, 70], [0.42, 205], [0.5, 135], [0.98, 260], [1.06, 170], [1.6, 330]]; for (const [m, g, x] of [[1, 0.3, 0], [0.5, 0.34, 6], [2.02, 0.13, -5]]) tone(c, { type: 'sawtooth', detune: x, f: rev.map(([t, f]) => [t, f * m] as [number, number]), low: [[0, 500], [0.42, 2300], [0.5, 900], [0.98, 3000], [1.06, 1200], [1.6, 3900]], env: [[0, 0.001], [0.07, g], [1.35, g], [1.66, 0.001]], to: d });
    hiss(c, { at: 0.02, f: [[0, 900], [0.35, 2500]], q: 7, env: [[0, 0.001], [0.05, 0.36], [0.4, 0.001]], to: o });
  }],
  cheer: [1.9, (c) => { const o = space(c, 1, 0.35); crowd(c, 0, 1.75, 0.13, o); }],
  tick: [0.13, (c) => { hiss(c, { f: 3400, q: 5, env: [[0, 0.7], [0.03, 0.001]] }); tone(c, { f: 1500, env: [[0, 0.001], [0.002, 0.26], [0.055, 0.001]] }); }],
  count: [0.55, (c) => { const o = space(c, 0.5, 0.22); for (const x of [-6, 6]) tone(c, { type: 'square', detune: x, f: midi(69), low: [[0, 4200], [0.24, 700]], env: [[0, 0.001], [0.006, 0.17], [0.26, 0.001]], to: o }); tone(c, { f: [[0, 190], [0.12, 72]], env: [[0, 0.001], [0.004, 0.7], [0.22, 0.001]], to: o }); }],
  go: [1.25, (c) => { const o = space(c, 0.9, 0.3); brass(c, 0, [69, 73, 76, 81], 0.75, 0.05, o); tone(c, { f: [[0, 200], [0.2, 50]], env: [[0, 0.001], [0.004, 0.9], [0.5, 0.001]], to: o }); hiss(c, { kind: 'highpass', f: 5200, env: [[0, 0.32], [0.9, 0.001]], to: o }); }],
  victory: [5.4, (c) => {
    const o = space(c, 1.8, 0.35); const run: Array<[number, number[], number]> = [[0, [57, 64, 69], 0.2], [0.2, [57, 64, 69], 0.2], [0.4, [57, 64, 69], 0.2], [0.6, [62, 69, 74, 78], 0.52], [1.12, [64, 71, 76, 80], 0.52], [1.64, [57, 69, 73, 76, 81], 2.5]]; for (const [at, n, l] of run) brass(c, at, n, l, 0.036, o);
    for (const at of [0, 0.6, 1.12, 1.64]) tone(c, { at, f: [[0, 160], [0.2, 48]], env: [[0, 0.001], [0.004, 0.75], [0.42, 0.001]], to: o }); hiss(c, { at: 1.64, kind: 'highpass', f: 4600, env: [[0, 0.34], [1.9, 0.001]], to: o }); [81, 85, 88, 93, 97, 100, 105].forEach((n, i) => bell(c, 1.72 + i * 0.09, n, 0.09, 1, o, i / 4 - 0.75)); crowd(c, 1.5, 3.1, 0.1, o);
  }],
  draw: [2.2, (c) => { const o = space(c, 1.2, 0.35); brass(c, 0, [60, 64, 67], 0.42, 0.045, o); brass(c, 0.46, [60, 65, 69], 0.42, 0.045, o); brass(c, 0.92, [60, 64, 67, 72], 1, 0.045, o); }],
};

/** Музыка: восемь тактов по кругу. Записывается два круга, играет второй: в нём уже звучат хвосты первого, поэтому стыка не слышно */
const BPM = 126, BEAT = 60 / BPM, BARS = 8, LOOP = BARS * 4 * BEAT;
export const MUSIC: { length: number; loop: number; make: (c: Ctx) => void } = {
  length: LOOP * 2, loop: LOOP, make: (c) => {
    const bus = c.createGain(), duck = c.createGain(), o = space(c, 1.4, 0.2), drums = c.createGain(); bus.gain.value = 0.8; duck.connect(bus).connect(o); drums.gain.value = 0.85; drums.connect(c.destination);
    const chords = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67], [57, 60, 64, 67], [53, 57, 60, 64], [50, 57, 60, 65], [52, 56, 59, 64]], roots = [33, 29, 36, 31, 33, 29, 38, 28];
    for (let loop = 0; loop < 2; loop++) for (let bar = 0; bar < BARS; bar++) {
      const t0 = loop * LOOP + bar * 4 * BEAT, ch = chords[bar];
      for (let b = 0; b < 4; b++) { const t = t0 + b * BEAT; tone(c, { at: t, f: [[0, 165], [0.09, 50]], env: [[0, 0.001], [0.003, 0.8], [0.24, 0.001]], to: drums }); hiss(c, { at: t + BEAT / 2, kind: 'highpass', f: 8200, env: [[0, 0.13], [0.055, 0.001]], to: drums }); if (b % 2) { hiss(c, { at: t, f: 1900, q: 0.8, env: [[0, 0.34], [0.13, 0.001]], to: drums }); hiss(c, { at: t + 0.012, f: 2700, q: 0.8, env: [[0, 0.15], [0.09, 0.001]], to: drums, pan: 0.3 }); } duck.gain.setValueAtTime(0.35, t); duck.gain.linearRampToValueAtTime(1, t + BEAT * 0.62); }
      for (let e = 0; e < 8; e++) if (e % 2 || e === 6) tone(c, { at: t0 + e * BEAT / 2, type: 'sawtooth', f: midi(roots[bar] + (e === 7 ? 12 : 0)), low: [[0, 1300], [0.2, 240]], q: 3, env: [[0, 0.001], [0.006, 0.34], [BEAT * 0.44, 0.001]], to: duck });
      for (const n of ch) for (const d of [-11, 10]) tone(c, { at: t0, type: 'sawtooth', detune: d, f: midi(n), low: 1300, env: [[0, 0.001], [0.12, 0.026], [4 * BEAT - 0.1, 0.022], [4 * BEAT + 0.12, 0.001]], pan: d / 16, to: duck });
      const arp = [0, 2, 1, 3, 2, 0, 3, 1, 2, 3, 0, 2, 1, 3, 2, 3]; for (let s = 0; s < 16; s++) if (s % 4 !== 3 || bar % 4 === 3) tone(c, { at: t0 + s * BEAT / 4, type: 'triangle', f: midi(ch[arp[(s + bar * 3) % 16]] + 12 + (s % 8 === 6 ? 12 : 0)), env: [[0, 0.001], [0.004, 0.11], [0.17, 0.001]], pan: s % 2 ? 0.45 : -0.45, to: duck });
    }
  },
};
