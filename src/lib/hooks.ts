import { useEffect, useLayoutEffect, useSyncExternalStore, type RefObject } from 'react'
import { gsap, reducedMotion } from './gsap'
import { later } from './later'

/** На сервере обычный эффект, в браузере — до отрисовки кадра */
export const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect

export function useMedia(query: string, server = false) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => window.matchMedia(query).matches,
    () => server,
  )
}

/** Все анимации внутри блока собираются в контекст и сами убираются при уходе со страницы */
export function useScene(ref: RefObject<HTMLElement | null>, build: (root: HTMLElement) => void | (() => void), deps: unknown[] = []) {
  useIso(() => {
    if (!ref.current || reducedMotion()) return
    const root = ref.current
    let clean: void | (() => void)
    let ctx: gsap.Context | undefined
    const cancel = later(root, () => { ctx = gsap.context(() => { clean = build(root) }, root) })
    return () => { cancel(); clean?.(); ctx?.revert() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}

/** Кнопка слегка тянется к курсору, не больше чем на несколько пикселей */
export function useMagnetic(ref: RefObject<HTMLElement | null>, strength = 0.18) {
  useEffect(() => {
    const el = ref.current
    if (!el || reducedMotion() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const x = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'out' }), y = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'out' })
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      x(gsap.utils.clamp(-9, 9, (e.clientX - r.left - r.width / 2) * strength))
      y(gsap.utils.clamp(-7, 7, (e.clientY - r.top - r.height / 2) * strength))
    }
    const leave = () => { x(0); y(0) }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave) }
  }, [ref, strength])
}
