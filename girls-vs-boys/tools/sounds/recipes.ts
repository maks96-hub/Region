import { BPM, LOOPS, type LoopName, type SoundName } from '../../src/audio/names';

/**
 * Рецепты всех звуков и музыки. Ни одной чужой записи: каждый звук собран из генераторов и шума.
 * Зрители смотрят эфир с телефона, а его динамик не играет ниже примерно 250 Гц, поэтому у каждого удара есть
 * слышимая середина, а не один только бас.
 */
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

/** Щипок струны: арфа для девочек, упругий синт для мальчиков */
const pluck = (c: Ctx, at: number, n: number, g: number, len: number, to: AudioNode, pan = 0) => { tone(c, { at, type: 'triangle', f: midi(n), env: [[0, 0.001], [0.003, g], [len, 0.001]], to, pan }); tone(c, { at, f: midi(n) * 2, env: [[0, 0.001], [0.002, g * 0.45], [len * 0.4, 0.001]], to, pan }); tone(c, { at, f: midi(n) * 3.01, env: [[0, 0.001], [0.002, g * 0.16], [len * 0.2, 0.001]], to, pan }); };
/** Хор «а-а-а»: пила, пропущенная через форманты гласной */
function choir(c: Ctx, at: number, notes: number[], len: number, g: number, to: AudioNode) {
  const src = c.createGain(); for (const [f, q, k] of [[720, 5, 1], [1180, 7, 0.7], [2750, 8, 0.32]]) { const b = c.createBiquadFilter(), m = c.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; m.gain.value = k; src.connect(b).connect(m).connect(to); }
  for (const n of notes) for (const d of [-13, -4, 6, 14]) tone(c, { at: at + span(0, 0.04), type: 'sawtooth', f: midi(n), detune: d, pan: d / 18, env: [[0, 0.001], [len * 0.22, g], [len * 0.65, g * 0.8], [len, 0.001]], to: src });
}
/** Гонг у ринга */
const ringBell = (c: Ctx, at: number, g: number, len: number, to: AudioNode) => { for (const [m, k, l] of [[1, 1, 1], [1.504, 0.62, 0.8], [2.003, 0.55, 0.7], [2.74, 0.4, 0.45], [3.76, 0.26, 0.3], [5.12, 0.18, 0.18]]) tone(c, { at, f: 742 * m, detune: span(-4, 4), env: [[0, 0.001], [0.002, g * k], [len * l, 0.001]], pan: span(-0.25, 0.25), to }); hiss(c, { at, f: 4200, q: 1.2, env: [[0, g * 0.9], [0.02, 0.001]], to }); };
const clap = (c: Ctx, at: number, g: number, to: AudioNode, pan = 0) => { for (const d of [0, 0.011, 0.023]) hiss(c, { at: at + d, f: 1500, q: 1.1, env: [[0, g], [d === 0.023 ? 0.13 : 0.012, 0.001]], pan, to }); };
/** Аплодисменты: сотни отдельных хлопков */
function applause(c: Ctx, at: number, len: number, g: number, to: AudioNode) { const n = Math.round(len * 95); for (let i = 0; i < n; i++) { const q = i / n, k = Math.min(1, q * 7) * Math.min(1, (1 - q) * 2.6); hiss(c, { at: at + q * len + span(0, 0.03), f: span(950, 2600), q: span(1, 2.2), env: [[0, g * k * span(0.35, 1) + 0.0002], [span(0.018, 0.05), 0.0001]], pan: span(-0.95, 0.95), to }); } }
/** Удар с телом: бас, слышимая середина и щелчок */
const thump = (c: Ctx, at: number, g: number, to: AudioNode, from = 210, down = 52, len = 0.32) => { tone(c, { at, f: [[0, from], [0.11, down * 1.6], [len, down]], env: [[0, 0.001], [0.003, g], [len, 0.001]], to }); tone(c, { at, type: 'triangle', f: [[0, from * 3.2], [0.07, from * 1.1]], env: [[0, 0.001], [0.002, g * 0.5], [0.1, 0.001]], to }); hiss(c, { at, f: 2100, q: 0.8, env: [[0, g * 0.5], [0.03, 0.001]], to }); };

