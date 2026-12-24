import { createContext, useCallback, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react'
import Lenis from 'lenis'
import { gsap, ScrollTrigger } from './gsap'
import { useReducedMotion } from './env'

type Api = {
  scrollTo: (target: string | number | HTMLElement, opts?: { immediate?: boolean; offset?: number }) => void
  lock: () => void
  unlock: () => void
}
const Ctx = createContext<Api>({ scrollTo: () => {}, lock: () => {}, unlock: () => {} })
export const useScroll = () => useContext(Ctx)

/** Lenis и ScrollTrigger на одном тикере GSAP: прокрутка и анимации не расходятся ни на кадр. */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const ref = useRef<Lenis | null>(null)
  const locks = useRef(0)
  /** Прокрутка, заказанная при открытом окне: выполнится, когда окно закроется. */
  const queued = useRef<(() => void) | null>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    if (reduced) return
    const lenis = new Lenis({ lerp: 0.105, wheelMultiplier: 0.95, anchors: false })
    ref.current = lenis
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (t: number) => lenis.raf(t * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    if (locks.current) lenis.stop()
    return () => {
      gsap.ticker.remove(tick)
      lenis.destroy()
      ref.current = null
    }
  }, [reduced])

  const scrollTo = useCallback<Api['scrollTo']>((target, opts) => {
    if (locks.current) {
      queued.current = () => scrollTo(target, opts)
      return
    }
    if (ref.current) {
      ref.current.scrollTo(target, { immediate: opts?.immediate, offset: opts?.offset ?? 0, force: true, duration: 1.4 })
      return
    }
    const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target
    const y = typeof el === 'number' ? el : el ? el.getBoundingClientRect().top + scrollY + (opts?.offset ?? 0) : 0
    window.scrollTo({ top: y, behavior: 'auto' })
  }, [])

  const lock = useCallback(() => {
    locks.current++
    ref.current?.stop()
    document.documentElement.classList.add('is-locked')
  }, [])
  const unlock = useCallback(() => {
    locks.current = Math.max(0, locks.current - 1)
    if (locks.current) return
    ref.current?.start()
    document.documentElement.classList.remove('is-locked')
    queued.current?.()
    queued.current = null
  }, [])

  const api = useMemo(() => ({ scrollTo, lock, unlock }), [scrollTo, lock, unlock])
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}
