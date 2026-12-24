import { useState } from 'react'
import { AnimatePresence, motion, type PanInfo } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Arrow } from '@/components/Arrow'
import { Picture } from '@/components/Picture'
import { SHIPS } from '@/data/ships'
import { num } from '@/lib/format'
import { SKY } from './sky'
import { t } from '@/lib/lang'

const EASE = [0.76, 0, 0.24, 1] as const

/** One ship at a time. The name stands between the sky and the ship. */
export function FleetSlider() {
  const [[index, dir], go] = useState<[number, number]>([0, 1])
  const s = SHIPS[index]!
  const step = (d: number) => go(([i]) => [(i + d + SHIPS.length) % SHIPS.length, d])
  const drag = (_: unknown, info: PanInfo) => { if (Math.abs(info.offset.x) > 70 || Math.abs(info.velocity.x) > 500) step(info.offset.x < 0 ? 1 : -1) }
  return (
    <section className="relative overflow-clip bg-warm" aria-labelledby="fleet-title" aria-roledescription="carousel">
      <div className="shell flex flex-wrap items-end justify-between gap-6 pt-[14vh] pb-10">
        <h2 id="fleet-title" className="t-2">{t('The fleet', 'Наш флот')}</h2>
        <div className="flex flex-wrap gap-1 max-sm:gap-0">{SHIPS.map((x, i) => <button key={x.id} type="button" onClick={() => go([i, i > index ? 1 : -1])} aria-current={i === index} className="group px-1.5 py-3 text-[0.9375rem] xs:px-2.5 first:pl-0"><span className={i === index ? 'border-b border-ink pb-1' : 'pb-1 text-muted transition-colors group-hover:text-ink'}>{x.name.replace('Azure ', '')}</span></button>)}</div>
      </div>
      <motion.div className="relative h-[62svh] min-h-[25rem] touch-pan-y overflow-hidden select-none lg:h-[86svh]" drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.06} onDragEnd={drag} data-cursor={t('Drag', 'Листать')}>
        <AnimatePresence initial={false} custom={dir}>
          <motion.div key={s.id} custom={dir} className="absolute inset-0 overflow-hidden" style={{ background: SKY[s.id] }}
            variants={{ in: (d: number) => ({ clipPath: d > 0 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)', zIndex: 2 }), on: { clipPath: 'inset(0% 0% 0% 0%)', zIndex: 2 }, out: (d: number) => ({ x: d > 0 ? '-12%' : '12%', zIndex: 1 }) }} initial="in" animate="on" exit="out" transition={{ duration: 1.15, ease: EASE }}>
            <motion.p aria-hidden="true" className="absolute inset-x-0 top-[7%] text-center font-display text-[23vw] leading-none whitespace-nowrap text-warm lg:top-[3%] lg:text-[21vw]" initial={{ y: '22%' }} animate={{ y: 0 }} transition={{ duration: 1.6, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}>{s.name.replace('Azure ', '')}</motion.p>
            <motion.div className="absolute inset-0" initial={{ x: dir > 0 ? '14%' : '-14%', scale: 1.08 }} animate={{ x: 0, scale: 1 }} transition={{ duration: 1.7, ease: [0.16, 1, 0.3, 1] }}><Picture name={`${s.image}-cut`} sizes="(min-aspect-ratio: 16/9) 100vw, 178vh" className="!bg-transparent" position="50% 100%" alt={t(`${s.name} at sea`, `${s.name} в море`)} /></motion.div>
          </motion.div>
        </AnimatePresence>
      </motion.div>
      <div className="shell grid gap-x-12 gap-y-8 py-10 lg:grid-cols-[1.1fr_1.6fr_auto] lg:items-end lg:py-12" aria-live="polite">
        <div><h3 className="t-3">{s.name}</h3><p className="mt-1 max-w-[40ch] text-muted">{s.line}</p></div>
        <dl className="num grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-4 lg:max-xl:gap-x-5">{[[t('Guests', 'Гости'), num(s.guests)], [t('Decks', 'Палубы'), s.decks], [t('Restaurants', 'Рестораны'), s.restaurants.length], [t('Length', 'Длина'), `${s.length} ${t('m', 'м')}`]].map(([k, v]) => <div key={k}><dd className="t-3">{v}</dd><dt className="text-[0.9375rem] text-muted lg:max-xl:text-[0.8125rem]">{k}</dt></div>)}</dl>
        <div className="flex items-center gap-3">
          <Link to={`/fleet/${s.id}`} className="btn">{t('View ship', 'О корабле')}</Link>
          <button type="button" className="btn btn-line !px-4" onClick={() => step(-1)} aria-label={t('Previous ship', 'Предыдущий корабль')}><Arrow className="rotate-180" /></button>
          <button type="button" className="btn btn-line !px-4" onClick={() => step(1)} aria-label={t('Next ship', 'Следующий корабль')}><Arrow /></button>
        </div>
      </div>
    </section>
  )
}
