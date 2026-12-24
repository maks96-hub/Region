/**
 * Draws the route maps.
 *
 *   node scripts/build-maps.ts [slug ...]
 *
 * For every itinerary the script finds a track over water between the ports (A* on a raster of
 * the coastline that prefers to stay offshore), smooths it, measures it in nautical miles and
 * writes one small JSON file to public/maps. The website needs no map library.
 *
 * All files share one Mercator plane: 100 units are one degree of longitude.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
import { feature } from 'topojson-client'
import type { Topology } from 'topojson-specification'
import { ITINERARIES } from '../src/data/itineraries.ts'
import { PORTS } from '../src/data/ports.ts'

type P = [number, number]
const UNITS = 100
const x = (lon: number) => (lon + 180) * UNITS
const y = (lat: number) => 9000 * 2 - (180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * UNITS
type Ring = { pts: P[]; box: [number, number, number, number] }
/** Coastline rings on the map plane. */
const load = (n: string): Ring[] => {
  const t = JSON.parse(readFileSync(new URL(`../node_modules/world-atlas/${n}.json`, import.meta.url), 'utf8')) as Topology
  const shape = feature(t, t.objects.land!) as unknown as { features: { geometry: { coordinates: P[][][] } }[] }
  const rings = shape.features.flatMap((f) => f.geometry.coordinates).filter((poly) => poly[0]!.some((p) => p[1] > -60)).flat()
  return rings.flatMap((ring) => {
    // Rings that cross the date line are unrolled and drawn on both edges of the map.
    let shift = 0
    const flat = ring.map((p, i): P => { if (i) { const step = p[0] - ring[i - 1]![0]; if (step > 180) shift -= 360; else if (step < -180) shift += 360 } return [p[0] + shift, Math.min(84, p[1])] })
    const lons = flat.map((p) => p[0]), copies = [0, ...(Math.min(...lons) < -180.01 ? [360] : []), ...(Math.max(...lons) > 180.01 ? [-360] : [])]
    return copies.map((c): Ring => {
      const pts = flat.map(([lo, la]): P => [x(lo + c), y(la)]), px = pts.map((p) => p[0]), py = pts.map((p) => p[1])
      return { pts, box: [Math.min(...px), Math.min(...py), Math.max(...px), Math.max(...py)] }
    })
  })
}
const land10 = load('land-10m')
const lat = (yy: number) => ((2 * Math.atan(Math.exp(((18000 - yy) / UNITS) * (Math.PI / 180))) - Math.PI / 2) * 180) / Math.PI
const xy = ([lon, la]: P): P => [x(lon), y(la)]

/** Sutherland-Hodgman against the four sides of a box. */
function clip(pts: P[], box: [number, number, number, number]): P[] {
  let out = pts
  for (const side of [0, 1, 2, 3] as const) {
    const axis = (side % 2) as 0 | 1, limit = box[side], keeps = (p: P) => (side < 2 ? p[axis] >= limit : p[axis] <= limit)
    const from = out; out = []
    for (let i = 0; i < from.length; i++) {
      const a = from[(i + from.length - 1) % from.length]!, b = from[i]!
      if (keeps(a) !== keeps(b)) { const t = (limit - a[axis]) / (b[axis] - a[axis]); out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]) }
      if (keeps(b)) out.push(b)
    }
  }
  return out
}

/** Land inside a box as an SVG path, with points closer than `gap` left out. */
function landPath(shape: Ring[], box: [number, number, number, number], gap: number, digits = 1): string {
  const f = 10 ** digits
  const r = (n: number) => Math.round(n * f) / f
  let out = ''
  for (const ring of shape) {
    if (ring.box[0] > box[2] || ring.box[2] < box[0] || ring.box[1] > box[3] || ring.box[3] < box[1]) continue
    const pts = clip(ring.pts, box)
    const keep: P[] = []
    for (const p of pts) { const l = keep.at(-1); if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) >= gap) keep.push(p) }
    if (keep.length < 3) continue
    let area = 0
    for (let i = 0; i < keep.length; i++) { const a = keep[i]!, b = keep[(i + 1) % keep.length]!; area += a[0] * b[1] - b[0] * a[1] }
    if (Math.abs(area) < gap * gap * 3) continue
    let px = r(keep[0]![0]), py = r(keep[0]![1])
    out += `M${px} ${py}l`
    out += keep.slice(1).map((p) => { const nx = r(p[0]), ny = r(p[1]); const s = `${r(nx - px)} ${r(ny - py)}`; px = nx; py = ny; return s }).join(' ') + 'z'
  }
  return out
}