export const RECIPES: Record<SoundName, [number, (c: Ctx) => void]> = {
  ting: [0.75, (c) => { const o = space(c, 0.6, 0.18); bell(c, 0, 84, 0.3, 0.5, o, 0.1); bell(c, 0.012, 91, 0.1, 0.35, o, -0.2); tone(c, { f: [[0, 520], [0.05, 1180]], env: [[0, 0.001], [0.004, 0.3], [0.09, 0.001]], to: o }); }],
  bonk: [0.5, (c) => { const d = crush(c, 2.2, c.destination); tone(c, { type: 'square', f: midi(60), low: [[0, 3600], [0.16, 420]], q: 3, env: [[0, 0.001], [0.004, 0.24], [0.22, 0.001]], to: d }); tone(c, { type: 'square', f: midi(72), low: 2600, env: [[0, 0.001], [0.003, 0.1], [0.09, 0.001]], to: d }); tone(c, { f: [[0, 330], [0.09, 95]], env: [[0, 0.001], [0.003, 0.62], [0.2, 0.001]], to: d }); }],
  pop: [0.22, (c) => { tone(c, { f: [[0, 320], [0.05, 980], [0.16, 1240]], env: [[0, 0.001], [0.006, 0.42], [0.18, 0.001]] }); tone(c, { type: 'triangle', f: [[0, 640], [0.05, 1960]], env: [[0, 0.001], [0.004, 0.12], [0.09, 0.001]] }); }],
  hit: [0.45, (c) => { const d = crush(c, 2.4, c.destination); thump(c, 0, 0.7, d, 260, 62, 0.3); hiss(c, { kind: 'lowpass', f: [[0, 6200], [0.09, 600]], env: [[0, 0.5], [0.13, 0.001]], to: d }); }],
  whoosh: [0.6, (c) => { hiss(c, { f: [[0, 320], [0.24, 2700], [0.52, 480]], q: 1.3, env: [[0, 0.001], [0.22, 0.6], [0.54, 0.001]], pan: -0.1 }); hiss(c, { f: [[0, 900], [0.26, 6200], [0.45, 1800]], q: 0.8, env: [[0, 0.001], [0.24, 0.16], [0.46, 0.001]], pan: 0.2 }); }],

  harp: [1.9, (c) => { const o = space(c, 1.3, 0.34); [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96].forEach((n, i) => pluck(c, i * 0.045, n, 0.2 + i * 0.008, 0.9, o, i / 6 - 0.85)); }],
  chain: [1.2, (c) => { const o = space(c, 0.6, 0.2); for (let i = 0; i < 16; i++) { const at = i * 0.032 + span(0, 0.014), f = span(2300, 6800); tone(c, { at, f, env: [[0, 0.001], [0.001, 0.12], [span(0.05, 0.16), 0.001]], pan: span(-0.6, 0.6), to: o }); tone(c, { at, f: f * 1.47, env: [[0, 0.001], [0.001, 0.07], [0.06, 0.001]], pan: span(-0.6, 0.6), to: o }); } for (const [at, n] of [[0.42, 79], [0.42, 84], [0.56, 88]]) pluck(c, at, n, 0.3, 0.55, o); }],
  crown: [1.9, (c) => { const o = space(c, 1.3, 0.32); brass(c, 0, [72, 76], 0.15, 0.07, o); brass(c, 0.15, [72, 76], 0.15, 0.07, o); brass(c, 0.3, [79, 84, 88], 0.85, 0.06, o); [96, 100, 103, 108].forEach((n, i) => bell(c, 0.34 + i * 0.07, n, 0.11, 0.8, o, i / 2 - 0.75)); }],
  hearts: [1.7, (c) => { const o = space(c, 1, 0.28), d = crush(c, 2, o); for (const at of [0, 0.2]) thump(c, at, at ? 0.6 : 0.8, d, 190, 60, 0.26); [[0.42, 76], [0.42, 72], [0.6, 79], [0.78, 84], [0.78, 88]].forEach(([at, n], i) => bell(c, at, n, 0.2, 0.85, o, i / 3 - 0.6)); }],
  swan: [2.4, (c) => { const o = space(c, 1.6, 0.4); choir(c, 0, [69, 76, 81], 2.1, 0.11, o); [81, 84, 88, 91, 93, 96].forEach((n, i) => pluck(c, 0.25 + i * 0.11, n, 0.15, 0.9, o, i / 3 - 0.8)); for (let i = 0; i < 8; i++) hiss(c, { at: i * 0.2, f: [[0, 420], [0.09, 1100], [0.17, 380]], q: 0.8, env: [[0, 0.001], [0.07, 0.2], [0.18, 0.001]], pan: -0.8 + i * 0.2, to: o }); }],
  warp: [2.9, (c) => { const o = space(c, 1.8, 0.42); for (const d of [-14, 0, 13]) tone(c, { type: 'sawtooth', detune: d, f: [[0, 55], [1.1, 220], [2.4, 440]], low: [[0, 300], [1.4, 4200], [2.5, 900]], q: 6, env: [[0, 0.001], [0.4, 0.09], [1.7, 0.12], [2.6, 0.001]], pan: d / 18, to: o }); choir(c, 0.35, [57, 64, 69, 72], 2.1, 0.08, o); hiss(c, { f: [[0, 400], [1.6, 7600], [2.5, 1800]], q: 2, env: [[0, 0.001], [1.5, 0.2], [2.5, 0.001]], to: o }); for (let i = 0; i < 18; i++) bell(c, 0.5 + i * 0.09, [81, 84, 88, 91, 93, 96, 100][Math.floor(rnd() * 7)] + 12, 0.055, 0.5, o, span(-0.9, 0.9)); }],
  arcade: [1.1, (c) => { const o = space(c, 0.5, 0.14); [64, 67, 69, 72, 76, 81, 84, 88].forEach((n, i) => { tone(c, { at: i * 0.062, type: 'square', f: midi(n), low: 5200, env: [[0, 0.001], [0.002, 0.17], [0.075, 0.13], [i === 7 ? 0.42 : 0.09, 0.001]], pan: i % 2 ? 0.25 : -0.25, to: o }); }); tone(c, { type: 'square', at: 0.434, f: midi(76), low: 3600, env: [[0, 0.001], [0.002, 0.1], [0.42, 0.001]], to: o }); thump(c, 0.434, 0.5, o); }],
  scratch: [1.5, (c) => { const o = space(c, 0.7, 0.18), d = crush(c, 2.6, o); for (const [at, a, b, l] of [[0, 700, 3400, 0.13], [0.14, 3200, 600, 0.11], [0.27, 800, 4200, 0.09], [0.37, 3600, 500, 0.15]]) { hiss(c, { at, f: [[0, a], [l, b]], q: 4.5, env: [[0, 0.001], [l * 0.3, 0.9], [l, 0.001]], to: d }); tone(c, { at, type: 'sawtooth', f: [[0, a / 5], [l, b / 5]], low: 2600, env: [[0, 0.001], [l * 0.3, 0.12], [l, 0.001]], to: d }); } thump(c, 0.58, 0.95, d, 240, 46, 0.6); for (const x of [-8, 8]) tone(c, { at: 0.58, type: 'sawtooth', detune: x, f: [[0, 110], [0.6, 55]], low: [[0, 2400], [0.6, 300]], q: 4, env: [[0, 0.001], [0.005, 0.24], [0.75, 0.001]], to: d }); }],
  cash: [0.85, (c) => { const o = space(c, 0.6, 0.2); for (let i = 0; i < 7; i++) hiss(c, { at: i * 0.048, f: span(2800, 4400), q: 2.5, env: [[0, 0.24], [0.028, 0.001]], pan: span(-0.4, 0.4), to: o }); bell(c, 0.3, 91, 0.26, 0.42, o, -0.15); bell(c, 0.37, 96, 0.28, 0.46, o, 0.15); }],
  engine: [1.7, (c) => {
    const o = space(c, 0.7, 0.18), d = crush(c, 4, o); const rev: Env = [[0, 70], [0.42, 205], [0.5, 135], [0.98, 260], [1.06, 170], [1.6, 330]]; for (const [m, g, x] of [[1, 0.3, 0], [0.5, 0.34, 6], [2.02, 0.13, -5]]) tone(c, { type: 'sawtooth', detune: x, f: rev.map(([t, f]) => [t, f * m] as [number, number]), low: [[0, 500], [0.42, 2300], [0.5, 900], [0.98, 3000], [1.06, 1200], [1.6, 3900]], env: [[0, 0.001], [0.07, g], [1.35, g], [1.66, 0.001]], to: d });
    hiss(c, { at: 0.02, f: [[0, 900], [0.35, 2500]], q: 7, env: [[0, 0.001], [0.05, 0.36], [0.4, 0.001]], to: o });
  }],
  roar: [1.9, (c) => {
    const o = space(c, 1.3, 0.35), d = crush(c, 5, o), am = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(), form = c.createBiquadFilter(); am.gain.value = 0.55; lfo.type = 'sawtooth'; lfo.frequency.value = 27; lg.gain.value = 0.42; lfo.connect(lg).connect(am.gain); lfo.start(); lfo.stop(1.9); form.type = 'lowpass'; form.Q.value = 3; shape(form.frequency, 0, [[0, 240], [0.35, 1750], [1.6, 320]]); am.connect(form).connect(d);
    for (const x of [0, 9, -12]) tone(c, { type: 'sawtooth', detune: x, f: [[0, 62], [0.35, 104], [1.6, 44]], env: [[0, 0.001], [0.2, 0.34], [1, 0.3], [1.65, 0.001]], to: am }); hiss(c, { f: [[0, 320], [0.4, 1100], [1.5, 320]], q: 0.7, env: [[0, 0.001], [0.22, 0.9], [1, 0.55], [1.65, 0.001]], to: am });
  }],

  charge: [1.15, (c) => { const o = space(c, 0.7, 0.25); for (const [t, d] of [['sawtooth', -7], ['sawtooth', 7], ['square', 0]] as Array<[OscillatorType, number]>) tone(c, { type: t, detune: d, f: [[0, 90], [1.05, 720]], low: [[0, 260], [1.05, 5200]], q: 5, env: [[0, 0.001], [0.25, 0.05], [1, 0.17], [1.08, 0.001]], to: o }); hiss(c, { f: [[0, 500], [1.05, 8200]], q: 2.2, env: [[0, 0.001], [1, 0.3], [1.08, 0.001]], to: o }); }],
  blast: [1.4, (c) => { const o = space(c, 1, 0.3), d = crush(c, 3, o); thump(c, 0, 0.8, d, 300, 40, 0.7); tone(c, { type: 'sawtooth', f: [[0, 1500], [0.3, 110]], low: [[0, 7000], [0.4, 420]], env: [[0, 0.001], [0.004, 0.3], [0.42, 0.001]], to: d }); hiss(c, { kind: 'lowpass', f: [[0, 11000], [0.8, 320]], env: [[0, 0.6], [0.1, 0.4], [0.95, 0.001]], to: o }); }],
  boom: [2.2, (c) => { const o = space(c, 1.7, 0.45), d = crush(c, 3, o); thump(c, 0, 0.9, d, 190, 34, 1.3); tone(c, { type: 'sawtooth', f: [[0, 160], [0.7, 45]], low: [[0, 1500], [0.8, 220]], env: [[0, 0.001], [0.004, 0.3], [0.9, 0.001]], to: d }); hiss(c, { kind: 'lowpass', f: [[0, 6000], [0.2, 1500], [1.5, 160]], env: [[0, 0.85], [0.15, 0.5], [1.7, 0.001]], to: o }); for (let i = 0; i < 12; i++) hiss(c, { at: span(0.08, 0.95), f: span(600, 3000), q: 2.5, env: [[0, 0.14], [span(0.03, 0.09), 0.001]], pan: span(-0.7, 0.7), to: o }); }],
  smash: [1.7, (c) => { const o = space(c, 1, 0.26); hiss(c, { f: 3300, q: 0.6, env: [[0, 0.9], [0.05, 0.45], [0.4, 0.001]], to: o }); hiss(c, { f: 1300, q: 0.9, env: [[0, 0.7], [0.12, 0.001]], to: o }); for (let i = 0; i < 46; i++) { const at = 0.02 + rnd() ** 1.8 * 1.1; tone(c, { at, f: span(1500, 6200), env: [[0, 0.001], [0.001, 0.13 * (1.2 - at)], [span(0.03, 0.14), 0.001]], pan: span(-0.9, 0.9), to: o }); } }],
  sparkle: [1.6, (c) => { const o = space(c, 1.2, 0.4), scale = [84, 86, 88, 91, 93, 96, 98, 100, 103]; for (let i = 0; i < 13; i++) bell(c, i * 0.055 + span(0, 0.015), scale[Math.min(8, Math.floor(i * 0.7))] + (rnd() < 0.2 ? 12 : 0), 0.13, 0.55, o, span(-0.7, 0.7)); }],
  cheer: [1.9, (c) => { const o = space(c, 1, 0.35); crowd(c, 0, 1.75, 0.13, o); applause(c, 0.1, 1.5, 0.1, o); }],

  lead_girls: [1.1, (c) => { const o = space(c, 0.8, 0.26); hiss(c, { f: [[0, 700], [0.24, 6800]], q: 1.4, env: [[0, 0.001], [0.22, 0.42], [0.27, 0.001]], to: o }); for (const [at, ...n] of [[0.2, 79, 84], [0.33, 84, 88, 91]]) for (const x of n) { bell(c, at, x, 0.2, 0.6, o); tone(c, { at, type: 'sawtooth', f: midi(x - 12), low: 3400, env: [[0, 0.001], [0.01, 0.07], [0.32, 0.001]], to: o }); } clap(c, 0.33, 0.4, o); }],
  lead_boys: [1.1, (c) => { const o = space(c, 0.8, 0.24), d = crush(c, 2, o); hiss(c, { f: [[0, 260], [0.24, 2600]], q: 1.4, env: [[0, 0.001], [0.22, 0.6], [0.27, 0.001]], to: o }); brass(c, 0.2, [55, 60, 67], 0.13, 0.08, o); brass(c, 0.33, [60, 64, 67, 72], 0.5, 0.085, o); thump(c, 0.2, 0.5, d); thump(c, 0.33, 0.8, d, 230, 48, 0.4); }],
  alarm: [1.5, (c) => { const o = space(c, 0.7, 0.22); for (let i = 0; i < 3; i++) for (const [at, n] of [[0, 81], [0.2, 76]]) for (const x of [-7, 7]) tone(c, { at: i * 0.42 + at, type: 'square', detune: x, f: midi(n), low: 2900, env: [[0, 0.001], [0.01, 0.13], [0.17, 0.11], [0.2, 0.001]], to: o }); }],
  heart: [0.6, (c) => { const d = crush(c, 3, c.destination); for (const [at, g] of [[0, 0.95], [0.19, 0.6]]) { tone(c, { at, f: [[0, 150], [0.09, 66]], env: [[0, 0.001], [0.008, g * 0.7], [0.18, 0.001]], to: d }); tone(c, { at, type: 'triangle', f: [[0, 560], [0.07, 290]], env: [[0, 0.001], [0.006, g * 0.7], [0.13, 0.001]], to: d }); hiss(c, { at, f: 760, q: 0.9, env: [[0, 0.001], [0.006, g * 0.8], [0.08, 0.001]], to: d }); } }],
  tick: [0.13, (c) => { hiss(c, { f: 3400, q: 5, env: [[0, 0.7], [0.03, 0.001]] }); tone(c, { f: 1500, env: [[0, 0.001], [0.002, 0.26], [0.055, 0.001]] }); }],
  round: [1.9, (c) => { const o = space(c, 1.2, 0.3), d = crush(c, 2, o); hiss(c, { kind: 'highpass', f: [[0, 900], [0.55, 5200]], env: [[0, 0.001], [0.52, 0.55], [0.58, 0.001]], to: o }); thump(c, 0.55, 0.9, d, 230, 46, 0.55); brass(c, 0.55, [57, 64, 69, 76], 0.9, 0.06, o); hiss(c, { at: 0.55, kind: 'highpass', f: 5200, env: [[0, 0.32], [1, 0.001]], to: o }); }],
  count: [0.6, (c) => { const o = space(c, 0.5, 0.22), d = crush(c, 2, o); for (const x of [-6, 6]) tone(c, { type: 'square', detune: x, f: midi(69), low: [[0, 4200], [0.24, 700]], env: [[0, 0.001], [0.006, 0.17], [0.26, 0.001]], to: o }); thump(c, 0, 0.7, d); }],
  go: [2, (c) => { const o = space(c, 0.9, 0.3), d = crush(c, 2, o); brass(c, 0, [69, 73, 76, 81], 0.75, 0.05, o); thump(c, 0, 0.9, d, 240, 46, 0.5); hiss(c, { kind: 'highpass', f: 5200, env: [[0, 0.3], [0.9, 0.001]], to: o }); for (const at of [0.02, 0.24, 0.46]) ringBell(c, at, 0.2, at > 0.4 ? 1.3 : 0.5, o); }],
  win_girls: [6, (c) => {
    // светлая победа: колокольчики, арфа и хор
    const o = space(c, 1.9, 0.34), d = crush(c, 1.8, o); for (const [at, n, l] of [[0, [72, 76], 0.16], [0.17, [72, 76], 0.16], [0.34, [72, 76, 79], 0.3], [0.68, [77, 81, 84], 0.42], [1.1, [79, 83, 86], 0.42], [1.55, [76, 79, 84, 88], 2.2]] as Array<[number, number[], number]>) { brass(c, at, n, l, 0.034, o); for (const x of n) bell(c, at, x + 12, 0.1, Math.max(0.4, l * 0.7), o); }
    for (const at of [0, 0.34, 0.68, 1.1, 1.55]) { thump(c, at, 0.55, d); clap(c, at, 0.25, o); } choir(c, 1.5, [72, 76, 79, 84], 2.7, 0.07, o); [84, 86, 88, 91, 93, 96, 98, 100, 103, 105, 108].forEach((n, i) => pluck(c, 1.62 + i * 0.07, n, 0.14, 1, o, i / 5 - 1)); hiss(c, { at: 1.55, kind: 'highpass', f: 5200, env: [[0, 0.3], [1.8, 0.001]], to: o });
    applause(c, 1.4, 4.2, 0.17, o); crowd(c, 1.4, 3.4, 0.1, o);
  }],
  win_boys: [6, (c) => {
    // тяжёлая победа: медь, барабаны и гитарный аккорд
    const o = space(c, 1.9, 0.32), d = crush(c, 2.4, o), amp = crush(c, 9, o); for (const [at, n, l] of [[0, [57, 64, 69], 0.2], [0.2, [57, 64, 69], 0.2], [0.4, [57, 64, 69], 0.2], [0.6, [62, 69, 74, 78], 0.5], [1.12, [64, 71, 76, 80], 0.5], [1.64, [57, 69, 73, 76, 81], 2.4]] as Array<[number, number[], number]>) brass(c, at, n, l, 0.038, o);
    for (const at of [0, 0.2, 0.4, 0.6, 0.86, 1.12, 1.38, 1.51, 1.64]) thump(c, at, at === 1.64 ? 1 : 0.6, d, at > 1.3 && at < 1.6 ? 330 : 220, 50, 0.4); for (const n of [45, 52, 57]) for (const x of [-6, 6]) tone(c, { at: 1.64, type: 'sawtooth', detune: x, f: midi(n), low: [[0, 3200], [2.2, 700]], env: [[0, 0.001], [0.01, 0.07], [1.4, 0.05], [2.5, 0.001]], to: amp });
    hiss(c, { at: 1.64, kind: 'highpass', f: 4600, env: [[0, 0.36], [1.9, 0.001]], to: o }); applause(c, 1.5, 4.1, 0.17, o); crowd(c, 1.5, 3.3, 0.13, o);
  }],
  draw: [2.2, (c) => { const o = space(c, 1.2, 0.35); brass(c, 0, [60, 64, 67], 0.42, 0.045, o); brass(c, 0.46, [60, 65, 69], 0.42, 0.045, o); brass(c, 0.92, [60, 64, 67, 72], 1, 0.045, o); }],
};

