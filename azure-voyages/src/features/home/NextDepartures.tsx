import { useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Mask } from '@/components/motion'
import { Picture } from '@/components/Picture'
import { departurePort, itinerary } from '@/data/itineraries'
import { fromPort } from '@/data/ports'
import { SAILINGS, type Sailing } from '@/data/sailings'
import { ship } from '@/data/ships'
import { dateMedium, plural, price } from '@/lib/format'
import { finePointer, gsap } from '@/lib/motion'
import { t } from '@/lib/lang'

/** The next departure of eight different routes. A photograph follows the pointer along the rows. */
export function NextDepartures() {
  const rows = useMemo(() => { const seen = new Set<string>(); return SAILINGS.filter((s) => !seen.has(s.itinerary) && seen.add(s.itinerary)).slice(0, 8) }, [])
  const float = useRef<HTMLDivElement>(null)
  const show = (i: number) => { if (finePointer()) { gsap.to(float.current, { autoAlpha: 1, scale: 1, duration: 0.4, ease: 'expo.out' }); gsap.to(float.current!.firstElementChild, { yPercent: (-100 * i) / rows.length, duration: 0.75, ease: 'expo.out' }) } }
  const move = (e: React.PointerEvent) => { if (e.pointerType === 'mouse') gsap.to(float.current, { x: e.clientX, y: e.clientY, duration: 0.7, ease: 'power3.out', overwrite: 'auto' }) }
  return (
    <section className="relative bg-warm py-[14vh]" aria-labelledby="next-title">
      <div className="shell">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6"><Mask id="next-title" className="t-1 max-w-[11ch]">{t('Upcoming departures', 'Ближайшие отправления')}</Mask><Link to="/voyages" className="btn btn-line">{t('All departures', 'Все даты')}</Link></div>
        <ul onPointerMove={move} onPointerLeave={() => gsap.to(float.current, { autoAlpha: 0, scale: 0.85, duration: 0.3 })}>
          {rows.map((s, i) => <Row key={s.id} s={s} onEnter={() => show(i)} />)}
        </ul>
        <p className="mt-6 text-[0.9375rem] text-muted">{t('Demonstration dates and prices, per person with two sharing, including port charges, taxes and service.', 'Даты и цены показаны для примера. Цена за человека при двух гостях в каюте, портовые сборы, налоги и обслуживание включены.')}</p>
      </div>
      <div ref={float} aria-hidden="true" className="pointer-events-none invisible fixed top-0 left-0 z-30 -mt-24 ml-8 h-48 w-72 scale-90 overflow-hidden"><div>{rows.map((s) => <div key={s.id} className="h-48 w-72"><Picture name={itinerary(s.itinerary)!.image} sizes="288px" alt="" /></div>)}</div></div>
    </section>
  )
}

function Row({ s, onEnter }: { s: Sailing; onEnter: () => void }) {
  const it = itinerary(s.itinerary)!
  return (
    <li className="hair border-t last:border-b">
      <Link to={`/voyages/${it.slug}?sailing=${s.id}`} onPointerEnter={onEnter} className="group relative grid gap-x-8 gap-y-1 py-5 transition-colors lg:grid-cols-[10rem_1fr_13rem_8rem_9rem] lg:items-baseline lg:py-6">
        <span className="num text-muted">{dateMedium(s.departs)}</span>
        <span className="t-4 transition-transform duration-500 ease-[var(--ease-out)] lg:group-hover:translate-x-3">{it.name}</span>
        <span className="text-[0.9375rem] text-muted">{ship(s.ship)!.name}<span className="lg:hidden">, {fromPort(departurePort(it))}</span></span>
        <span className="num hidden text-[0.9375rem] text-muted lg:block">{plural(s.nights, 'night')}</span>
        <span className="num lg:text-right">{t('from', 'от')} {price(s.from)}<span className="text-muted lg:hidden">, {plural(s.nights, 'night')}</span></span>
      </Link>
    </li>
  )
}
