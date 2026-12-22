import { looks } from '../data/catalog'

export const T_MIN = -20
export const T_MAX = 35

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** «−16°», «+24°», «0°» с настоящим минусом */
export const deg = (t: number) => {
  const r = Math.round(t)
  return `${r < 0 ? '\u2212' : r > 0 ? '+' : ''}${Math.abs(r)}°`
}

/** Чем холоднее, тем толще и шире буквы - как сама одежда */
export function thickness(t: number) {
  const k = 1 - (clamp(t, T_MIN, T_MAX) - T_MIN) / (T_MAX - T_MIN)
  return { wght: Math.round(lerp(230, 1000, k)), wdth: Math.round(lerp(70, 151, k)) }
}

/** Температура -> дробный номер фото в кольце */
export function lookIndex(t: number) {
  if (t <= looks[0].t) return 0
  for (let i = 0; i < looks.length - 1; i++) {
    if (t <= looks[i + 1].t) return i + (t - looks[i].t) / (looks[i + 1].t - looks[i].t)
  }
  return looks.length - 1
}
export function tempAt(index: number) {
  const i = clamp(index, 0, looks.length - 1)
  const a = Math.floor(i)
  const b = Math.min(a + 1, looks.length - 1)
  return lerp(looks[a].t, looks[b].t, i - a)
}
