import type Lenis from 'lenis'
import { gsap, reducedMotion, ScrollTrigger } from './gsap'

let lenis: Lenis | null = null
let glide: gsap.core.Tween | null = null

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
  let off = () => {}
  let gone = false
  /* сглаживание нужно колесу мыши. На телефоне прокрутка остаётся родной: она плавнее и не зависит от нагрузки на страницу */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches)
    void import('lenis').then(({ default: Smooth }) => {
      if (gone) return
      const l = lenis = new Smooth({ lerp: 0.11, wheelMultiplier: 1, anchors: false })
      l.on('scroll', ScrollTrigger.update)
      const tick = (t: number) => l.raf(t * 1000)
      gsap.ticker.add(tick)
      gsap.ticker.lagSmoothing(0)
      off = () => { gsap.ticker.remove(tick); l.destroy(); lenis = null }
    })
  const stop = () => glide?.kill()
  window.addEventListener('touchstart', stop, { passive: true })
  window.addEventListener('wheel', stop, { passive: true })
  return () => { gone = true; ro.disconnect(); window.clearTimeout(timer); stop(); window.removeEventListener('touchstart', stop); window.removeEventListener('wheel', stop); off() }
}

/** Плавный переход к месту на странице. Касание экрана сразу отдаёт прокрутку человеку. */
function moveTo(y: number, seconds: number) {
  if (lenis) { lenis.scrollTo(y, { duration: seconds, easing: (t) => 1 - (1 - t) ** 4 }); return }
  glide?.kill()
  if (reducedMotion()) { window.scrollTo(0, y); return }
  const o = { y: window.scrollY }
  glide = gsap.to(o, { y, duration: seconds, ease: 'power3.out', onUpdate: () => window.scrollTo(0, o.y) })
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
  if (!instant) moveTo(y, 1.5)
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
  moveTo(top + window.scrollY - 110, 0.9)
}
