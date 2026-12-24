import { Link } from 'react-router-dom'
import { Drift, Mask, Uncover } from '@/components/motion'
import { Picture } from '@/components/Picture'
import { DESTINATIONS } from '@/data/destinations'
import { itinerariesIn, lowestPrice, nightsText } from '@/data/summary'
import type { DestinationId } from '@/data/types'
import { cx, price } from '@/lib/format'
import { t } from '@/lib/lang'

/** Position of every region on the twelve-column page: deliberately uneven, like a printed spread. */
const SPREAD: { id: DestinationId; cell: string; frame: string; from: 'up' | 'left' | 'right'; drift: number; sizes: string }[] = [
  { id: 'mediterranean', cell: 'lg:col-span-7', frame: 'aspect-[4/3]', from: 'left', drift: 0, sizes: '(min-width: 64rem) 55vw, 92vw' },
  { id: 'greek-islands', cell: 'ml-[18%] lg:ml-0 lg:col-span-4 lg:col-start-9 lg:mt-[14rem]', frame: 'aspect-[3/4]', from: 'up', drift: 45, sizes: '(min-width: 64rem) 31vw, 76vw' },
  { id: 'norwegian-fjords', cell: 'lg:col-span-4 lg:col-start-2 lg:mt-[-3rem]', frame: 'aspect-[4/5]', from: 'right', drift: 30, sizes: '(min-width: 64rem) 31vw, 92vw' },
  { id: 'caribbean', cell: 'mr-[14%] lg:mr-0 lg:col-span-6 lg:col-start-7 lg:mt-[7rem]', frame: 'aspect-[16/11]', from: 'up', drift: 0, sizes: '(min-width: 64rem) 47vw, 80vw' },
  { id: 'french-riviera', cell: 'lg:col-span-8 lg:mt-[4rem]', frame: 'aspect-[16/9]', from: 'left', drift: 0, sizes: '(min-width: 64rem) 63vw, 92vw' },
  { id: 'arabian-gulf', cell: 'ml-[22%] lg:ml-0 lg:col-span-3 lg:col-start-10 lg:mt-[12rem]', frame: 'aspect-[3/4]', from: 'up', drift: 50, sizes: '(min-width: 64rem) 23vw, 72vw' },
  { id: 'northern-europe', cell: 'mr-[16%] lg:mr-0 lg:col-span-4 lg:mt-[1rem]', frame: 'aspect-[5/6]', from: 'up', drift: 28, sizes: '(min-width: 64rem) 31vw, 78vw' },
  { id: 'south-pacific', cell: 'lg:col-span-7 lg:col-start-6 lg:mt-[8rem]', frame: 'aspect-[3/2]', from: 'right', drift: 0, sizes: '(min-width: 64rem) 55vw, 92vw' },
]

export function DestinationCard({ id, frame, from, sizes }: { id: DestinationId; frame: string; from: 'up' | 'left' | 'right'; sizes: string }) {
  const d = DESTINATIONS.find((x) => x.id === id)!
  const routes = itinerariesIn(id)
  return (
    <Link to={`/destinations/${id}`} className="group block" data-cursor={t('Open', 'Открыть')}>
      <div className={cx('overflow-hidden', frame)}><Uncover from={from} drift={4}><Picture name={d.image} sizes={sizes} imgClassName="transition-[transform,opacity] duration-[1400ms] ease-[var(--ease-out)] group-hover:scale-[1.06]" /></Uncover></div>
      <div className="mt-5 grid gap-x-8 gap-y-2 sm:grid-cols-[1fr_auto]">
        <div><h3 className="t-3">{d.name}</h3><p className="mt-1.5 max-w-[42ch] text-muted">{d.line}</p></div>
        <p className="num small sm:text-right">{nightsText(routes)}<br />{t('from ', 'от ')}{price(lowestPrice(routes))}</p>
      </div>
      <span className="link mt-3">{t('Explore route', 'Смотреть маршруты')}</span>
    </Link>
  )
}

export function DestinationsCollage() {
  return (
    <section className="relative z-10 overflow-clip bg-warm pt-[16vh] pb-[14vh]" aria-labelledby="regions">
      <div className="shell">
        <div className="mb-[9vh] flex flex-wrap items-end justify-between gap-8">
          <Mask id="regions" className="t-1 max-w-[12ch]">{t('Eight regions, each in its best months', 'Восемь регионов, каждый в свой лучший сезон')}</Mask>
          <p className="max-w-[36ch] text-muted">{t('The ships move with the seasons: north in summer, south in winter. Choose a region to see its routes, ports and dates.', 'Корабли ходят вслед за сезоном: летом на север, зимой на юг. Выберите регион, чтобы увидеть маршруты, порты и даты.')}</p>
        </div>
        <div className="grid gap-x-8 gap-y-16 lg:grid-cols-12 lg:gap-y-24">
          {SPREAD.map((s) => <div key={s.id} className={s.cell}>{s.drift ? <Drift by={s.drift}><DestinationCard {...s} /></Drift> : <DestinationCard {...s} />}</div>)}
        </div>
      </div>
    </section>
  )
}