/** Distance to land in pixels (two-pass chamfer). */
function distance(mask: Uint8Array, w: number, h: number): Float32Array {
  const d = new Float32Array(w * h)
  for (let i = 0; i < d.length; i++) d[i] = mask[i] ? 0 : 1e6
  const D = Math.SQRT2
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i; let v = d[k]!; if (i) v = Math.min(v, d[k - 1]! + 1); if (j) { v = Math.min(v, d[k - w]! + 1); if (i) v = Math.min(v, d[k - w - 1]! + D); if (i < w - 1) v = Math.min(v, d[k - w + 1]! + D) } d[k] = v }
  for (let j = h - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--) { const k = j * w + i; let v = d[k]!; if (i < w - 1) v = Math.min(v, d[k + 1]! + 1); if (j < h - 1) { v = Math.min(v, d[k + w]! + 1); if (i < w - 1) v = Math.min(v, d[k + w + 1]! + D); if (i) v = Math.min(v, d[k + w - 1]! + D) } d[k] = v }
  return d
}

function search(cost: Float32Array, w: number, h: number, from: number, to: number): number[] {
  const g = new Float32Array(w * h).fill(Infinity), prev = new Int32Array(w * h).fill(-1), done = new Uint8Array(w * h)
  const tx = to % w, ty = (to / w) | 0
  const heap: number[] = [], key: number[] = []
  const push = (n: number, k: number) => { let i = heap.push(n) - 1; key.push(k); while (i) { const p = (i - 1) >> 1; if (key[p]! <= key[i]!) break; [heap[p], heap[i]] = [heap[i]!, heap[p]!]; [key[p], key[i]] = [key[i]!, key[p]!]; i = p } }
  const pop = () => { const top = heap[0]!; const n = heap.pop()!, k = key.pop()!; if (heap.length) { heap[0] = n; key[0] = k; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && key[c + 1]! < key[c]!) c++; if (key[i]! <= key[c]!) break; [heap[c], heap[i]] = [heap[i]!, heap[c]!]; [key[c], key[i]] = [key[i]!, key[c]!]; i = c } } return top }
  g[from] = 0; push(from, 0)
  // Sixteen directions keep long legs from looking like staircases.
  const N: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2]]
  while (heap.length) {
    const n = pop(); if (done[n]) continue; done[n] = 1; if (n === to) break
    const i = n % w, j = (n / w) | 0
    for (const [a, b] of N) {
      const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= w || v >= h) continue
      const m = v * w + u; if (done[m]) continue
      let c = (cost[n]! + cost[m]!) / 2
      if (a * a + b * b > 2) { const p1 = (j + Math.trunc(b / 2)) * w + i + Math.trunc(a / 2), p2 = (j + Math.sign(b)) * w + i + Math.sign(a); c = Math.max(c, (cost[p1]! + cost[p2]!) / 2) }
      const k = g[n]! + c * Math.hypot(a, b)
      if (k < g[m]!) { g[m] = k; prev[m] = n; push(m, k + Math.hypot(u - tx, v - ty)) }
    }
  }
  const out: number[] = []; for (let n = to; n >= 0; n = prev[n]!) out.push(n)
  return out.reverse()
}

