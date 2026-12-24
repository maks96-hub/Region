// Готовит контур суши для карты трекинга (данные Natural Earth) в проекции Меркатора, поле 1000 × 1000
import { readFileSync, writeFileSync } from 'node:fs'
import { feature } from 'topojson-client'
const topo = JSON.parse(readFileSync(new URL('../node_modules/world-atlas/land-50m.json', import.meta.url)))
const geo = feature(topo, topo.objects.land)
const project = ([lon, lat]) => {
  const f = (Math.max(-60, Math.min(82, lat)) * Math.PI) / 180
  return [((lon + 180) / 360) * 1000, 500 - (Math.log(Math.tan(Math.PI / 4 + f / 2)) * 1000) / (2 * Math.PI)]
}
// упрощаем: точки ближе 1.1 единицы к предыдущей не нужны, крошечные острова тоже
const parts = []
for (const f of geo.features ?? [geo]) {
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates
  for (const poly of polys) for (const ring of poly) {
    const pts = []
    // контур, пересекающий 180-й меридиан, продолжается за край карты, а не перепрыгивает через неё
    let turn = 0, last = null
    for (const c of ring) {
      const p = project(c), q = pts.at(-1)
      if (last !== null && Math.abs(p[0] - last) > 500) turn += p[0] > last ? -1000 : 1000
      last = p[0]
      p[0] += turn
      if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.1) pts.push(p)
    }
    const mid = pts.reduce((a, p) => a + p[0], 0) / pts.length
    for (const p of pts) p[0] += mid < 0 ? 1000 : mid > 1000 ? -1000 : 0
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
    if (pts.length < 4 || (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) < 5) continue
    parts.push('M' + pts.map((p) => p.map((n) => +n.toFixed(1)).join(' ')).join('L') + 'Z')
  }
}
const d = parts.join('')
writeFileSync(new URL('../src/data/land.ts', import.meta.url), `// Файл создан скриптом scripts/make_land.mjs\nexport const land =\n  '${d}'\n`)
console.log(parts.length, 'контуров,', (d.length / 1024).toFixed(0), 'КБ')
