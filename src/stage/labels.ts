import { hubs } from '../data/hubs'

type Side = 'l' | 'r' | 'x'
type Box = [x1: number, y1: number, x2: number, y2: number]
export interface Spot { x: number; y: number; face: number }

const left = new Set(['london', 'hong-kong'])
const lift: Record<string, number> = { rotterdam: -26, frankfurt: 2 }
const hit = (a: Box, b: Box) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]

/**
 * Подписи городов в HTML следуют за точками на глобусе.
 * Подпись сама выбирает сторону, где она не налезает на соседние города, заголовок и край экрана.
 * Если места нет ни слева, ни справа, видна только точка.
 */
export class Labels {
  spots: Spot[] = hubs.map(() => ({ x: 0, y: 0, face: 0 }))
  private items: { el: HTMLElement; w: number; side: Side; on: boolean }[] = []
  private title: Box | null = null
  private pin: HTMLElement | null = null
  private age = 1e9

  /** Размеры читаем до того, как начнём менять стили, и не чаще раза в секунду */
  measure(canvas: HTMLElement, dt: number) {
    this.age += dt
    if (this.age > 1 || !this.pin?.isConnected) {
      this.age = 0
      this.pin = document.querySelector<HTMLElement>('.network__pin')
      this.items = []
      if (this.pin) {
        for (const h of hubs) {
          const el = document.getElementById(`hub-${h.id}`)
          if (el) this.items.push({ el, w: (el.lastElementChild as HTMLElement).offsetWidth, side: (el.dataset.side as Side) || (left.has(h.id) ? 'l' : 'r'), on: el.style.visibility === 'visible' })
        }
        const p = this.pin.getBoundingClientRect(), t = this.pin.querySelector('h2')?.getBoundingClientRect()
        this.title = t ? [t.left - p.left, t.top - p.top, t.right - p.left, t.bottom - p.top] : null
      }
    }
    /* пока экран с глобусом подъезжает, он сдвинут относительно 3D: на столько же сдвигаем подписи */
    return this.pin ? this.pin.getBoundingClientRect().top - canvas.getBoundingClientRect().top : 0
  }

  place(width: number, shift: number, shown: boolean, active: string | null) {
    if (this.items.length !== hubs.length) return
    const seen = this.spots.map((s) => shown && s.face > 0.2)
    const placed: Box[] = this.title ? [this.title] : []
    const order = hubs.map((_, i) => i)
    if (active) order.sort((a, b) => Number(hubs[b]!.id === active) - Number(hubs[a]!.id === active))
    for (const i of order) {
      const item = this.items[i]!, s = this.spots[i]!, id = hubs[i]!.id, x = s.x, y = s.y - shift
      if (item.on !== seen[i]) { item.on = seen[i]!; item.el.style.visibility = item.on ? 'visible' : 'hidden' }
      if (!item.on) continue
      const top = y + (lift[id] ?? -12)
      const fit = (side: Side) => {
        const a = side === 'l' ? x - 16 - item.w : x + 16
        const b: Box = [a - 4, top + 3, a + item.w + 4, top + 21]
        if (b[0] < 2 || b[2] > width - 2 || placed.some((p) => hit(p, b))) return false
        for (let k = 0; k < seen.length; k++) {
          if (k === i || !seen[k]) continue
          const o = this.spots[k]!
          if (hit([o.x - 8, o.y - shift - 8, o.x + 8, o.y - shift + 8], b)) return false
        }
        placed.push(b)
        return true
      }
      const home: Side = left.has(id) ? 'l' : 'r'
      const side = ([item.side === 'x' ? home : item.side, home, home === 'l' ? 'r' : 'l'] as Side[]).find(fit) ?? 'x'
      if (side !== item.side || !item.el.dataset.side) { item.side = side; item.el.dataset.side = side }
      item.el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`
      item.el.style.opacity = String(Math.min(1, (s.face - 0.2) * 6))
    }
  }
}