// ——— музыка ———

const BEAT = 60 / BPM, BARS = 16, SONG = LOOPS.music.length;
const CHORDS = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67], [57, 60, 64, 67], [53, 57, 60, 64], [50, 57, 60, 65], [52, 56, 59, 64], [53, 57, 60, 65], [55, 59, 62, 67], [57, 60, 64, 69], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67], [48, 55, 60, 64], [52, 56, 59, 64]];
const ROOTS = [33, 29, 36, 31, 33, 29, 38, 28, 29, 31, 33, 33, 29, 31, 36, 28];
/** Мелодия второй половины, по восемь долей в такте. 0 — пауза */
const TUNE = [[69, 0, 72, 0, 77, 76, 72, 0], [74, 0, 71, 0, 79, 77, 74, 0], [76, 0, 72, 0, 81, 79, 76, 72], [76, 74, 72, 0, 69, 0, 0, 0], [69, 0, 72, 0, 77, 76, 72, 0], [74, 0, 71, 0, 79, 81, 79, 0], [79, 0, 76, 0, 72, 0, 76, 0], [71, 0, 76, 0, 80, 0, 83, 0]];
/** Записывает два круга: во втором уже звучат хвосты первого, поэтому кусок из него зацикливается без стыка */
const twice = (length: number, draw: (t0: number) => void) => { for (let i = 0; i < 2; i++) draw(i * length); };

