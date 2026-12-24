import Lenis from 'lenis'
import { gsap, reducedMotion, ScrollTrigger } from './gsap'

let lenis: Lenis | null = null

export function startScroll() {
  if (reducedMotion()) return () => {}
  /* высота страницы меняется (открылась другая отправка, сменился текст): точки запуска анимаций пересчитываются */
  let height = 0, timer = 0
  const ro = new ResizeObserver(([e]) => {
    const h = Math.round(e!.contentRect.height)
    if (Math.abs(h - height) < 2) return
    height = h
    window.clearTimeout(timer)
    timer = window.setTimeout(() => ScrollTrigger.refresh(), 120)
  })
  ro.observe(document.getElementById('main')!)
  lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1, anchors: false })
  lenis.on('scroll', ScrollTrigger.update)
  const tick = (t: number) => lenis?.raf(t * 1000)
  gsap.ticker.add(tick)
  gsap.ticker.lagSmoothing(0)
  return () => { ro.disconnect(); window.clearTimeout(timer); gsap.ticker.remove(tick); lenis?.destroy(); lenis = null }
}

export const pauseScroll = (on: boolean) => {
  if (lenis) on ? lenis.stop() : lenis.start()
  document.documentElement.style.overflow = on && !lenis ? 'hidden' : ''
}

export function scrollToId(id: string, instant = false) {
  const el = document.getElementById(id)
  if (!el) return
  const anchor = el.querySelector<HTMLElement>('[data-anchor]') ?? el
  const y = anchor.getBoundingClientRect().top + window.scrollY - (anchor.dataset.anchor ? Number(anchor.dataset.anchor) : 0)
  if (lenis && !instant) lenis.scrollTo(y, { duration: 1.5, easing: (t) => 1 - (1 - t) ** 4 })
  else if (lenis) lenis.scrollTo(y, { immediate: true, force: true })
  else window.scrollTo(0, y)
}

export function scrollTop() {
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true })
  window.scrollTo(0, 0)
}

/** Если верх блока ушёл под шапку, мягко возвращает его на экран */
export function reveal(el: HTMLElement | null) {
  if (!el) return
  const top = el.getBoundingClientRect().top
  if (top > 84 && top < window.innerHeight * 0.6) return
  const y = top + window.scrollY - 110
  if (lenis) lenis.scrollTo(y, { duration: 0.9 })
  else window.scrollTo(0, y)
}
