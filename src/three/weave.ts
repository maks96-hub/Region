import * as THREE from 'three'
import type { FabricId } from '../data/fabrics'

// Фактура ткани рисуется кодом: карта высот -> карта нормалей. Никаких файлов качать не нужно.
const height: Record<FabricId, (x: number, y: number, rnd: (i: number) => number) => number> = {
  // атлас: длинные нити почти без переплетения
  silk: (x, y) => 0.5 + 0.35 * Math.sin((x * 32 + Math.floor(y * 16) * 0.4) * Math.PI * 2) * 0.5,
  // полотно: через одну, с узелками
  linen: (x, y, rnd) => {
    const n = 16
    const cx = Math.floor(x * n)
    const cy = Math.floor(y * n)
    const fx = x * n - cx - 0.5
    const fy = y * n - cy - 0.5
    const over = (cx + cy) % 2 === 0
    const slub = 0.75 + 0.5 * rnd(over ? cx * 7 : cy * 13 + 99)
    const across = over ? fx : fy
    const along = over ? fy : fx
    return slub * Math.sqrt(Math.max(0, 1 - (across * 2) ** 2)) * (0.72 + 0.28 * Math.cos(along * Math.PI))
  },
  // ёлочка
  wool: (x, y, rnd) => {
    const n = 8
    const band = Math.floor(x * 4)
    const dir = band % 2 ? 1 : -1
    const f = ((y * n * 2 + dir * x * n * 2) % 1 + 1) % 1
    return Math.sin(f * Math.PI) * 0.85 + 0.35 * rnd(Math.floor(x * 256) * 257 + Math.floor(y * 256))
  },
  // стёганые секции: подушка между строчками, у шва мелкие сборки
  nylon: (x, y) => {
    const rows = 6
    const f = y * rows - Math.floor(y * rows)
    const puff = Math.pow(Math.sin(f * Math.PI), 0.55)
    const near = Math.exp(-Math.min(f, 1 - f) * 9)
    const gather = Math.sin(x * 150 + Math.sin(x * 37 + Math.floor(y * rows) * 2.1) * 2.4) * 0.5 + Math.sin(x * 67 + Math.floor(y * rows) * 5) * 0.5
    return puff * 0.5 + near * gather * 0.75
  },
}

const cache = new Map<FabricId, THREE.DataTexture>()
export function weave(id: FabricId) {
  const hit = cache.get(id)
  if (hit) return hit
  const S = id === 'nylon' ? 1024 : 512
  const rnd = (i: number) => {
    const v = Math.sin(i * 127.1 + 311.7) * 43758.5453
    return v - Math.floor(v)
  }
  const h = new Float32Array(S * S)
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) h[y * S + x] = height[id](x / S, y / S, rnd)
  const data = new Uint8Array(S * S * 4)
  const k = id === 'nylon' ? 9 : 5
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const dx = (h[y * S + ((x + 1) % S)] - h[y * S + ((x + S - 1) % S)]) * k
      const dy = (h[((y + 1) % S) * S + x] - h[((y + S - 1) % S) * S + x]) * k
      const l = Math.hypot(dx, dy, 1)
      data.set([(-dx / l) * 127 + 128, (-dy / l) * 127 + 128, (1 / l) * 127 + 128, 255], (y * S + x) * 4)
    }
  const t = new THREE.DataTexture(data, S, S)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.generateMipmaps = true
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.anisotropy = 8
  t.needsUpdate = true
  cache.set(id, t)
  return t
}
