// Карта: широта и долгота -> точка на полотне 1600 x 900.
// Равноугольная коническая проекция, числа те же, с которыми нарисована суша в data/land.txt
export const MAP_W = 1600
export const MAP_H = 900
const R = Math.PI / 180
const N = 0.7433304754330777
const F = 1.7903342011862566
const K = 992.6430902620842
const X0 = 855.945749810469
const Y0 = 1300.4947693441

export function project(lat: number, lon: number): [number, number] {
  const r = F / Math.tan((Math.PI / 2 + lat * R) / 2) ** N
  const a = (lon - 58) * R * N
  return [X0 + K * r * Math.sin(a), Y0 - K * (F - r * Math.cos(a))]
}
