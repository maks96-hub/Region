// Карта погоды: тепло разливается между городами, белая линия отмечает ноль, поверх летит ветер.
import land from '../data/land.txt?raw'
import { anchors, cities, type City } from '../data/cities'
import { MAP_H, MAP_W, project } from './geo'
import { clamp, lerp } from './temp'

/** Средняя температура города, месяц может быть дробным: между числами плавный переход */
export function tempIn(c: City, m: number) {
  const a = Math.floor(m)
  return lerp(c.t[a % 12], c.t[(a + 1) % 12], m - a)
}

// Холод и жара расходятся от нейтрального нуля
const SCALE: [number, [number, number, number]][] = [
  [-32, [16, 40, 120]], [-18, [28, 84, 205]], [-8, [92, 153, 236]], [0, [226, 229, 231]],
  [9, [246, 205, 140]], [18, [246, 150, 62]], [27, [228, 78, 38]], [37, [150, 24, 34]],
]
function color(t: number): [number, number, number] {
  const v = clamp(t, SCALE[0][0], SCALE[SCALE.length - 1][0])
  let i = 0
  while (i < SCALE.length - 2 && v > SCALE[i + 1][0]) i++
  const [a, ca] = SCALE[i]
  const [b, cb] = SCALE[i + 1]
  const k = (v - a) / (b - a)
  return [lerp(ca[0], cb[0], k), lerp(ca[1], cb[1], k), lerp(ca[2], cb[2], k)]
}

const GX = 160
const GY = 90
const STEP = MAP_W / (GX - 1)

// Вес каждой точки в каждой клетке считается один раз
const nodes = [
  ...cities.map((c) => ({ soft: 44, at: project(c.lat, c.lon), t: (m: number) => tempIn(c, m) })),
  ...anchors.map(([lat, lon, jan, jul]) => ({ soft: 170, at: project(lat, lon), t: (m: number) => (jan + jul) / 2 + ((jan - jul) / 2) * Math.cos((m * Math.PI) / 6) })),
]
let weights: Float32Array | null = null
const weigh = () => {
  if (weights) return weights
  const w = new Float32Array(GX * GY * nodes.length)
  for (let y = 0, o = 0; y < GY; y++)
    for (let x = 0; x < GX; x++, o += nodes.length) {
      let sum = 0
      nodes.forEach(({ at, soft }, n) => {
        const d = Math.hypot(x * STEP - at[0], y * STEP - at[1]) + soft
        sum += w[o + n] = 1 / d ** 2.7
      })
      for (let n = 0; n < nodes.length; n++) w[o + n] /= sum
    }
  return (weights = w)
}

export type WeatherMapView = { month: (m: number) => void; active: (on: boolean) => void; at: (x: number, y: number) => number | undefined; stop: () => void }

