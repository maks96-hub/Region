import { useCallback, useEffect, useRef, useState, type PointerEvent as RPE } from 'react'
import { Arrow } from '../components/Dialog'
import { DishDialog } from '../components/DishDialog'
import { Button } from '../components/Button'
import { Photo } from '../components/Photo'
import { allergens, dishById, dishes, euro, type Dish } from '../data/menu'
import { prefersReduced } from '../lib/env'
import { gsap } from '../lib/gsap'

const groups = [
  { id: 'starters', name: 'Starters', dishes: ['scallops', 'burrata', 'octopus'] },
  { id: 'mains', name: 'Main Courses', dishes: ['filetto', 'lamb', 'aubergine', 'duck'] },
  { id: 'seafood', name: 'Seafood', dishes: ['prawns', 'cod', 'zander'] },
  { id: 'desserts', name: 'Desserts', dishes: ['dome', 'tiramisu', 'bunet'] },
  { id: 'drinks', name: 'Signature Drinks', dishes: ['negroni', 'grappa-sour', 'spritz'] },
].map((g) => ({ ...g, dishes: g.dishes.map((d) => dishById(d)!) }))
const flat = groups.flatMap((g) => g.dishes)

// ритм ленты: высота снимка в долях экрана и отступ сверху
const rhythm = [
  { h: 60, top: 0 }, { h: 44, top: 12 }, { h: 52, top: 3 },
  { h: 48, top: 9 }, { h: 60, top: 0 }, { h: 42, top: 15 },
]

