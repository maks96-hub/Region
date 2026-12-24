import { lazy, Suspense, useCallback, useEffect, useRef, useState, type PointerEvent as RPE } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Button } from '../components/Button'
import { Photo } from '../components/Photo'
import { pins, steps } from '../data/filetto'
import { dishById, euro } from '../data/menu'
import { useDesktop, useReducedMotion } from '../lib/env'
import { ScrollTrigger } from '../lib/gsap'
import { Guard, retry } from '../lib/load'
import { useScroll } from '../lib/smooth'
import type { DishControl } from '../three/DishScene'

/** Код сцены и модель грузятся вместе, одним обещанием; при обрыве связи пробуют ещё раз. */
let scene: Promise<typeof import('../three/DishScene')> | null = null
const fetchScene = () => (scene ??= (async () => {
  const model = retry(async () => {
    const r = await fetch('/models/filetto.glb')
    if (!r.ok) throw new Error(`model ${r.status}`)
    await r.arrayBuffer()
  })
  const [m] = await Promise.all([retry(() => import('../three/DishScene')), model])
  return m
})().catch((e) => { scene = null; throw e }))
const DishScene = lazy(fetchScene)
const STAGES = steps.length + 2
/** Сколько прокрутки (в % высоты экрана) занимает один продукт. Меньше число, быстрее сборка. */
const STEP = 42
/** Сборка начинается чуть раньше, чем секция встанет на место: пустая тарелка не задерживает. */
const LEAD = 26
const filetto = dishById('filetto')!

