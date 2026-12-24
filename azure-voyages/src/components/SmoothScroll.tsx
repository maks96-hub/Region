import { useEffect } from 'react'
import Lenis from 'lenis'
import { gsap, reducedMotion, ScrollTrigger, setLenis } from '@/lib/motion'

/** Lenis drives the page, GSAP's ticker drives Lenis, so both share one frame loop. */
export function SmoothScroll() {
  useEffect(() => {
    if (reducedMotion()) return
    const lenis = new Lenis({ lerp: 0.105, wheelMultiplier: 1, anchors: false, prevent: (node) => node.hasAttribute('data-lenis-prevent') })
    setLenis(lenis)
    lenis.on('scroll', ScrollTrigger.update)
    const tick = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    return () => { gsap.ticker.remove(tick); lenis.destroy(); setLenis(null) }
  }, [])
  return null
}
