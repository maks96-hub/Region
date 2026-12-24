import { useEffect, useRef } from 'react'
import { gsap } from '../lib/gsap'
import { useMedia, useReducedMotion } from '../lib/env'

/** Курсор для мыши: точка и кольцо, которое подписывает действие (View, Drag, Play). */
export function Cursor() {
  const fine = useMedia('(hover: hover) and (pointer: fine)')
  const reduced = useReducedMotion()
  const dot = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const on = fine && !reduced

  useEffect(() => {
    if (!on) return
    const root = document.documentElement
    const dx = gsap.quickTo(dot.current, 'x', { duration: 0.08, ease: 'power2.out' })
    const dy = gsap.quickTo(dot.current, 'y', { duration: 0.08, ease: 'power2.out' })
    const rx = gsap.quickTo(ring.current, 'x', { duration: 0.5, ease: 'power3.out' })
    const ry = gsap.quickTo(ring.current, 'y', { duration: 0.5, ease: 'power3.out' })
    let seen = false
    const over = (e: PointerEvent) => {
      const t = e.target as Element | null
      // решает ближайший предок: кнопка внутри подписанной области остаётся кнопкой
      const hit = t?.closest?.('[data-cursor], a, button, [role="button"], label')
      const label = hit?.getAttribute('data-cursor')
      const el = inner.current!
      if (t?.closest?.('input, textarea')) el.dataset.state = 'hide'
      else if (label && !t?.closest?.('[data-cursor-off]')) {
        el.dataset.state = 'label'
        el.querySelector('span')!.textContent = label
      } else if (hit) el.dataset.state = 'link'
      else el.dataset.state = ''
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      if (!seen) {
        seen = true
        root.classList.add('has-cursor')
        gsap.set([dot.current, ring.current], { x: e.clientX, y: e.clientY, autoAlpha: 1 })
      }
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY)
      over(e) // подпись могла смениться, пока мышь стояла на месте
    }
    const leave = () => gsap.to([dot.current, ring.current], { autoAlpha: 0, duration: 0.2 })
    const enter = () => seen && gsap.to([dot.current, ring.current], { autoAlpha: 1, duration: 0.2 })
    window.addEventListener('pointermove', move, { passive: true })
    document.addEventListener('pointerover', over, { passive: true })
    root.addEventListener('mouseleave', leave)
    root.addEventListener('mouseenter', enter)
    return () => {
      root.classList.remove('has-cursor')
      window.removeEventListener('pointermove', move)
      document.removeEventListener('pointerover', over)
      root.removeEventListener('mouseleave', leave)
      root.removeEventListener('mouseenter', enter)
    }
  }, [on])

  if (!on) return null
  return (
    <div aria-hidden="true">
      <div ref={ring} className="cursor invisible">
        <div ref={inner} className="cursor-ring"><span /></div>
      </div>
      <div ref={dot} className="cursor invisible"><div className="cursor-dot" /></div>
    </div>
  )
}
