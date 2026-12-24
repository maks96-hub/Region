import { useEffect, useRef, useState } from 'react'
import { WORDMARK } from '../assets/wordmark'
import { Button } from '../components/Button'
import { useReservation } from '../components/Reservation'
import { Wordmark } from '../components/Wordmark'
import { isFinePointer, prefersReduced } from '../lib/env'
import { gsap, ScrollTrigger } from '../lib/gsap'
import { createHero, type HeroState } from '../three/heroGL'

const RATIO = (WORDMARK.cap - WORDMARK.top) / WORDMARK.width

/** Место названия на экране. Общее для WebGL и для запасной SVG-версии. */
function frameFor(W: number, H: number) {
  const wide = W / H > 0.92
  const gutter = Math.min(72, Math.max(20, W * 0.042))
  const w = wide ? Math.min(W * 0.775, (H * 0.36) / RATIO) : W - gutter * 2
  const h = w * RATIO
  const side = wide ? Math.max(W, H / 0.86) : H * 1.02
  const oy = wide ? Math.max(0, 0.665 - (H - Math.min(150, H * 0.17)) / side) : 0
  const plateTop = (0.4 - oy) * side
  const y = wide ? Math.max(58, plateTop - h * 1.12) : plateTop - h * 1.42
  return { x: gutter, y, w, h }
}

let played = false // вступление играет один раз за визит