export const LOOP_RECIPES: Record<LoopName, (c: Ctx) => void> = {
  music: (c) => {
    const bus = c.createGain(), duck = c.createGain(), o = space(c, 1.4, 0.2), drums = c.createGain(); bus.gain.value = 1; duck.connect(bus).connect(o); drums.gain.value = 0.85; drums.connect(c.destination);
    twice(SONG, (start) => {
      for (let bar = 0; bar < BARS; bar++) {
        const t0 = start + bar * 4 * BEAT, ch = CHORDS[bar], second = bar >= 8, last = bar % 8 === 7;
        if (bar % 8 === 0) hiss(c, { at: t0, kind: 'highpass', f: 4800, env: [[0, 0.26], [1.6, 0.001]], to: drums }); if (last) hiss(c, { at: t0, f: [[0, 600], [4 * BEAT, 7800]], q: 1.4, env: [[0, 0.001], [3.8 * BEAT, 0.16], [4 * BEAT, 0.001]], to: drums });
        for (let b = 0; b < 4; b++) {
          const t = t0 + b * BEAT; tone(c, { at: t, f: [[0, 190], [0.09, 54]], env: [[0, 0.001], [0.003, 0.5], [0.22, 0.001]], to: drums }); hiss(c, { at: t, f: 1800, q: 1, env: [[0, 0.16], [0.012, 0.001]], to: drums }); hiss(c, { at: t + BEAT / 2, kind: 'highpass', f: 8200, env: [[0, 0.13], [0.055, 0.001]], to: drums });
          if (b % 2) { hiss(c, { at: t, f: 1900, q: 0.8, env: [[0, 0.34], [0.13, 0.001]], to: drums }); hiss(c, { at: t + 0.012, f: 2700, q: 0.8, env: [[0, 0.15], [0.09, 0.001]], to: drums, pan: 0.3 }); }
          duck.gain.setValueAtTime(0.35, t); duck.gain.linearRampToValueAtTime(1, t + BEAT * 0.62);
        }
        if (last) for (let i = 0; i < 8; i++) hiss(c, { at: t0 + 2 * BEAT + (i * BEAT) / 4, f: 1700 + i * 90, q: 0.9, env: [[0, 0.1 + i * 0.03], [0.07, 0.001]], to: drums, pan: i % 2 ? 0.2 : -0.2 });
        for (let e = 0; e < 8; e++) if (e % 2 || e === 6 || second) tone(c, { at: t0 + (e * BEAT) / 2, type: 'sawtooth', f: midi(ROOTS[bar] + (e === 7 || (second && e % 4 === 2) ? 12 : 0)), low: [[0, 1500], [0.2, 260]], q: 3, env: [[0, 0.001], [0.006, 0.34], [BEAT * 0.44, 0.001]], to: duck });
        for (const n of ch) for (const d of [-11, 10]) tone(c, { at: t0, type: 'sawtooth', detune: d, f: midi(n), low: second ? 1700 : 1300, env: [[0, 0.001], [0.12, 0.026], [4 * BEAT - 0.1, 0.022], [4 * BEAT + 0.12, 0.001]], pan: d / 16, to: duck });
        const arp = [0, 2, 1, 3, 2, 0, 3, 1, 2, 3, 0, 2, 1, 3, 2, 3]; for (let s = 0; s < 16; s++) if (s % 4 !== 3 || bar % 4 === 3) tone(c, { at: t0 + (s * BEAT) / 4, type: 'triangle', f: midi(ch[arp[(s + bar * 3) % 16]] + 12 + (s % 8 === 6 ? 12 : 0)), env: [[0, 0.001], [0.004, second ? 0.055 : 0.11], [0.17, 0.001]], pan: s % 2 ? 0.45 : -0.45, to: duck });
        if (second) TUNE[bar - 8].forEach((n, i) => { if (!n) return; const at = t0 + (i * BEAT) / 2; for (const x of [-7, 7]) tone(c, { at, type: 'square', detune: x, f: midi(n), low: [[0, 4200], [0.3, 1300]], env: [[0, 0.001], [0.005, 0.062], [0.12, 0.04], [0.34, 0.001]], pan: x / 24, to: duck }); bell(c, at, n + 12, 0.03, 0.35, duck, 0.3); });
      }
    });
  },
  // второй слой включается, когда стена у края: те же такты, но плотнее и тревожнее
  music_hot: (c) => {
    const o = space(c, 0.9, 0.16), drums = c.createGain(); drums.connect(c.destination);
    twice(SONG, (start) => {
      for (let bar = 0; bar < BARS; bar++) {
        const t0 = start + bar * 4 * BEAT, ch = CHORDS[bar];
        for (let s = 0; s < 16; s++) { const at = t0 + (s * BEAT) / 4; hiss(c, { at, kind: 'highpass', f: 9000, env: [[0, s % 4 === 2 ? 0.16 : 0.09], [0.035, 0.001]], pan: s % 2 ? 0.3 : -0.3, to: drums }); tone(c, { at, type: 'sawtooth', f: midi(ch[[0, 3, 2, 3][s % 4]] + 12), low: [[0, 900 + 160 * (bar % 8) + s * 60], [0.1, 500]], q: 6, env: [[0, 0.001], [0.004, 0.13], [0.1, 0.001]], pan: s % 2 ? -0.35 : 0.35, to: o }); }
        for (let b = 0; b < 4; b++) { clap(c, t0 + b * BEAT, 0.16, drums, 0.1); tone(c, { at: t0 + (b + 0.5) * BEAT, type: 'square', f: midi(ROOTS[bar] + 24), low: 900, env: [[0, 0.001], [0.004, 0.12], [0.12, 0.001]], to: o }); }
      }
    });
  },
  // стена скребёт по полу. Скрежет собран из повторяющихся зёрен, поэтому круг замкнут
  grind: (c) => {
    const L = LOOPS.grind.length, d = crush(c, 2.5, c.destination), n = 66, grains = Array.from({ length: n }, (_, i) => ({ at: (i / n) * L + span(0, 0.02), f: span(300, 900), h: span(1500, 3400), g: span(0.35, 1), pan: span(-0.35, 0.35) }));
    twice(L, (start) => { for (const g of grains) { hiss(c, { at: start + g.at, f: g.f, q: 1.4, env: [[0, 0.001], [0.02, 0.5 * g.g], [0.12, 0.001]], pan: g.pan, to: d }); hiss(c, { at: start + g.at, f: g.h, q: 5, env: [[0, 0.001], [0.008, 0.26 * g.g], [0.06, 0.001]], pan: -g.pan, to: d }); tone(c, { at: start + g.at, type: 'sawtooth', f: [[0, 95 + g.f * 0.05], [0.09, 70]], low: 620, env: [[0, 0.001], [0.012, 0.26 * g.g], [0.11, 0.001]], to: d }); } });
  },
};
