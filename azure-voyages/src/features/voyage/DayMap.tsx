import { useMemo, useRef, useState } from 'react'
import { Picture } from '@/components/Picture'
import { Chart } from '@/features/map/Chart'
import { useMedia } from '@/hooks/useMedia'
import { useGsap } from '@/hooks/useGsap'
import { port } from '@/data/ports'
import type { Itinerary } from '@/data/types'
import { cx } from '@/lib/format'
import { ScrollTrigger, scrollToTarget } from '@/lib/motion'
import { t } from '@/lib/lang'

/** Position on the chart for every day. Days at sea are spread evenly between two ports. */
export function dayPositions(it: Itinerary): number[] {
  const out: number[] = []
  let stop = -1, last: string | null = null
  it.days.forEach((d, i) => {
    if (d.port) { if (d.port !== last) stop += 1; last = d.port; out.push(stop); return }
    let from = i, to = i
    while (from > 0 && !it.days[from - 1]!.port) from -= 1
    while (to < it.days.length - 1 && !it.days[to + 1]!.port) to += 1
    out.push(stop + (i - from + 1) / (to - from + 2))
  })
  return out
}

const SEA = [
  { image: 'deck-lounge', text: t('A day without a port. The spa and the theatre run a longer programme, and lunch is served outside until half past two.', 'День без порта. В спа и театре программа длиннее обычного, а обед на палубе подают до половины третьего.') },
  { image: 'library', text: t('Lectures at 10:30 and 15:00, usually about the next port. The library lends books until the last evening.', 'Лекции в 10:30 и 15:00, чаще всего о следующем порте. Книги из библиотеки можно держать до последнего вечера.') },
  { image: 'bow-sunset', text: t('Most guests are on the open decks by late afternoon. The daily programme gives the exact time of sunset.', 'К концу дня почти все выходят на открытые палубы. Точное время заката есть в программе дня.') },
  { image: 'deck-rail', text: t('A good day for the restaurants that are busy when the ship is in port. Tables for lunch are easy to get.', 'Хороший день для ресторанов, где в портовые дни трудно найти место. На обед стол дают легко.') },
]

/** 'At sea, entering the Elbe at night' becomes 'Entering the Elbe at night'. */
const seaNote = (note = '') => { const t = note.replace(/^(At sea|В\sморе)(,| and)?\s*/, ''); return t && t[0]!.toUpperCase() + t.slice(1) }

/** The voyage day by day. Scrolling the days moves the ship, choosing a port on the chart opens its day. */
export function DayMap({ it }: { it: Itinerary }) {
  const positions = useMemo(() => dayPositions(it), [it])
  const [day, setDay] = useState(0)
  const [close, setClose] = useState(false)
  const wide = useMedia('(min-width: 64rem)')
  const list = useRef<HTMLOListElement>(null)
  const ref = useGsap<HTMLElement>((el) => {
    const line = window.matchMedia('(min-width: 64rem)').matches ? '52%' : '72%'
    el.querySelectorAll<HTMLElement>('[data-day]').forEach((d, i) => ScrollTrigger.create({ trigger: d, start: `top ${line}`, end: `bottom ${line}`, onToggle: (s) => s.isActive && setDay(i) }))
  }, [it.slug, wide])
  const goTo = (i: number) => { const el = list.current?.children[i] as HTMLElement | undefined; if (el) scrollToTarget(el, -window.innerHeight * (wide ? 0.2 : 0.5)) }
  const seaDay = (i: number) => SEA[it.days.slice(0, i).filter((x) => !x.port).length % SEA.length]!
  return (
    <section ref={ref} className="on-dark relative bg-navy text-warm lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]" aria-labelledby="days">
      <div className="z-10 h-[46svh] bg-navy max-lg:sticky max-lg:top-0 lg:order-2 lg:h-auto">
        <div className="relative h-full lg:sticky lg:top-0 lg:h-svh">
          <Chart slug={it.slug} position={positions[day]!} close={close} onPort={(_, stop) => goTo(positions.indexOf(stop))} inset={wide ? { top: 110, right: 90, bottom: 90, left: 70 } : { top: 80, right: 64, bottom: 56, left: 40 }} className="h-full" />
          <button type="button" onClick={() => setClose(!close)} className="absolute right-4 bottom-3 h-11 border border-warm/35 bg-navy/70 px-4 text-[0.875rem] transition-colors hover:border-warm lg:right-8 lg:bottom-8">{close ? t('Show whole route', 'Весь маршрут') : t('Follow the ship', 'Следить за кораблём')}</button>
        </div>
      </div>
      <div className="relative px-[clamp(1.25rem,4.6vw,5.5rem)] pt-14 pb-[16vh] lg:pt-[16vh]">
        <h2 id="days" className="t-1 mb-10 lg:mb-[12vh]">{t('Day by day', 'День за днём')}</h2>
        <ol ref={list}>
          {it.days.map((d, i) => {
            const p = d.port ? port(d.port) : null, on = i === day, sea = seaDay(i)
            const first = i === 0, last = i === it.days.length - 1
            const facts = (p ? [p.country, !first && d.arrive && t(`Arrive ${d.arrive}`, `Приход ${d.arrive}`), !last && d.depart && t(`Depart ${d.depart}`, `Отход ${d.depart}`), p.tender && t('Ashore by tender', 'На берег катером'), d.note] : [seaNote(d.note)]).filter((f): f is string => !!f)
            return (
              <li key={i} data-day className={cx('hair border-t py-8 transition-opacity duration-500 lg:py-10', on ? 'opacity-100' : 'opacity-55')} aria-current={on ? 'step' : undefined}>
                <div className="flex items-baseline justify-between gap-6"><h3 className="t-2">{p ? p.name : t('At sea', 'В море')}</h3><p className="num shrink-0 text-silver">{t('Day ', 'День ')}{i + 1}</p></div>
                {facts.length > 0 && <p className="num mt-2 flex flex-wrap gap-x-6 text-silver">{facts.map((f) => <span key={f}>{f}</span>)}</p>}
                <div className="mt-5 aspect-[16/9] overflow-hidden"><div className={cx('h-full w-full transition-transform duration-[1600ms] ease-[var(--ease-out)]', on ? 'scale-100' : 'scale-[1.12]')}><Picture name={p ? p.image : sea.image} sizes="(min-width: 64rem) 38vw, 92vw" /></div></div>
                <p className="mt-5 max-w-[58ch]">{p ? p.info : sea.text}</p>
                {p && !last && <p className="mt-3 max-w-[58ch] text-silver">{p.tip}</p>}
                {last && <p className="mt-3 max-w-[58ch] text-silver">{t('Breakfast is served as usual. Please leave the cabin by 09:00. Your luggage is waiting in the terminal.', 'Завтрак как обычно. Каюту нужно освободить до 09:00, багаж ждёт вас в терминале.')}</p>}
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
