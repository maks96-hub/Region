import { Link, useParams } from 'react-router-dom'
import { Facts } from '@/components/Facts'
import { Gallery } from '@/components/Gallery'
import { Mask, Uncover } from '@/components/motion'
import { PhotoHero } from '@/components/PhotoHero'
import { Picture } from '@/components/Picture'
import { cabin } from '@/data/cabins'
import { departurePort, itinerary } from '@/data/itineraries'
import { fromPort } from '@/data/ports'
import { SAILINGS } from '@/data/sailings'
import { ship, SHIPS } from '@/data/ships'
import { itinerariesOf } from '@/data/summary'
import { Decks } from '@/features/ship/Decks'
import { usePageMeta } from '@/hooks/usePageMeta'
import { cx, dateMedium, num, plural, price } from '@/lib/format'
import { usePageTone } from '@/lib/tone'
import { NextPanel } from './DestinationDetail'
import NotFound from './NotFound'
import { t } from '@/lib/lang'

export default function ShipDetail() {
  const { slug = '' } = useParams()
  const s = ship(slug)
  usePageTone('dark')
  usePageMeta(s?.name ?? t('Page not found', 'Страница не найдена'), s?.line)
  if (!s) return <NotFound />
  const sailings = SAILINGS.filter((x) => x.ship === s.id).slice(0, 6)
  const next = SHIPS[(SHIPS.indexOf(s) + 1) % SHIPS.length]!
  const total = s.cabinTypes.reduce((n, c) => n + c.count, 0)
  return (
    <>
      <PhotoHero image={s.image} title={s.name}><p className="lead mt-6 max-w-[44ch]">{s.line}</p></PhotoHero>
      <section className="shell grid gap-x-[6vw] gap-y-12 py-[14vh] lg:grid-cols-[1.35fr_1fr]">
        <p className="font-display text-[clamp(1.6rem,2.7vw,2.7rem)] leading-[1.2]">{s.intro}</p>
        <Facts className="self-start" items={[[t('Guests', 'Гости'), num(s.guests)], [t('Crew', 'Экипаж'), num(s.crew)], [t('Decks', 'Палубы'), s.decks], [t('Cabins', 'Каюты'), num(s.cabins)], [t('Length', 'Длина'), t(`${s.length} m, ${s.beam} m wide`, `${num(s.length)} м, ширина ${num(s.beam)} м`)], [t('Tonnage', 'Тоннаж'), `${num(s.tonnage)} GT`], [t('Speed', 'Скорость'), plural(s.speed, 'knot')], [t('Built', 'Год постройки'), s.built], [t('Sails in', 'Где ходит'), s.regions]]} />
      </section>
      <Decks key={s.id} ship={s} />
      <section className="shell grid gap-x-[7vw] gap-y-16 py-[14vh] lg:grid-cols-2">
        <div><Mask by="words" className="t-2">{t('Restaurants', 'Рестораны')}</Mask><ul className="mt-9">{s.restaurants.map((r) => <li key={r.name} className="border-t border-line py-5 last:border-b"><h3 className="t-4">{r.name}</h3><p className="mt-1 max-w-[52ch] text-muted">{r.text}</p></li>)}</ul></div>
        <div className="lg:pt-[18vh]"><Mask by="words" className="t-2">{t('Entertainment', 'Музыка, лекции, кино')}</Mask><ul className="mt-9">{s.entertainment.map((r) => <li key={r.name} className="border-t border-line py-5 last:border-b"><h3 className="t-4">{r.name}</h3><p className="mt-1 max-w-[52ch] text-muted">{r.text}</p></li>)}</ul><Link to="/life-on-board" className="link mt-8">{t('More about life on board', 'Подробнее о жизни на борту')}</Link></div>
      </section>
      <section className="bg-ivory py-[14vh]" aria-labelledby="cabins">
        <div className="shell">
          <div className="mb-[7vh] flex flex-wrap items-end justify-between gap-6"><Mask id="cabins" className="t-1">{t('Cabins', 'Каюты')}</Mask><p className="max-w-[34ch] text-muted">{t(`${plural(total, 'cabin')} in ${s.cabinTypes.length} types.`, `${plural(total, 'cabin')}, ${plural(s.cabinTypes.length, 'type')}.`)} <span className="max-lg:hidden">{t('The width of each picture shows its share of the ship.', 'Ширина фотографии показывает, какую долю кают занимает этот тип.')}</span></p></div>
          <ul className="flex flex-col gap-8 lg:h-[62svh] lg:flex-row lg:gap-3">
            {s.cabinTypes.map((c) => { const x = cabin(c.id)!; return (
              <li key={c.id} className="group/c min-w-0 transition-[flex-grow] duration-700 ease-[var(--ease-out)] lg:min-w-[10.5rem] lg:hover:!grow-[0.62]" style={{ flexGrow: Math.max(c.count / total, 0.06), flexBasis: 0 }}>
                <Link to={`/suites/${c.id}`} className="group flex h-full flex-col" data-cursor={t('Open', 'Открыть')}><div className="aspect-[16/9] min-h-0 overflow-hidden lg:aspect-auto lg:grow"><Uncover from="up"><Picture name={x.image} sizes="(min-width: 64rem) 50vw, 92vw" /></Uncover></div><h3 className={cx('t-4 mt-4', t('', 'lg:min-h-[2.4em]'))}>{x.name}</h3><p className="num text-[0.9375rem] text-muted">{plural(c.count, 'cabin')}, {x.area}</p></Link>
              </li>
            ) })}
          </ul>
        </div>
      </section>
      <section className="shell py-[14vh]"><Mask className="t-1 mb-[6vh]">{t('Photographs', 'Фотографии')}</Mask><Gallery label={t(`Photographs of ${s.name}`, `Фотографии: ${s.name}`)} names={[...s.gallery, s.image]} ratio="aspect-[4/3] lg:aspect-[2/1]" /></section>
      <section className="on-dark bg-navy py-[14vh] text-warm" aria-labelledby="next-sailings">
        <div className="shell">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-6"><Mask id="next-sailings" className="t-2">{t('Next departures', 'Ближайшие отправления')}</Mask><p className="text-silver">{plural(itinerariesOf(s.id).length, 'route')} {t('this season', 'в этом сезоне')}</p></div>
          <ul>{sailings.map((x) => { const it = itinerary(x.itinerary)!; return <li key={x.id} className="hair border-t last:border-b"><Link to={`/voyages/${it.slug}?sailing=${x.id}`} className={cx('group grid gap-x-8 gap-y-0.5 py-5 md:grid-cols-[10rem_1fr_12rem_8rem] md:items-baseline')}><span className="num text-silver">{dateMedium(x.departs)}</span><span className="t-4 transition-transform duration-500 ease-[var(--ease-out)] md:group-hover:translate-x-3">{it.name}</span><span className="num text-[0.9375rem] text-silver">{plural(x.nights, 'night')} {fromPort(departurePort(it))}</span><span className="num md:text-right">{t('from ', 'от ')}{price(x.from)}</span></Link></li> })}</ul>
        </div>
      </section>
      <NextPanel to={`/fleet/${next.id}`} image={next.image} title={next.name} label={t('Next ship', 'Следующий корабль')} />
    </>
  )
}
