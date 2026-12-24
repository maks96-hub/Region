import { Link } from 'react-router-dom'
import { Picture } from '@/components/Picture'
import { cabin, CABIN_ORDER } from '@/data/cabins'
import { departurePort, itinerary, portsOf } from '@/data/itineraries'
import { fromPort, port } from '@/data/ports'
import type { Sailing } from '@/data/sailings'
import { ship } from '@/data/ships'
import type { CabinId } from '@/data/types'
import { cx, dateShort, dateWeekday, plural, price } from '@/lib/format'
import { priceFor } from '@/services/booking'
import { t } from '@/lib/lang'

/** One departure in the search results. */
export function SailingCard({ s, cabinType }: { s: Sailing; cabinType?: CabinId }) {
  const it = itinerary(s.itinerary)!
  const to = `/voyages/${it.slug}?sailing=${s.id}${cabinType ? `&cabin=${cabinType}` : ''}`
  const ports = portsOf(it).map((p) => port(p).name)
  return (
    <article className="group relative grid gap-x-8 gap-y-5 border-t border-line py-7 md:grid-cols-[15rem_1fr] xl:grid-cols-[19rem_1fr_14rem]">
      <div className="aspect-[16/10] overflow-hidden md:aspect-[4/3]"><Picture name={it.image} sizes="(min-width: 80rem) 19rem, (min-width: 48rem) 15rem, 92vw" alt="" imgClassName="transition-[transform,opacity] duration-[1200ms] ease-[var(--ease-out)] group-hover:scale-[1.06]" /></div>
      <div className="min-w-0">
        <p className="num text-[0.9375rem]">{dateWeekday(s.departs)}{t(' to ', ' – ')}{dateShort(s.returns)}</p>
        <h3 className="t-3 mt-1"><Link to={to} className="after:absolute after:inset-0 after:content-['']">{it.name}</Link></h3>
        <p className="mt-1.5 text-muted">{ship(s.ship)!.name}, {plural(s.nights, 'night')} {fromPort(departurePort(it))}</p>
        <p className="mt-3 max-w-[62ch] text-[0.9688rem]">{ports.join(', ')}</p>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-[0.875rem]" aria-label={t('Cabins', 'Каюты')}>
          {CABIN_ORDER.map((id) => { const o = s.offers.find((x) => x.cabin === id); if (!o) return null; const full = o.availability === 'waitlist'; return <li key={id} className={cx('flex items-center gap-2', full && 'text-muted line-through')}><span aria-hidden="true" className={cx('h-2 w-2 rounded-full', full ? 'border border-muted' : o.availability === 'few' ? 'bg-gold' : 'bg-sea')} />{cabin(id)!.name}{full ? <span className="sr">{t(' (sold out)', ' (мест нет)')}</span> : o.availability === 'few' ? t(`, ${o.left} left`, `, осталось ${o.left}`) : ''}</li> })}
        </ul>
      </div>
      <div className="flex items-end justify-between gap-4 md:col-start-2 xl:col-start-auto xl:flex-col xl:items-end xl:justify-between xl:text-right">
        <p className="num"><span className="block text-[0.9375rem] text-muted">{cabinType ? cabin(cabinType)!.name : t('from', 'от')}</span><span className="t-3">{price(priceFor(s, cabinType))}</span><span className="block text-[0.875rem] text-muted">{t('per person', 'за человека')}</span></p>
        <span className="btn btn-line">{t('View voyage', 'О круизе')}</span>
      </div>
    </article>
  )
}
