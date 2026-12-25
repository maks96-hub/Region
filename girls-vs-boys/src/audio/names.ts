/**
 * Список звуков игры. Сами файлы лежат в public/sounds: эффекты и музыку собирает tools/sounds/render.mjs по рецептам
 * из tools/sounds/recipes.ts, голос диктора — tools/sounds/voice.py. Чужих записей нет, поэтому на эфире нет вопросов об авторских правах.
 */
interface Spec {
  /** Громкость относительно остальных: до неё файл доводится при сборке */
  peak: number;
  /** Чаще этого (секунд) звук не повторяется: поток подарков не должен превращаться в шум */
  gap?: number;
  /** Чуть разная высота при каждом повторе */
  vary?: boolean;
}
export const EFFECTS = {
  // подарки: у каждой команды свой удар, у каждого дорогого подарка свой голос
  ting: { peak: 0.55, gap: 0.07 }, bonk: { peak: 0.62, gap: 0.07 }, pop: { peak: 0.5, gap: 0.07, vary: true }, hit: { peak: 0.8, gap: 0.09, vary: true }, whoosh: { peak: 0.4, gap: 0.12, vary: true },
  harp: { peak: 0.6, gap: 0.5 }, chain: { peak: 0.6, gap: 0.5 }, crown: { peak: 0.7 }, hearts: { peak: 0.75 }, swan: { peak: 0.7 }, warp: { peak: 0.75 }, arcade: { peak: 0.6 }, scratch: { peak: 0.75 }, cash: { peak: 0.5, gap: 0.1 }, engine: { peak: 0.55 }, roar: { peak: 0.75 },
  charge: { peak: 0.5, gap: 0.4 }, blast: { peak: 0.95 }, boom: { peak: 0.95 }, smash: { peak: 0.8 }, sparkle: { peak: 0.42, gap: 0.3 }, cheer: { peak: 0.55, gap: 0.8 },
  // ход раунда
  lead_girls: { peak: 0.7, gap: 1.2 }, lead_boys: { peak: 0.7, gap: 1.2 }, alarm: { peak: 0.6, gap: 4 }, heart: { peak: 0.85 }, tick: { peak: 0.4 }, round: { peak: 0.7 }, count: { peak: 0.7 }, go: { peak: 0.85 }, win_girls: { peak: 0.9 }, win_boys: { peak: 0.9 }, draw: { peak: 0.6 },
} satisfies Record<string, Spec>;
export type SoundName = keyof typeof EFFECTS;
export const spec = (n: SoundName): Spec => EFFECTS[n];

/** Бесконечные звуки. В файле чуть больше одного круга: играет кусок длиной ровно в круг, поэтому стыка не слышно */
export const BPM = 126, LOOP_FROM = 0.2, LOOP_EXTRA = 0.5;
export const LOOPS = { music: { length: (64 * 60) / BPM, peak: 0.9 }, music_hot: { length: (64 * 60) / BPM, peak: 0.7 }, grind: { length: 3, peak: 0.8 } } as const;
export type LoopName = keyof typeof LOOPS;

/** Реплики диктора. Чем больше число, тем важнее: важная перебивает остальные */
export const VOICE = { intro: 2, next: 2, n3: 3, n2: 3, n1: 3, go: 3, girls_lead: 1, boys_lead: 1, girls_push: 2, boys_push: 2, legend: 2, overtime: 3, girls_win: 4, boys_win: 4, draw: 4 } as const;
export type VoiceLine = keyof typeof VOICE;
export const soundUrl = (n: SoundName | LoopName) => `sounds/${n}.mp3`;
export const voiceUrl = (n: VoiceLine) => `sounds/voice_${n}.mp3`;