async function overWater(a: P, b: P): Promise<{ track: P[]; onLand: number }> {
  const [A, B] = [xy(a), xy(b)]
  const span = Math.max(Math.abs(A[0] - B[0]), Math.abs(A[1] - B[1]), 40)
  const pad = span * 0.55 + 60
  const box: [number, number, number, number] = [Math.min(A[0], B[0]) - pad, Math.min(A[1], B[1]) - pad, Math.max(A[0], B[0]) + pad, Math.max(A[1], B[1]) + pad]
  const s = 950 / Math.max(box[2] - box[0], box[3] - box[1])
  const w = Math.round((box[2] - box[0]) * s), h = Math.round((box[3] - box[1]) * s)
  const d = landPath(land10, box, 0.4 / s, 3)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g transform="scale(${s}) translate(${-box[0]} ${-box[1]})"><path d="${d}" fill="#fff" fill-rule="evenodd"/></g></svg>`
  const raw = await sharp(Buffer.from(svg), { limitInputPixels: false }).flatten({ background: '#000' }).greyscale().raw().toBuffer()
  const mask = new Uint8Array(w * h); for (let i = 0; i < mask.length; i++) mask[i] = raw[i]! > 110 ? 1 : 0
  const dist = distance(mask, w, h), cost = new Float32Array(w * h)
  const reach = Math.min(16, 9 + span * 0.01)
  for (let i = 0; i < cost.length; i++) cost[i] = mask[i] ? 45 : 1 + 3.2 * Math.exp(-dist[i]! / reach)
  const cell = (p: P) => Math.min(h - 1, Math.max(0, Math.round((p[1] - box[1]) * s))) * w + Math.min(w - 1, Math.max(0, Math.round((p[0] - box[0]) * s)))
  const path = search(cost, w, h, cell(A), cell(B)).map((n): P => [n % w, (n / w) | 0])
  // Even spacing, then a moving average that never pulls the track ashore.
  const even: P[] = []
  for (let i = 0; i < path.length - 1; i++) { const p = path[i]!, q = path[i + 1]!, n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]))); for (let k = 0; k < n; k++) even.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]) }
  even.push(path.at(-1)!)
  let cur = even
  const ashore = (p: P) => mask[Math.round(p[1]) * w + Math.round(p[0])]
  for (const R of [18, 9, 5]) cur = cur.map((p, i) => { const r = Math.min(R, i, cur.length - 1 - i); let sx = 0, sy = 0; for (let k = -r; k <= r; k++) { sx += cur[i + k]![0]; sy += cur[i + k]![1] } const q: P = [sx / (2 * r + 1), sy / (2 * r + 1)]; return ashore(q) && !ashore(p) ? p : q })
  const onLand = cur.slice(6, -6).filter(ashore).length / cur.length
  const track = simplify(cur, 0.3).map((p): P => [p[0] / s + box[0], p[1] / s + box[1]])
  track[0] = A; track[track.length - 1] = B
  return { track, onLand }
}

function simplify(p: P[], tol: number): P[] {
  if (p.length < 3) return p
  const a = p[0]!, b = p.at(-1)!, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9; let best = 0, at = 0
  for (let i = 1; i < p.length - 1; i++) { const q = p[i]!; const d = L < 1e-6 ? Math.hypot(q[0] - a[0], q[1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / L; if (d > best) { best = d; at = i } }
  return best <= tol ? [a, b] : [...simplify(p.slice(0, at + 1), tol).slice(0, -1), ...simplify(p.slice(at), tol)]
}

function miles(t: P[]): number {
  let m = 0
  for (let i = 1; i < t.length; i++) { const [a, b] = [t[i - 1]!, t[i]!]; const p = (lat(a[1]) * Math.PI) / 180, q = (lat(b[1]) * Math.PI) / 180, dl = ((b[0] - a[0]) / UNITS) * (Math.PI / 180); m += 2 * 3440.07 * Math.asin(Math.sqrt(Math.sin((q - p) / 2) ** 2 + Math.cos(p) * Math.cos(q) * Math.sin(dl / 2) ** 2)) }
  return m
}

const SEAS: [string, number, number][] = [
  ['Balearic Sea', 3.0, 40.55], ['Ligurian Sea', 8.7, 43.55], ['Tyrrhenian Sea', 12.1, 39.9], ['Ionian Sea', 18.2, 37.6], ['Adriatic Sea', 15.6, 43.1], ['Aegean Sea', 25.1, 38.9], ['Sea of Marmara', 28.1, 40.7], ['Sea of Crete', 25.0, 35.85],
  ['Caribbean Sea', -67.5, 14.9], ['Atlantic Ocean', -69.5, 22.6], ['Atlantic Ocean', -58.2, 16.2], ['North Sea', 3.4, 56.6], ['Norwegian Sea', 6.4, 66.2], ['Barents Sea', 22.5, 71.6], ['Baltic Sea', 18.9, 55.9], ['Gulf of Finland', 26.4, 59.95], ['Gulf of Riga', 23.6, 57.75], ['Arabian Gulf', 52.6, 26.0],
  ['Tasman Sea', 160.5, -39.4], ['Pacific Ocean', 178.4, -40.6], ['Pacific Ocean', -150.6, -15.6], ['Vestfjorden', 14.6, 67.7], ['Skagerrak', 9.2, 57.95],
]

const d1 = (n: number) => Math.round(n * 10) / 10
const toPath = (t: P[]) => { let px = d1(t[0]![0]), py = d1(t[0]![1]); return `M${px} ${py}l` + t.slice(1).map((p) => { const nx = d1(p[0]), ny = d1(p[1]), s = `${d1(nx - px)} ${d1(ny - py)}`; px = nx; py = ny; return s }).join(' ') }

async function build(slug: string) {
  const it = ITINERARIES.find((i) => i.slug === slug)!
  const stops = it.days.filter((d, i, all) => d.port && all.slice(0, i).findLast((e) => e.port)?.port !== d.port)
  const legs: { from: string; to: string; d: string; nm: number }[] = []
  const all: P[] = []; const notes: string[] = []
  for (let i = 1; i < stops.length; i++) {
    const a = PORTS[stops[i - 1]!.port!]!, b = PORTS[stops[i]!.port!]!, via = stops[i]!.via
    const head: P[] = [a.at, ...(via ?? a.via ?? [])], tail: P[] = [...(b.via ?? []).toReversed(), b.at]
    const { track, onLand } = await overWater(head.at(-1)!, tail[0]!)
    const t = [...head.slice(0, -1).map(xy), ...track, ...tail.slice(1).map(xy)]
    if (onLand > 0.02) notes.push(`${a.id}>${b.id} ${(onLand * 100).toFixed(0)}% on land`)
    legs.push({ from: a.id, to: b.id, d: toPath(t), nm: Math.round(miles(t)) }); all.push(...t)
  }
  const xs = all.map((p) => p[0]), ys = all.map((p) => p[1])
  const view = [Math.min(...xs), Math.min(...ys), 0, 0].map(d1); view[2] = d1(Math.max(...xs) - view[0]!); view[3] = d1(Math.max(...ys) - view[1]!)
  const size = Math.max(view[2]!, view[3]!, 200)
  // Enough land around the route for wide and tall screens.
  const box: [number, number, number, number] = [view[0]! - size * 1.5, view[1]! - size * 0.9, view[0]! + view[2]! + size * 1.5, view[1]! + view[3]! + size * 0.9]
  const inside = (p: P) => p[0] > view[0]! - size * 0.3 && p[0] < view[0]! + view[2]! + size * 0.3 && p[1] > view[1]! - size * 0.2 && p[1] < view[1]! + view[3]! + size * 0.2
  const seas = SEAS.map(([n, lo, la]) => [n, ...xy([lo, la]).map(d1)] as [string, number, number]).filter((s) => inside([s[1], s[2]]))
  const ports = Object.fromEntries([...new Set(stops.map((s) => s.port!))].map((p) => [p, xy(PORTS[p]!.at).map(d1)]))
  const json = JSON.stringify({ view, land: landPath(land10, box, size / 1100), legs, ports, seas, nm: legs.reduce((s, l) => s + l.nm, 0) })
  writeFileSync(new URL(`../public/maps/${slug}.json`, import.meta.url), json)
  console.log(slug.padEnd(30), `${(json.length / 1024).toFixed(0)} KB`.padStart(7), `${legs.reduce((s, l) => s + l.nm, 0)} nm`.padStart(8), notes.join('; '))
}

const only = process.argv.slice(2)
if (!only.includes('--world')) for (const it of ITINERARIES) if (!only.length || only.includes(it.slug)) await build(it.slug)

if (!only.length || only.includes('--world')) {
  // The world chart reuses the tracks of the detailed maps.
  const routes = ITINERARIES.map(({ slug }) => {
    const m = JSON.parse(readFileSync(new URL(`../public/maps/${slug}.json`, import.meta.url), 'utf8')) as { view: number[]; legs: { d: string }[] }
    let px = 0, py = 0
    const all: P[] = m.legs.flatMap((l) => { const [start, rest] = l.d.slice(1).split('l') as [string, string]; const n = start.split(' ').map(Number), r = rest.split(' ').map(Number); px = n[0]!; py = n[1]!; const out: P[] = [[px, py]]; for (let i = 0; i < r.length; i += 2) out.push([(px += r[i]!), (py += r[i + 1]!)]); return out })
    return { slug, view: m.view, d: 'M' + simplify(all, 3).map((p) => `${Math.round(p[0])} ${Math.round(p[1])}`).join('L') }
  })
  const world = JSON.stringify({ land: landPath(load('land-50m'), [0, y(83.8), 36000, y(-60)], 24, 0), routes })
  writeFileSync(new URL('../public/maps/world.json', import.meta.url), world)
  console.log('world', (world.length / 1024).toFixed(0), 'KB')
}