/** Горизонтальная лента: тянется мышью, листается пальцем, стрелками и по категориям. */
export function Gallery() {
  const strip = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLSpanElement>(null)
  const [current, setCurrent] = useState('starters')
  const [ends, setEnds] = useState({ start: true, end: false })
  const [open, setOpen] = useState<Dish | null>(null)
  const drag = useRef({ on: false, x: 0, v: 0, moved: 0, t: 0 })

  const sync = useCallback(() => {
    const el = strip.current
    if (!el) return
    const max = el.scrollWidth - el.clientWidth
    const p = max ? el.scrollLeft / max : 0
    if (bar.current) bar.current.style.transform = `scaleX(${0.06 + p * 0.94})`
    setEnds((e) => {
      const n = { start: el.scrollLeft < 8, end: el.scrollLeft > max - 8 }
      return n.start === e.start && n.end === e.end ? e : n
    })
    const mid = el.scrollLeft + el.clientWidth * (0.12 + p * 0.76)
    let c = groups[0].id
    el.querySelectorAll<HTMLElement>('[data-group]').forEach((g) => { if (g.offsetLeft <= mid) c = g.dataset.group! })
    setCurrent(c)
    if (prefersReduced()) return
    el.querySelectorAll<HTMLElement>('[data-shift]').forEach((n) => {
      const r = n.parentElement!.getBoundingClientRect()
      const d = (r.left + r.width / 2 - innerWidth / 2) / innerWidth
      n.style.transform = `translate3d(${(-d * 7).toFixed(2)}%,0,0)`
    })
  }, [])

  useEffect(() => {
    const el = strip.current!
    sync()
    el.addEventListener('scroll', sync, { passive: true })
    window.addEventListener('resize', sync)
    const tick = () => {
      const d = drag.current
      if (d.on || Math.abs(d.v) < 0.15) return
      el.scrollLeft -= d.v
      d.v *= 0.94
    }
    gsap.ticker.add(tick)
    return () => { el.removeEventListener('scroll', sync); window.removeEventListener('resize', sync); gsap.ticker.remove(tick) }
  }, [sync])

  const to = (x: number) => {
    const el = strip.current!
    drag.current.v = 0
    const o = { x: el.scrollLeft }
    gsap.killTweensOf(el)
    if (prefersReduced()) { el.scrollLeft = x; return }
    gsap.to(o, { x: Math.max(0, Math.min(x, el.scrollWidth - el.clientWidth)), duration: 1.1, ease: 'power3.inOut', onUpdate: () => { el.scrollLeft = o.x } })
  }
  const page = (n: number) => to(strip.current!.scrollLeft + n * strip.current!.clientWidth * 0.62)
  const jump = (id: string) => {
    const g = strip.current!.querySelector<HTMLElement>(`[data-group="${id}"]`)!
    to(g.offsetLeft - parseFloat(getComputedStyle(strip.current!).paddingLeft))
  }

  const down = (e: RPE) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    drag.current = { on: true, x: e.clientX, v: 0, moved: 0, t: 0 }
  }
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const d = drag.current
      if (!d.on) return
      const dx = e.clientX - d.x
      d.x = e.clientX
      d.moved += Math.abs(dx)
      d.v = d.v * 0.4 + dx * 0.6
      strip.current!.scrollLeft -= dx
    }
    const up = () => { drag.current.on = false }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up) }
  }, [])

  let n = 0
  return (
    <section id="signature" className="relative overflow-hidden bg-coal pb-[clamp(64px,6vw,100px)] pt-[clamp(72px,7vw,110px)]" aria-label="Signature menu">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-10 gap-y-5 lg:flex-nowrap lg:gap-x-[2.6vw]">
        <h2 className="t-h2 lg:whitespace-nowrap">What people order</h2>
        <div className="flex shrink-0 gap-1.5 lg:order-3">
          <button type="button" onClick={() => page(-1)} disabled={ends.start} aria-label="Scroll back" className="grid size-13 place-items-center border border-cream/25 transition-colors duration-300 hover:bg-cream hover:text-ink disabled:opacity-30"><Arrow dir="left" /></button>
          <button type="button" onClick={() => page(1)} disabled={ends.end} aria-label="Scroll forward" className="grid size-13 place-items-center border border-cream/25 transition-colors duration-300 hover:bg-cream hover:text-ink disabled:opacity-30"><Arrow /></button>
        </div>
        <div className="no-bar -mx-[var(--gutter)] flex w-[calc(100%+2*var(--gutter))] gap-x-7 overflow-x-auto whitespace-nowrap px-[var(--gutter)] lg:mx-0 lg:ml-auto lg:w-auto lg:min-w-0 lg:gap-x-[1.8vw] lg:px-0" role="group" aria-label="Categories">
          {groups.map((g) => (
            <button key={g.id} type="button" onClick={() => jump(g.id)} aria-pressed={current === g.id} className={`link h-11 shrink-0 transition-opacity duration-300 ${current === g.id ? 'link-on' : 'opacity-65 hover:opacity-100'}`}>{g.name}</button>
          ))}
        </div>
      </div>

      <div ref={strip} onPointerDown={down} data-cursor="Drag" className="no-bar mt-9 flex touch-pan-x touch-pan-y select-none overflow-x-auto px-[var(--gutter)] pb-2" tabIndex={-1}>
        {groups.map((g) => (
          <div key={g.id} data-group={g.id} role="group" aria-label={g.name} className="flex shrink-0">
            {g.dishes.map((d) => {
              const r = rhythm[n++ % rhythm.length]
              return (
                <article key={d.id} className="mr-[clamp(18px,3vw,54px)] shrink-0" style={{ paddingTop: `calc(${r.top} * min(0.93svh, 9px))` }}>
                  <button type="button" onClick={() => { if (drag.current.moved < 7) setOpen(d) }} data-cursor="View" className="group block text-left" style={{ width: `calc(${r.h} * 0.8 * clamp(6.2px, 0.93svh, 9.4px))` }}>
                    <span className="relative block aspect-[4/5] overflow-hidden">
                      <span data-shift className="absolute inset-y-0 -inset-x-[7%] block">
                        <span className="block size-full transition-transform duration-[1200ms] ease-out-soft group-hover:scale-[1.06]">
                          <Photo name={d.id} alt={`${d.name}: ${d.line}`} ratio="fill" className="size-full" sizes="(min-width: 768px) 34vw, 78vw" />
                        </span>
                      </span>
                      <span className="absolute inset-x-0 bottom-0 hidden translate-y-full bg-ink/92 p-5 transition-transform duration-700 ease-out-soft group-hover:translate-y-0 group-focus-visible:translate-y-0 md:block">
                        <span className="t-small block">{d.ingredients.join(', ')}</span>
                        <span className="t-small num mt-2 block text-sand">{d.portion}{d.allergens.length ? `. Contains ${d.allergens.map((a) => allergens[a].toLowerCase()).join(', ')}` : ''}</span>
                      </span>
                    </span>
                    <span className="mt-4 flex items-baseline justify-between gap-4">
                      <span className="font-display text-[1.5rem] leading-tight">{d.name}</span>
                      <span className="num font-display text-[1.35rem]">{euro(d.price)}</span>
                    </span>
                    <span className="t-small mt-1 block text-sand">{d.line}</span>
                  </button>
                </article>
              )
            })}
          </div>
        ))}
        <div className="flex w-[min(70vw,320px)] shrink-0 flex-col justify-center gap-6 pr-[var(--gutter)]">
          <p className="font-display text-3xl leading-tight">The other {dishes.length - flat.length} are on the full menu.</p>
          <Button to="/menu" className="self-start">Open the menu</Button>
        </div>
      </div>
      <div className="wrap mt-10"><div className="h-px bg-cream/15"><span ref={bar} className="block h-px origin-left bg-brass" /></div></div>
      <DishDialog dish={open} list={flat} onChange={setOpen} onClose={() => setOpen(null)} />
    </section>
  )
}