export function Hero() {
  const section = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const mark = useRef<HTMLDivElement>(null)
  const ui = useRef<HTMLDivElement>(null)
  const [fallback, setFallback] = useState(false)
  const { openReservation } = useReservation()

  useEffect(() => {
    const cv = canvas.current!
    const sec = section.current!
    const reduced = prefersReduced()
    const short = played
    const state: HeroState = { letters: Array(6).fill(reduced ? 0 : 1), light: reduced ? 1.3 : 0, dolly: reduced ? 0.02 : 0.16, fade: 1 }
    const target = { x: 0, y: 0 }
    const lamp = { x: 0.5, y: 0.42 }
    let clock = 0
    let visible = true
    let covered = false // следующая секция уже закрыла кадр

    const texts = ui.current!.querySelectorAll('[data-in]')
    if (!reduced) gsap.set(texts, { yPercent: 110 })

    // подпись и кнопки не ждут фото дольше двух с половиной секунд
    const late = window.setTimeout(() => { if (!reduced) gsap.to(texts, { yPercent: 0, duration: 1, ease: 'power4.out', stagger: 0.08 }) }, 2500)
    const lit = () => {
      window.clearTimeout(late)
      if (reduced) return hero?.draw(0, target, lamp)
      gsap.to(state, { light: 1.3, duration: short ? 1.4 : 2.6, ease: 'power2.inOut', delay: short ? 0 : 0.35 })
      gsap.to(state, { dolly: 0.03, duration: short ? 2.4 : 5, ease: 'power3.out' })
      gsap.to(texts, { yPercent: 0, duration: 1.3, ease: 'power4.out', stagger: 0.08, delay: short ? 0.2 : 1.5 })
    }
    const hero = createHero(cv, state, lit, () => setFallback(true))
    if (!hero) {
      setFallback(true)
      window.clearTimeout(late)
      gsap.set(texts, { yPercent: 0 })
      return
    }

    const place = () => {
      const f = frameFor(cv.clientWidth, cv.clientHeight)
      hero.resize(f)
      hero.draw(clock, target, lamp)
    }
    place()
    const ro = new ResizeObserver(place)
    ro.observe(cv)

    if (reduced) return () => { window.clearTimeout(late); ro.disconnect(); hero.destroy() }

    played = true
    const per = state.letters.map((_, i) => {
      const o = { v: 1 }
      return gsap.to(o, { v: 0, duration: short ? 1.1 : 1.6, ease: 'power4.out', delay: (short ? 0 : 0.2) + i * (short ? 0.04 : 0.09), onUpdate: () => { state.letters[i] = o.v } })
    })

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
    io.observe(sec)
    const tick = (_: number, dt: number) => {
      if (!visible || covered || document.hidden) return
      clock += Math.min(dt, 60) / 1000
      if (!isFinePointer()) { target.x = Math.sin(clock * 0.31) * 0.7; target.y = Math.cos(clock * 0.23) * 0.5 }
      hero.draw(clock, target, lamp)
    }
    gsap.ticker.add(tick)
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      target.x = -(e.clientX / innerWidth - 0.5) * 2
      target.y = -(e.clientY / innerHeight - 0.5) * 2
      lamp.x = 0.05 + (e.clientX / innerWidth) * 0.9
      lamp.y = 0.14 + (e.clientY / innerHeight) * 0.6
    }
    window.addEventListener('pointermove', move, { passive: true })

    // прокрутка: кадр стоит на месте и притухает, следующая секция сразу наезжает на него снизу
    const st = ScrollTrigger.create({
      trigger: sec, start: 'top top', end: 'bottom bottom', scrub: true,
      onUpdate: (s) => {
        const p = s.progress
        covered = p > 0.985
        cv.style.transform = `scale(${1 + p * 0.2})`
        state.fade = 1 - p * 0.78
        if (!ui.current) return // страница уже сменилась
        ui.current.style.opacity = String(1 - Math.min(1, p * 5))
        ui.current.style.visibility = p > 0.2 ? 'hidden' : ''
      },
    })
    const lost = (e: Event) => { e.preventDefault(); setFallback(true) }
    cv.addEventListener('webglcontextlost', lost)

    return () => {
      window.clearTimeout(late)
      ro.disconnect(); io.disconnect(); st.kill(); per.forEach((t) => t.kill())
      gsap.killTweensOf(state); gsap.killTweensOf(texts)
      gsap.ticker.remove(tick)
      window.removeEventListener('pointermove', move)
      cv.removeEventListener('webglcontextlost', lost)
      hero.destroy()
    }
  }, [])

  // запасной вариант без WebGL
  useEffect(() => {
    if (!fallback) return
    const place = () => {
      if (!section.current || !mark.current) return
      const f = frameFor(section.current.clientWidth, window.innerHeight)
      Object.assign(mark.current.style, { left: `${f.x}px`, top: `${f.y}px`, width: `${f.w}px` })
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [fallback])

  return (
    <section ref={section} data-hero className="relative h-[100svh] motion-safe:h-[200svh]" aria-label="VÉRONA, restaurant in Munich">
      <div className="sticky top-0 h-[100svh] overflow-hidden bg-ink">
        {fallback ? (
          <>
            <picture>
              <source type="image/avif" srcSet="/img/hero-1080.avif 1080w, /img/hero-1600.avif 1600w, /img/hero-2560.avif 2560w" sizes="max(100vw, 100vh)" />
              <img src="/img/hero-1600.webp" alt="" className="absolute inset-0 size-full object-cover object-[46%_40%]" onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} />
            </picture>
            <div ref={mark} className="absolute text-cream mix-blend-lighten"><Wordmark className="w-full" /></div>
          </>
        ) : (
          <canvas ref={canvas} className="absolute inset-0 size-full origin-[50%_56%]" aria-hidden="true" />
        )}
        <h1 className="sr-only">VÉRONA, contemporary restaurant with northern Italian roots in Munich. An Experience Beyond Taste.</h1>
        <div ref={ui} className="wrap absolute inset-x-0 bottom-0 flex flex-col gap-6 pb-[clamp(22px,3.4vh,40px)] md:flex-row md:items-end md:justify-between">
          <p className="overflow-hidden font-display text-[clamp(1.9rem,2.9vw,3.1rem)] leading-[1.08] tracking-[-0.02em]" aria-hidden="true">
            <span data-in className="block">An Experience Beyond Taste</span>
          </p>
          <div className="flex gap-3 overflow-hidden">
            <div data-in className="flex-1 md:flex-none"><Button tone="solid" to="/menu" className="w-full">Explore menu</Button></div>
            <div data-in className="flex-1 md:flex-none"><Button onClick={() => openReservation()} className="w-full">Reserve a table</Button></div>
          </div>
        </div>
      </div>
    </section>
  )
}
