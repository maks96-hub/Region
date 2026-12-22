import { create } from 'zustand'
import { bySlug, type Cat } from '../data/catalog'
import { clamp, T_MAX, T_MIN } from './temp'

export type Line = { slug: string; size: string; qty: number }
type State = {
  temp: number
  setTemp: (t: number) => void
  /** в каталоге показаны только вещи для выбранной температуры */
  only: boolean
  setOnly: (v: boolean) => void
  /** выбранный раздел каталога, null - все */
  cat: Cat | null
  setCat: (v: Cat | null) => void
  /** размер сетки: 0 крупно, 1 обычно, 2 мелко */
  dens: 0 | 1 | 2
  setDens: (v: 0 | 1 | 2) => void
  cart: Line[]
  add: (slug: string, size: string) => void
  setQty: (slug: string, size: string, qty: number) => void
  clear: () => void
  cartOpen: boolean
  setCartOpen: (v: boolean) => void
  item: string | null
  setItem: (slug: string | null) => void
}

const KEY = 'roogiy-cart'
const load = (): Line[] => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(raw) ? raw.filter((l) => bySlug(l?.slug) && l.qty > 0) : []
  } catch {
    return []
  }
}
const save = (cart: Line[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(cart))
  } catch {
    /* приватный режим: корзина живёт до закрытия вкладки */
  }
  return { cart }
}
const same = (l: Line, slug: string, size: string) => l.slug === slug && l.size === size

export const useStore = create<State>((set) => ({
  temp: -9,
  setTemp: (t) => set({ temp: clamp(t, T_MIN, T_MAX) }),
  only: false,
  setOnly: (only) => set({ only }),
  cat: null,
  setCat: (cat) => set({ cat }),
  dens: 1,
  setDens: (dens) => set({ dens }),
  cart: load(),
  add: (slug, size) =>
    set(({ cart }) =>
      save(
        cart.some((l) => same(l, slug, size))
          ? cart.map((l) => (same(l, slug, size) ? { ...l, qty: l.qty + 1 } : l))
          : [...cart, { slug, size, qty: 1 }],
      ),
    ),
  setQty: (slug, size, qty) =>
    set(({ cart }) => save(cart.map((l) => (same(l, slug, size) ? { ...l, qty } : l)).filter((l) => l.qty > 0))),
  clear: () => set(save([])),
  cartOpen: false,
  setCartOpen: (cartOpen) => set({ cartOpen }),
  item: null,
  setItem: (item) => set({ item }),
}))

export const cartCount = (c: Line[]) => c.reduce((s, l) => s + l.qty, 0)
export const cartSum = (c: Line[]) => c.reduce((s, l) => s + l.qty * (bySlug(l.slug)?.price ?? 0), 0)
