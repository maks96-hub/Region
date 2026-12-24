import { Link } from 'react-router-dom'
import { departurePort, nights, portsOf } from '@/data/itineraries'
import { port } from '@/data/ports'
import { sailingsFor } from '@/data/sailings'
import { ship } from '@/data/ships'
import { lowestPrice } from '@/data/summary'
import type { Itinerary } from '@/data/types'
import { cx, dateMedium, plural, price } from '@/lib/format'
import { Uncover } from './motion'
import { Picture } from './Picture'
import { t } from '@/lib/lang'

/** One route as a wide editorial row. Used on destination and ship pages. */
export function RouteRow({ it, flip }: { it: Itinerary; flip?: boolean }) {
  const next = sailingsFor(it.slug)[0]
  return (
    <Link to={`/voyages/${it.slug}`} className="group grid items-center gap-x-[5vw] gap-y-6 lg:grid-cols-12" data-cursor={t('Open', 'Открыть')}>
      <div className={cx('aspect-[16/10] overflow-hidden lg:col-span-7', flip && 'lg:order-2 lg:col-start-6')}><Uncover from={flip ? 'right' : 'left'}><Picture name={it.image} sizes="(min-width: 64rem) 55vw, 92vw" imgClassName="transition-[transform,opacity] duration-[1400ms] ease-[var(--ease-out)] group-hover:scale-[1.05]" /></Uncover></div>
      <div className={cx('lg:col-span-5', flip && 'lg:order-1')}>
        <h3 className="t-2">{it.name}</h3>
        <p className="mt-4 max-w-[46ch]">{it.summary}</p>
        <dl className="num mt-6 grid max-w-md grid-cols-2 gap-x-6 gap-y-3 text-[0.9688rem]">
          {[[t('Length', 'Длительность'), plural(nights(it), 'night')], [t('Ship', 'Корабль'), ship(it.ship)!.name], [t('Starts in', 'Порт отправления'), port(departurePort(it)).name], [t('Ports', 'Порты'), String(portsOf(it).length)], [t('Next departure', 'Ближайшая дата'), next ? dateMedium(next.departs) : t('To be announced', 'Скоро объявим')], [t('Price', 'Цена'), t(`from ${price(lowestPrice([it]))}`, `от ${price(lowestPrice([it]))}`)]].map(([k, v]) => <div key={k} className="hair border-t pt-2"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>)}
        </dl>
        <span className="link mt-7">{t('Explore route', 'Подробнее о маршруте')}</span>
      </div>
    </Link>
  )
}