export function startMap(heat: HTMLCanvasElement, wind: HTMLCanvasElement, first: number, calm: boolean): WeatherMapView {
  const g = heat.getContext('2d')!
  const v = wind.getContext('2d')!
  const coast = new Path2D(land)
  const w = weigh()
  const field = new Float32Array(GX * GY)
  const small = document.createElement('canvas')
  small.width = GX
  small.height = GY
  const sg = small.getContext('2d')!
  const px = sg.createImageData(GX, GY)

  let now = first
  let goal = first
  let on = true
  let k = 1
  let raf = 0
  let last = performance.now()

  const fill = () => {
    const m = ((now % 12) + 12) % 12
    const t = nodes.map((n) => n.t(m))
    for (let i = 0, o = 0; i < field.length; i++) {
      let s = 0
      for (let n = 0; n < t.length; n++) s += w[o++] * t[n]
      field[i] = s
      const [r, gr, b] = color(s)
      px.data[i * 4] = r
      px.data[i * 4 + 1] = gr
      px.data[i * 4 + 2] = b
      px.data[i * 4 + 3] = 255
    }
    sg.putImageData(px, 0, 0)
  }

  // Линия одинаковой температуры: обходим клетки и соединяем точки пересечения
  const line = (level: number) => {
    const p = new Path2D()
    const cut = (a: number, b: number) => (level - a) / (b - a)
    for (let y = 0; y < GY - 1; y++)
      for (let x = 0; x < GX - 1; x++) {
        const i = y * GX + x
        const a = field[i], b = field[i + 1], c = field[i + GX + 1], d = field[i + GX]
        const e: [number, number][] = []
        if (a < level !== b < level) e.push([x + cut(a, b), y])
        if (b < level !== c < level) e.push([x + 1, y + cut(b, c)])
        if (d < level !== c < level) e.push([x + cut(d, c), y + 1])
        if (a < level !== d < level) e.push([x, y + cut(a, d)])
        for (let j = 0; j + 1 < e.length; j += 2) {
          p.moveTo(e[j][0] * STEP, e[j][1] * STEP)
          p.lineTo(e[j + 1][0] * STEP, e[j + 1][1] * STEP)
        }
      }
    return p
  }

  const paint = () => {
    fill()
    g.setTransform(k, 0, 0, k, 0, 0)
    g.imageSmoothingQuality = 'high'
    g.fillStyle = '#0b1a2b'
    g.fillRect(0, 0, MAP_W, MAP_H)
    // над морем то же тепло, но еле заметно
    g.globalAlpha = 0.2
    g.drawImage(small, -STEP / 2, -STEP / 2, MAP_W + STEP, MAP_H + STEP)
    g.globalAlpha = 1
    g.strokeStyle = 'rgb(255 255 255 / 0.07)'
    g.lineWidth = 1
    g.beginPath()
    for (let lat = 10; lat <= 80; lat += 10) for (let lon = -30; lon <= 150; lon += 2) g[lon === -30 ? 'moveTo' : 'lineTo'](...project(lat, lon))
    for (let lon = -30; lon <= 150; lon += 10) for (let lat = 10; lat <= 80; lat += 5) g[lat === 10 ? 'moveTo' : 'lineTo'](...project(lat, lon))
    g.stroke()
    // суша чуть приподнята над водой
    g.save()
    g.shadowColor = 'rgb(2 8 16 / 0.75)'
    g.shadowBlur = 34 * k
    g.shadowOffsetY = 16 * k
    g.fillStyle = '#0b1a2b'
    g.fill(coast)
    g.restore()
    g.save()
    g.clip(coast)
    g.drawImage(small, -STEP / 2, -STEP / 2, MAP_W + STEP, MAP_H + STEP)
    g.lineJoin = 'round'
    g.strokeStyle = 'rgb(255 255 255 / 0.3)'
    g.lineWidth = 1
    for (let t = -30; t <= 35; t += 5) if (t) g.stroke(line(t))
    g.strokeStyle = 'rgb(255 255 255 / 0.95)'
    g.lineWidth = 3.2
    g.stroke(line(0))
    g.restore()
    g.strokeStyle = 'rgb(255 255 255 / 0.55)'
    g.lineWidth = 1
    g.stroke(coast)
  }

  const sample = (x: number, y: number) => {
    const i = clamp(Math.floor(x / STEP), 0, GX - 2)
    const j = clamp(Math.floor(y / STEP), 0, GY - 2)
    const o = j * GX + i
    const fx = clamp(x / STEP - i, 0, 1)
    const fy = clamp(y / STEP - j, 0, 1)
    return lerp(lerp(field[o], field[o + 1], fx), lerp(field[o + GX], field[o + GX + 1], fx), fy)
  }

  // Ветер идёт вдоль линий температуры, быстрее там, где перепад сильнее
  const N = 420
  const bits = Float32Array.from({ length: N * 3 }, (_, i) => (i % 3 === 0 ? Math.random() * MAP_W : i % 3 === 1 ? Math.random() * MAP_H : Math.random() * 4))
  const blow = (dt: number) => {
    v.setTransform(1, 0, 0, 1, 0, 0)
    v.globalCompositeOperation = 'destination-out'
    v.fillStyle = `rgb(0 0 0 / ${Math.min(0.3, dt * 2.6)})`
    v.fillRect(0, 0, wind.width, wind.height)
    v.globalCompositeOperation = 'source-over'
    const s = wind.width / MAP_W
    v.setTransform(s, 0, 0, s, 0, 0)
    v.strokeStyle = 'rgb(255 255 255 / 0.5)'
    v.lineWidth = 1.5
    v.beginPath()
    for (let i = 0; i < bits.length; i += 3) {
      const x = bits[i]
      const y = bits[i + 1]
      const c = sample(x, y)
      const gx = sample(x + 24, y) - c
      const gy = sample(x, y + 24) - c
      const u = gy * 60 + 34 + 26 * Math.sin(y * 0.011 + now)
      const q = -gx * 60 + 30 * Math.sin(x * 0.008 + y * 0.004 + now * 2)
      const nx = x + u * dt * 1.5
      const ny = y + q * dt * 1.5
      v.moveTo(x, y)
      v.lineTo(nx, ny)
      bits[i] = nx
      bits[i + 1] = ny
      bits[i + 2] -= dt
      if (bits[i + 2] < 0 || nx < 0 || nx > MAP_W || ny < 0 || ny > MAP_H) {
        bits[i] = Math.random() * MAP_W
        bits[i + 1] = Math.random() * MAP_H
        bits[i + 2] = 1.5 + Math.random() * 3.5
      }
    }
    v.stroke()
  }

  const size = () => {
    const b = heat.clientWidth
    if (!b) return
    const s = Math.min(devicePixelRatio * b, 2200)
    heat.width = Math.round(s)
    heat.height = Math.round((s * MAP_H) / MAP_W)
    wind.width = Math.min(1400, heat.width)
    wind.height = Math.round((wind.width * MAP_H) / MAP_W)
    k = heat.width / MAP_W
    paint()
  }
  const ro = new ResizeObserver(size)
  ro.observe(heat)

  const loop = (time: number) => {
    raf = requestAnimationFrame(loop)
    const dt = Math.min(0.05, (time - last) / 1000)
    last = time
    if (!on || document.hidden) return
    if (now !== goal) {
      now = calm || Math.abs(goal - now) < 0.004 ? goal : now + (goal - now) * (1 - Math.exp(-dt * 4.2))
      paint()
      if (now === goal) now = goal = ((goal % 12) + 12) % 12
    }
    if (!calm) blow(dt)
  }
  raf = requestAnimationFrame(loop)

  return {
    month: (m) => {
      // всегда идём короткой дорогой: с декабря на январь вперёд, а не назад через лето
      goal = now + ((((m - now + 6) % 12) + 12) % 12) - 6
    },
    active: (x) => { on = x },
    at: (x, y) => (field[0] || field[GX] ? sample(x * MAP_W, y * MAP_H) : undefined),
    stop: () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    },
  }
}
