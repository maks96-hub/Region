import { useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { DishDialog } from '../components/DishDialog'
import { dishById, type Dish } from '../data/menu'
import { inSeason, months, produce, spans } from '../data/season'
import { prefersReduced } from '../lib/env'
import { gsap, useGSAP } from '../lib/gsap'
import { munichNow } from '../lib/time'

/** Календарь продуктов: месяц выбирается наведением, нажатием или стрелками. */
export function Season() {
  const ref = useRef<HTMLElement>(null)
  const now = munichNow().month
  const [month, setMonth] = useState(now)
  const [open, setOpen] = useState<Dish | null>(null)
  const list = useMemo(() => produce.filter((p) => inSeason(p, month)), [month])
  const dishes = useMemo(() => [...new Set(produce.map((p) => p.dish))].map((d) => dishById(d)!), [])

  useGSAP(
    () => {
      if (prefersReduced()) return
      gsap.from('[data-bar]', { scaleX: 0, duration: 1.3, ease: 'power3.inOut', stagger: 0.05, scrollTrigger: { trigger: '[data-chart]', start: 'top 78%', once: true } })
    },
    { scope: ref },
  )

  return (
    <section ref={ref} className="relative bg-ink py-[clamp(90px,10vw,170px)]" aria-label="What is in season">
      <div className="wrap grid gap-x-[5vw] gap-y-12 lg:grid-cols-[minmax(0,32fr)_minmax(0,68fr)]">
        <div className="flex flex-col">
          <h2 className="text-sand">
            <span className="t-lead font-sans">{month === now ? 'In the kitchen this month' : 'What we cook with in'}</span>
            <span className="relative mt-2 lg:-mr-8 block overflow-hidden pb-[0.2em] font-display text-[clamp(3rem,5.3vw,5.9rem)] leading-none tracking-[-0.028em] text-cream" aria-live="polite">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={month} className="block" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '-100%' }} transition={{ duration: 0.6, ease: [0.19, 1, 0.22, 1] }}>{months[month - 1]}</motion.span>
              </AnimatePresence>
            </span>
          </h2>
          <ul className="mt-6 min-h-[22rem]">
            <AnimatePresence mode="popLayout" initial={false}>
              {list.map((p) => (
                <motion.li key={p.name} layout initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.45, ease: [0.19, 1, 0.22, 1] }} className="border-t border-cream/15 py-3.5">
                  <p className="font-display text-[1.45rem] leading-tight">{p.name}</p>
                  <p className="t-small mt-1 max-w-[40ch] text-sand">{p.now}</p>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>

        <div data-chart className="self-end" onPointerLeave={(e) => e.pointerType === 'mouse' && setMonth(now)}>
          <div className="relative">
            <div className="grid grid-cols-12 sm:ml-[190px]">
              {months.map((m, i) => (
                <button key={m} type="button" aria-label={m} aria-pressed={month === i + 1} onPointerEnter={(e) => e.pointerType === 'mouse' && setMonth(i + 1)} onFocus={() => setMonth(i + 1)} onClick={() => setMonth(i + 1)} className={`relative z-10 h-12 text-[0.92rem] transition-colors duration-300 ${month === i + 1 ? 'text-brass' : 'text-sand'}`}>
                  <span className="max-md:hidden">{m.slice(0, 3)}</span><span className="md:hidden">{m[0]}</span>
                </button>
              ))}
            </div>
            <div className="pointer-events-none absolute inset-y-0 left-0 right-0 sm:left-[190px]" aria-hidden="true">
              <div className="h-full w-1/12 bg-brass/14 transition-transform duration-500 ease-out-soft" style={{ transform: `translateX(${(month - 1) * 100}%)` }} />
            </div>
            <ul>
              {produce.map((p) => {
                const on = inSeason(p, month)
                return (
                  <li key={p.name}>
                    <button type="button" data-cursor="Dish" onClick={() => setOpen(dishById(p.dish)!)} aria-label={`${p.name}, from ${p.source}. In the dish ${dishById(p.dish)!.name}`} className={`group relative grid w-full border-t border-cream/12 py-2.5 text-left transition-opacity duration-500 sm:h-[52px] sm:grid-cols-[190px_1fr] sm:items-center sm:py-0 ${on ? '' : 'opacity-50 hover:opacity-100'}`}>
                      <span className="pr-3 max-sm:pb-2">{p.name}</span>
                      <span className="relative block h-[9px]">
                        {spans(p).map(([a, b]) => (
                          <span key={a} data-bar className={`absolute inset-y-0 origin-left transition-colors duration-500 group-hover:bg-brass ${on ? 'bg-brass' : 'bg-walnut'}`} style={{ left: `${((a - 1) / 12) * 100}%`, width: `${((b - a + 1) / 12) * 100}%` }} />
                        ))}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      </div>
      <DishDialog dish={open} list={dishes} onChange={setOpen} onClose={() => setOpen(null)} />
    </section>
  )
}
