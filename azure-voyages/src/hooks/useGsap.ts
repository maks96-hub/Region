import { useLayoutEffect, useRef, type DependencyList, type RefObject } from 'react'
import { gsap } from '@/lib/motion'

/** Runs a GSAP setup scoped to an element and reverts everything when the component leaves. */
export function useGsap<T extends HTMLElement>(setup: (el: T, media: gsap.MatchMedia) => void, deps: DependencyList = []): RefObject<T | null> {
  const ref = useRef<T>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const media = gsap.matchMedia(el)
    const context = gsap.context(() => setup(el, media), el)
    return () => { media.revert(); context.revert() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return ref
}

/** Common media conditions for `media.add`. */
export const MOTION = '(prefers-reduced-motion: no-preference)'
export const DESKTOP = '(min-width: 64rem) and (prefers-reduced-motion: no-preference)'
export const MOBILE = '(max-width: 63.999rem) and (prefers-reduced-motion: no-preference)'
