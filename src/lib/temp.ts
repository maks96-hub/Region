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

// Цвет воздуха: от мороза к жаре
const AIR: [number, string][] = [
  [-20, '#86ade0'],
  [-9, '#a3c1e4'],
  [-1, '#bfd0df'],
  [6, '#cdd5cf'],
  [12, '#e2d7b6'],
  [18, '#f3cc88'],
  [25, '#fab067'],
  [35, '#fb8050'],
]
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))

export function air(t: number): [number, number, number] {
  const v = clamp(t, T_MIN, T_MAX)
  let i = 0
  while (i < AIR.length - 2 && v > AIR[i + 1][0]) i++
  const [t0, c0] = AIR[i]
  const [t1, c1] = AIR[i + 1]
  const k = (v - t0) / (t1 - t0)
  const a = rgb(c0)
  const b = rgb(c1)
  return [0, 1, 2].map((n) => Math.round(lerp(a[n], b[n], k))) as [number, number, number]
}
export const airCss = (t: number) => `rgb(${air(t).join(' ')})`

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
