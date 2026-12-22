import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useStore } from './store'

export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

type VT = Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } }

/** Открыть товар: фото, на которое нажали, перетекает в большое окно */
export function openItem(slug: string, pic?: HTMLElement | null) {
  const d = document as VT
  const go = () => useStore.getState().setItem(slug)
  if (!d.startViewTransition || reduced()) return go()
  if (pic) pic.style.viewTransitionName = 'pic'
  d.startViewTransition(() => {
    if (pic) pic.style.viewTransitionName = ''
    flushSync(go)
  }).finished.catch(() => {})
}

/** Закрыть товар: фото возвращается в свою карточку, если она на экране */
export function closeItem() {
  const d = document as VT
  const slug = useStore.getState().item
  const go = () => useStore.getState().setItem(null)
  if (!d.startViewTransition || reduced()) return go()
  let pic: HTMLElement | null = null
  d.startViewTransition(() => {
    flushSync(go)
    pic = document.querySelector<HTMLElement>(`.card[data-slug="${slug}"] img`)
    const b = pic?.getBoundingClientRect()
    if (pic && b && b.bottom > 0 && b.top < innerHeight) pic.style.viewTransitionName = 'pic'
  })
    .finished.catch(() => {})
    .then(() => {
      if (pic) pic.style.viewTransitionName = ''
    })
}

/** Видно ли блок: 3D рисуется только когда он на экране */
export function useInView<T extends Element>(margin = '0px') {
  const ref = useRef<T>(null)
  const [state, set] = useState({ now: false, ever: false })
  useEffect(() => {
    if (!ref.current) return
    const io = new IntersectionObserver(
      ([e]) => set((s) => ({ now: e.isIntersecting, ever: s.ever || e.isIntersecting })),
      { rootMargin: margin },
    )
    io.observe(ref.current)
    return () => io.disconnect()
  }, [margin])
  return [ref, state] as const
}

let gl: boolean | undefined
export const hasWebGL = () => {
  if (gl === undefined) {
    try {
      const c = document.createElement('canvas').getContext('webgl2')
      gl = !!c
      c?.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {
      gl = false
    }
  }
  return gl
}
