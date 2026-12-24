import { useEffect, useRef, useState } from 'react'
import { gsap, finePointer, reducedMotion } from '@/lib/motion'

/**
 * Desktop pointer. Elements choose the state with data-cursor:
 *   data-cursor="View"   shows the word in a disc
 *   data-cursor="Drag"   the same, for sliders and the 3D viewer
 * Links and buttons without it only widen the ring.
 */
export function Cursor() {
  const [on] = useState(() => finePointer() && !reducedMotion())
  const ring = useRef<HTMLDivElement>(null)
  const dot = useRef<HTMLDivElement>(null)
  const word = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!on || !ring.current || !dot.current) return
    const root = document.documentElement
    const rx = gsap.quickTo(ring.current, 'x', { duration: 0.42, ease: 'power3' }), ry = gsap.quickTo(ring.current, 'y', { duration: 0.42, ease: 'power3' })
    const setX = gsap.quickSetter(dot.current, 'x', 'px'), setY = gsap.quickSetter(dot.current, 'y', 'px')
    let mode = ''
    const apply = (target: Element | null) => {
      const el = target?.closest<HTMLElement>('[data-cursor], a, button, summary, label[for], input, select, textarea')
      const text = el?.dataset.cursor ?? ''
      const form = !!el?.matches('input, select, textarea')
      const next = form ? 'form' : text ? `t:${text}` : el ? 'link' : 'idle'
      if (next === mode) return
      mode = next
      if (word.current) word.current.textContent = text
      gsap.to(ring.current!.firstElementChild, { scale: text ? 1 : el ? 0.62 : 0.4, opacity: form ? 0 : 1, backgroundColor: text ? 'rgba(220,195,149,1)' : 'rgba(220,195,149,0)', borderColor: text ? 'rgba(220,195,149,1)' : 'rgba(198,165,107,0.95)', duration: 0.45, ease: 'expo.out' })
      gsap.to(word.current, { opacity: text ? 1 : 0, duration: 0.2 })
      gsap.to(dot.current!.firstElementChild, { scale: text || form ? 0 : 1, duration: 0.25 })
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      if (!root.classList.contains('has-cursor')) { root.classList.add('has-cursor'); gsap.set(ring.current, { x: e.clientX, y: e.clientY }) ; gsap.to([ring.current, dot.current], { autoAlpha: 1, duration: 0.3 }) }
      rx(e.clientX); ry(e.clientY); setX(e.clientX); setY(e.clientY)
      apply(e.target as Element)
    }
    const down = () => gsap.to(ring.current!.firstElementChild, { scale: '*=0.85', duration: 0.15 })
    const up = () => { mode = ''; const at = document.querySelectorAll(':hover'); apply(at[at.length - 1] ?? null) }
    // A click may open or close something under a pointer that does not move.
    let later = 0
    const click = () => { clearTimeout(later); later = window.setTimeout(up, 260) }
    const leave = () => { gsap.to([ring.current, dot.current], { autoAlpha: 0, duration: 0.2 }); root.classList.remove('has-cursor') }
    window.addEventListener('pointermove', move, { passive: true }); window.addEventListener('pointerdown', down); window.addEventListener('pointerup', up); window.addEventListener('click', click); window.addEventListener('keyup', click); root.addEventListener('mouseleave', leave)
    return () => { clearTimeout(later); window.removeEventListener('click', click); window.removeEventListener('keyup', click); window.removeEventListener('pointermove', move); window.removeEventListener('pointerdown', down); window.removeEventListener('pointerup', up); root.removeEventListener('mouseleave', leave); root.classList.remove('has-cursor') }
  }, [on])
  if (!on) return null
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[100] overflow-clip">
      <div ref={ring} className="invisible absolute -top-11 -left-11 h-22 w-22"><div className="grid h-full w-full scale-40 place-items-center rounded-full border-[1.5px] border-gold"><span ref={word} className="text-[0.8125rem] font-semibold text-night opacity-0" /></div></div>
      <div ref={dot} className="invisible absolute -top-[3px] -left-[3px] h-1.5 w-1.5"><div className="h-full w-full rounded-full bg-gold" /></div>
    </div>
  )
}
