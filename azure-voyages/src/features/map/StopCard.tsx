import { AnimatePresence, motion } from 'framer-motion'
import { Picture } from '@/components/Picture'
import { portSequence } from '@/data/itineraries'
import { PORTS } from '@/data/ports'
import type { Itinerary } from '@/data/types'
import { t } from '@/lib/lang'

/** Days on which the ship is at a given stop of the sequence. */
export function stopDays(it: Itinerary, stop: number) {
  const out: { day: number; arrive?: string; depart?: string }[] = []
  let index = -1, last: string | null = null
  it.days.forEach((d, i) => { if (d.port && d.port !== last) { index += 1; last = d.port } if (d.port && index === stop) out.push({ day: i + 1, arrive: d.arrive, depart: d.depart }) })
  return out
}

export function stopTimes(it: Itinerary, stop: number): string {
  const days = stopDays(it, stop)
  if (!days.length) return ''
  const first = days[0]!, last = days.at(-1)!
  const label = days.length > 1 ? t(`Days ${first.day} to ${last.day}`, `Дни ${first.day}–${last.day}`) : t(`Day ${first.day}`, `День ${first.day}`)
  const arrive = first.day > 1 ? first.arrive : undefined, depart = last.day < it.days.length ? last.depart : undefined
  return `${label}${arrive ? t(`, arrive ${arrive}`, `, приход ${arrive}`) : ''}${depart ? t(`, depart ${depart}`, `, отход ${depart}`) : ''}`
}

/** Photograph, name and short facts for one port of a route. */
export function StopCard({ itinerary: it, stop, compact }: { itinerary: Itinerary; stop: number; compact?: boolean }) {
  const id = portSequence(it)[stop]
  const p = id ? PORTS[id] : undefined
  if (!p) return null
  return (
    <div aria-live="polite">
      <div className={compact ? 'relative aspect-[16/8] overflow-hidden' : 'relative aspect-[16/10] max-h-[25svh] w-full overflow-hidden'}>
        <AnimatePresence initial={false}>
          <motion.div key={p.id} className="absolute inset-0" initial={{ clipPath: 'inset(0% 0% 0% 100%)' }} animate={{ clipPath: 'inset(0% 0% 0% 0%)' }} exit={{ x: '-14%' }} transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }}><Picture name={p.image} sizes="(min-width: 64rem) 432px, 92vw" /></motion.div>
        </AnimatePresence>
      </div>
      <motion.div key={`${p.id}-${stop}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.15 }}>
        <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4"><h3 className="t-4">{p.name}</h3><p className="text-[0.9375rem] opacity-75">{p.country}</p></div>
        <p className="num mt-0.5 text-[0.9375rem] opacity-75">{stopTimes(it, stop)}</p>
        <p className="mt-2.5 text-[0.9688rem]">{p.info}</p>
        {!compact && <p className="mt-2.5 text-[0.9688rem]">{p.tip}</p>}
      </motion.div>
    </div>
  )
}
