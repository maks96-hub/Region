import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)
ScrollTrigger.config({ ignoreMobileResize: true })
gsap.config({ nullTargetWarn: false })

export { gsap, ScrollTrigger }

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
export const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches

/** The one Lenis instance, shared so that menus and dialogs can pause it. */
let lenis: Lenis | null = null
export const setLenis = (l: Lenis | null) => { lenis = l }
export const getLenis = () => lenis

let locks = 0
export function lockScroll() {
  locks += 1
  lenis?.stop()
  // With Lenis stopped the scrollbar can stay, so the page does not jump sideways.
  if (!lenis) document.documentElement.style.overflow = 'clip'
  return () => {
    locks -= 1
    if (locks > 0) return
    lenis?.start()
    document.documentElement.style.overflow = ''
  }
}

export function scrollToTarget(target: string | number | HTMLElement, offset = 0) {
  if (lenis) return lenis.scrollTo(target, { offset, duration: 1.2 })
  if (typeof target === 'number') return window.scrollTo({ top: target })
  const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target
  if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + offset })
}