const hasGL = () => {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

/** Главное блюдо собирается на глазах: прокрутка кладёт на тарелку по одному продукту. */
export function DishSection() {
  const section = useRef<HTMLElement>(null)
  const control = useRef<DishControl>({ progress: 0, spin: 0, velocity: 0, dragging: false, active: null })
  const pinRefs = useRef<(HTMLElement | null)[]>([])
  const reduced = useReducedMotion()
  const wide = useDesktop()
  const { scrollTo } = useScroll()
  const [near, setNear] = useState(false)
  const [inView, setInView] = useState(false)
  const [ready, setReady] = useState(false)
  const [gl, setGl] = useState(hasGL)
  const [stage, setStage] = useState(0)
  const [active, setActive] = useState<string | null>(null)

  const still = reduced
  const final = still || stage === STAGES - 1

  // сцена подгружается заранее, как только первый экран готов: к тарелке она уже на месте
  useEffect(() => {
    if (!gl || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return
    const t = window.setTimeout(() => { fetchScene().catch(() => {}) }, 2200)
    return () => window.clearTimeout(t)
  }, [gl])

  useEffect(() => {
    const el = section.current!
    const a = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); a.disconnect() } }, { rootMargin: '120% 0px' })
    const b = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: '-4px 0px' })
    a.observe(el)
    b.observe(el)
    return () => { a.disconnect(); b.disconnect() }
  }, [])

  useEffect(() => {
    if (still) { control.current.progress = 1; return }
    const st = ScrollTrigger.create({
      trigger: section.current, start: `top ${LEAD}%`, end: 'bottom bottom',
      onUpdate: (s) => {
        control.current.progress = s.progress
        setStage(Math.min(STAGES - 1, Math.floor(s.progress * (STAGES - 0.001))))
      },
    })
    return () => st.kill()
  }, [still])

  const hover = useCallback((id: string | null) => { control.current.active = id; setActive(id) }, [])
  useEffect(() => { if (!final) hover(null) }, [final, hover])
  const onReady = useCallback(() => setReady(true), [])

  const jump = (i: number) => {
    const el = section.current!
    const top = el.getBoundingClientRect().top + window.scrollY
    const from = top - (LEAD / 100) * window.innerHeight
    const to = top + el.offsetHeight - window.innerHeight
    scrollTo(from + ((i + 0.55) / STAGES) * (to - from))
  }

  // вращение рукой
  const drag = useRef({ x: 0, t: 0 })
  const down = (e: RPE) => {
    if (!final || (e.target as Element).closest('button, a')) return
    hover(null)
    drag.current = { x: e.clientX, t: performance.now() }
    control.current.dragging = true
    ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
  }
  const move = (e: RPE) => {
    const c = control.current
    if (!c.dragging) return
    const now = performance.now()
    const dx = ((e.clientX - drag.current.x) / window.innerWidth) * 6
    c.spin += dx
    c.velocity = (dx / Math.max(8, now - drag.current.t)) * 1000
    drag.current = { x: e.clientX, t: now }
  }
  const up = () => { control.current.dragging = false }

  const step = stage >= 1 && stage <= steps.length ? steps[stage - 1] : null
  const shown = active ? steps.find((s) => s.id === active) : null

  return (
    <section ref={section} id="dish" aria-label="Filetto all’Amarone, how the dish is put together" className="relative bg-ink" style={{ height: still ? '100svh' : `${100 + STAGES * STEP - LEAD}svh` }}>
      <div
        className={`grain sticky top-0 h-[100svh] overflow-hidden ${final ? 'cursor-grab select-none active:cursor-grabbing' : ''}`}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        data-cursor={final ? 'Turn' : undefined}
      >
        {/* снимок этой же тарелки, пока сцена загружается */}
        {gl && !still && (
          <picture aria-hidden="true" className={`pointer-events-none absolute inset-0 transition-opacity duration-[900ms] ${ready ? 'opacity-0' : ''}`}>
            <source srcSet="/img/plate-wide.webp" media="(min-width: 1024px)" />
            <img src="/img/plate-tall.webp" alt="" className="size-full object-cover" decoding="async" />
          </picture>
        )}
        {gl ? (
          <div className={`absolute inset-0 transition-opacity duration-[900ms] ${ready ? '' : 'opacity-0'}`}>
            {near && (
              <Guard fallback={null} onFail={() => setGl(false)}>
              <Suspense fallback={null}>
                <DishScene control={control} running={inView} still={still} pinRefs={pinRefs} onHover={hover} onReady={onReady} />
              </Suspense>
              </Guard>
            )}
          </div>
        ) : (
          <div className="absolute inset-y-0 right-0 w-full lg:w-[58%]"><Photo name="filetto" alt="Beef fillet with morels and Amarone jus on a dark plate" ratio="fill" className="size-full" sizes="60vw" /></div>
        )}

        {/* затемнение под текстом: тарелка заходит под него */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,var(--color-ink)_14%,transparent_52%)] lg:bg-[linear-gradient(to_right,var(--color-ink)_8%,rgb(12_9_7/0.72)_30%,transparent_52%)]" />

        {/* текст шага */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 px-[var(--gutter)] pb-[clamp(28px,5vh,56px)] lg:inset-y-0 lg:right-auto lg:flex lg:w-[42%] lg:flex-col lg:justify-center lg:pb-0">
          <div className="grid items-end lg:items-center">
            <AnimatePresence initial={false}>
              {step && !still && (
                <motion.div key={step.id} className="col-start-1 row-start-1" initial={{ opacity: 0, y: 44 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -34 }} transition={{ duration: 0.7, ease: [0.19, 1, 0.22, 1] }}>
                  <h3 className="t-h1">{step.name}</h3>
                  <p className="t-lead mt-5 max-w-[34ch] text-sand">{step.text}</p>
                </motion.div>
              )}
              {stage === 0 && !still && (
                <motion.div key="intro" className="col-start-1 row-start-1" exit={{ opacity: 0, y: -34 }} transition={{ duration: 0.6 }}>
                  <h2 className="t-h1">Filetto all’Amarone, one part at a time</h2>
                  <p className="t-lead mt-5 max-w-[36ch] text-sand">Six moves and about four minutes at the pass. Scroll and we will plate it.</p>
                </motion.div>
              )}
              {final && (
                <motion.div key="final" className="pointer-events-auto col-start-1 row-start-1" initial={{ opacity: 0, y: still ? 0 : 44 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} transition={{ duration: 0.8, ease: [0.19, 1, 0.22, 1] }}>
                  {shown && !wide ? (
                    // узкий экран: рассказ о продукте встаёт на место подписи и не закрывает тарелку
                    <motion.div key={shown.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
                      <h3 className="t-h1">{shown.name}</h3>
                      <p className="t-lead mt-5 max-w-[36ch] text-sand">{shown.text}</p>
                    </motion.div>
                  ) : (
                    <>
                      <h3 className="t-h1">Ready to go out</h3>
                      <p className="t-lead num mt-5 max-w-[36ch] text-sand">
                        {filetto.portion}, {euro(filetto.price)}, with a glass of {filetto.pairing}.{gl && ` Turn the plate, or ${wide ? 'point at anything on it' : 'tap a point'}.`}
                      </p>
                    </>
                  )}
                  <div className="mt-7"><Button to="/menu?dish=filetto">See it on the menu</Button></div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* точки на блюде */}
        {gl && ready && (
          <ul className={`transition-opacity duration-700 ${final ? '' : 'pointer-events-none opacity-0'}`} aria-label="Ingredients on the plate" aria-hidden={!final}>
            {pins.map((p, i) => {
              const s = steps.find((x) => x.id === p.step)!
              const on = active === p.step
              return (
                <li key={p.step} ref={(n) => { pinRefs.current[i] = n }} className={`group/pin absolute left-0 top-0 ${on ? 'z-10' : ''}`}>
                  <button
                    type="button" tabIndex={final ? 0 : -1} aria-expanded={on} aria-label={`${s.name}: ${s.text}`}
                    className="absolute -left-[22px] -top-[22px] grid size-11 place-items-center"
                    onPointerEnter={(e) => e.pointerType === 'mouse' && hover(p.step)} onPointerLeave={(e) => e.pointerType === 'mouse' && hover(null)}
                    onFocus={() => hover(p.step)} onBlur={() => hover(null)} onClick={() => hover(p.step)}
                  >
                    <span className={`block rounded-full border border-cream transition-all duration-500 ease-out-soft ${on ? 'size-8 bg-cream/20' : 'size-3.5 bg-cream/85'}`} />
                  </button>
                  <div className={`pointer-events-none absolute top-0 hidden w-[270px] -translate-y-1/2 bg-ink/90 p-5 transition-[opacity,translate] duration-500 ease-out-soft group-data-[side=left]/pin:right-9 group-data-[side=right]/pin:left-9 lg:block ${on ? 'opacity-100' : 'opacity-0 group-data-[side=left]/pin:translate-x-3 group-data-[side=right]/pin:-translate-x-3'}`}>
                    <p className="font-display text-2xl leading-tight">{s.name}</p>
                    <p className="t-small mt-2 text-sand">{s.text}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        )}

        {/* шкала сборки: показывает шаг и переносит к нему */}
        {!still && (
          <ol className="absolute bottom-[clamp(24px,5vh,48px)] left-[var(--gutter)] hidden items-end lg:flex" aria-label="Steps">
            {[...steps.map((s) => s.name), 'The plate'].map((name, i) => {
              const on = stage === i + 1
              return (
                <li key={name}>
                  <button type="button" onClick={() => jump(i + 1)} aria-label={name} aria-current={on ? 'step' : undefined} className="group/s relative flex h-10 items-end pr-2">
                    <span className="t-small pointer-events-none absolute bottom-7 left-0 whitespace-nowrap opacity-0 transition-opacity duration-300 group-hover/s:opacity-100 group-focus-visible/s:opacity-100">{name}</span>
                    <span className={`block h-px transition-all duration-700 ease-out-soft ${on ? 'w-16 bg-brass' : stage > i + 1 ? 'w-8 bg-cream/80' : 'w-8 bg-cream/30'}`} />
                  </button>
                </li>
              )
            })}
          </ol>
        )}
      </div>
    </section>
  )
}
