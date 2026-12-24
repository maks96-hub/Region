/** Та же проекция, что и в scripts/make_land.mjs */
export function project([lon, lat]: [number, number]): [number, number] {
  const f = (lat * Math.PI) / 180
  return [((lon + 180) / 360) * 1000, 500 - (Math.log(Math.tan(Math.PI / 4 + f / 2)) * 1000) / (2 * Math.PI)]
}

/** Плавная линия через точки (Катмулл — Ром, переведённый в кубические Безье) */
export function smoothPath(p: [number, number][]) {
  let d = `M${p[0]![0].toFixed(2)} ${p[0]![1].toFixed(2)}`
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)]!, b = p[i]!, c = p[i + 1]!, e = p[Math.min(p.length - 1, i + 2)]!
    const k = 0.16
    d += `C${(b[0] + (c[0] - a[0]) * k).toFixed(2)} ${(b[1] + (c[1] - a[1]) * k).toFixed(2)} ${(c[0] - (e[0] - b[0]) * k).toFixed(2)} ${(c[1] - (e[1] - b[1]) * k).toFixed(2)} ${c[0].toFixed(2)} ${c[1].toFixed(2)}`
  }
  return d
}

/** Кадр карты: весь маршрут с полями в нужных пропорциях */
export function frame(p: [number, number][], ratio: number) {
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1])
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
  const pad = Math.max(x1 - x0, y1 - y0) * 0.16 + 3
  x0 -= pad; x1 += pad; y0 -= pad; y1 += pad
  let w = x1 - x0, h = y1 - y0
  if (w / h < ratio) { const n = h * ratio; x0 -= (n - w) / 2; w = n } else { const n = w / ratio; y0 -= (n - h) / 2; h = n }
  /* выше 78° северной широты карта Меркатора бесполезна, поэтому кадр туда не поднимается */
  return { x: x0, y: Math.max(y0, 142), w, h }
}
