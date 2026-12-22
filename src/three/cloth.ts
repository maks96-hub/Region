// Физика ткани: точки, связанные нитками. На каждом шаге точки падают, а нитки возвращают их на место.
export type Physics = { gravity: number; damping: number; bend: number; wind: number; stretch: number }

export class Cloth {
  readonly n: number
  readonly pos: Float32Array
  private prev: Float32Array
  private pinned: Uint8Array
  private links: { a: Uint16Array; b: Uint16Array; len: Float32Array }[]
  private pins: { i: number; x: number; y: number; z: number }[] = []
  grab: { i: number; x: number; y: number; z: number }[] = []
  gust = 0

  constructor(readonly cols: number, readonly rows: number, readonly w: number, readonly h: number, clips: number) {
    this.n = cols * rows
    this.pos = new Float32Array(this.n * 3)
    this.prev = new Float32Array(this.n * 3)
    this.pinned = new Uint8Array(this.n)
    const id = (c: number, r: number) => r * cols + c
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const i = id(c, r) * 3
        const u = c / (cols - 1)
        this.pos[i] = (u - 0.5) * w * 0.86
        this.pos[i + 1] = h / 2 - (r / (rows - 1)) * h
        this.pos[i + 2] = Math.sin(u * Math.PI * clips * 2) * 0.06
      }
    this.prev.set(this.pos)
    // прищепки на верхнем крае: между ними ткань провисает
    for (let k = 0; k < clips; k++) {
      const c = Math.round((k / (clips - 1)) * (cols - 1))
      for (const cc of [c - 1, c, c + 1]) {
        if (cc < 0 || cc >= cols) continue
        const i = id(cc, 0)
        this.pinned[i] = 1
        this.pins.push({ i, x: (c / (cols - 1) - 0.5) * w * 0.86 + (cc - c) * (w / (cols - 1)), y: h / 2, z: 0 })
      }
    }
    const make = (pairs: [number, number][], dc: number, dr: number) => {
      const len = Math.hypot((dc * w) / (cols - 1), (dr * h) / (rows - 1))
      return { a: Uint16Array.from(pairs, (p) => p[0]), b: Uint16Array.from(pairs, (p) => p[1]), len: new Float32Array(pairs.length).fill(len) }
    }
    const grid = (dc: number, dr: number) => {
      const out: [number, number][] = []
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const c2 = c + dc
          const r2 = r + dr
          if (c2 >= 0 && c2 < cols && r2 < rows) out.push([id(c, r), id(c2, r2)])
        }
      return make(out, dc, dr)
    }
    // [нитки вдоль, поперёк, наискосок x2, изгиб x2]
    this.links = [grid(1, 0), grid(0, 1), grid(1, 1), grid(-1, 1), grid(3, 0), grid(0, 3)]
  }

  private solve(k: number, stiff: number) {
    const { a, b, len } = this.links[k]
    const p = this.pos
    const pin = this.pinned
    for (let n = 0; n < a.length; n++) {
      const i = a[n] * 3
      const j = b[n] * 3
      const dx = p[j] - p[i]
      const dy = p[j + 1] - p[i + 1]
      const dz = p[j + 2] - p[i + 2]
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6
      const wa = pin[a[n]] ? 0 : 1
      const wb = pin[b[n]] ? 0 : 1
      const ws = wa + wb
      if (!ws) continue
      const f = (((d - len[n]) / d) * stiff) / ws
      p[i] += dx * f * wa
      p[i + 1] += dy * f * wa
      p[i + 2] += dz * f * wa
      p[j] -= dx * f * wb
      p[j + 1] -= dy * f * wb
      p[j + 2] -= dz * f * wb
    }
  }

  step(dt: number, time: number, ph: Physics, hand: { x: number; y: number; z: number; r: number } | null) {
    const p = this.pos
    const q = this.prev
    const g = -ph.gravity * dt * dt
    const gust = this.gust
    this.gust *= 0.965
    for (let i = 0; i < this.n; i++) {
      if (this.pinned[i]) continue
      const k = i * 3
      const x = p[k]
      const y = p[k + 1]
      const z = p[k + 2]
      const wave = Math.sin(x * 1.7 + time * 1.1) * Math.cos(y * 1.3 - time * 0.8) + 0.45 * Math.sin(x * 4.1 - time * 2.1 + y * 2)
      const wind = ph.wind * (0.75 * wave + gust * (3.2 + 2 * Math.sin(y * 3 + time * 9))) * dt * dt
      p[k] += (x - q[k]) * ph.damping + wind * 0.25
      p[k + 1] += (y - q[k + 1]) * ph.damping + g
      p[k + 2] += (z - q[k + 2]) * ph.damping + wind
      q[k] = x
      q[k + 1] = y
      q[k + 2] = z
    }
    for (let it = 0; it < 9; it++) {
      this.solve(0, 1)
      this.solve(1, 1)
      this.solve(2, 0.55)
      this.solve(3, 0.55)
      if (it % 2 === 0) {
        this.solve(4, ph.bend)
        this.solve(5, ph.bend)
      }
      for (const { i, x, y, z } of this.pins) {
        p[i * 3] = x
        p[i * 3 + 1] = y
        p[i * 3 + 2] = z
      }
      for (const { i, x, y, z } of this.grab) {
        p[i * 3] += (x - p[i * 3]) * 0.6
        p[i * 3 + 1] += (y - p[i * 3 + 1]) * 0.6
        p[i * 3 + 2] += (z - p[i * 3 + 2]) * 0.6
      }
    }
    if (hand) {
      // невидимая ладонь мягко толкает ткань от себя
      const r2 = hand.r * hand.r
      for (let i = 0; i < this.n; i++) {
        if (this.pinned[i]) continue
        const k = i * 3
        const dx = p[k] - hand.x
        const dy = p[k + 1] - hand.y
        const dz = p[k + 2] - hand.z
        const d2 = dx * dx + dy * dy + dz * dz
        if (d2 < r2) {
          const d = Math.sqrt(d2) || 1e-6
          const f = ((hand.r - d) / d) * 0.35
          p[k] += dx * f
          p[k + 1] += dy * f
          p[k + 2] += dz * f
        }
      }
    }
  }

  /** ближайшие к точке узлы: за них и тянем */
  pick(x: number, y: number, r: number) {
    this.grab = []
    for (let i = 0; i < this.n; i++) {
      if (this.pinned[i]) continue
      const dx = this.pos[i * 3] - x
      const dy = this.pos[i * 3 + 1] - y
      if (dx * dx + dy * dy < r * r) this.grab.push({ i, x: this.pos[i * 3], y: this.pos[i * 3 + 1], z: this.pos[i * 3 + 2] })
    }
    return this.grab.length > 0
  }
}
