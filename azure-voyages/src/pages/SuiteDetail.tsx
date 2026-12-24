import { Link, useParams } from 'react-router-dom'
import { Facts } from '@/components/Facts'
import { Gallery } from '@/components/Gallery'
import { Mask } from '@/components/motion'
import { cabin, CABINS } from '@/data/cabins'
import { ITINERARIES, nights } from '@/data/itineraries'
import { SAILINGS } from '@/data/sailings'
import { ship, SHIPS } from '@/data/ships'
import { cabinFrom } from '@/data/summary'
import { usePageMeta } from '@/hooks/usePageMeta'
import { plural, price } from '@/lib/format'
import { usePageTone } from '@/lib/tone'
import { NextPanel } from './DestinationDetail'
import NotFound from './NotFound'
import { t } from '@/lib/lang'

export default function SuiteDetail() {
  const { slug = '' } = useParams()
  const c = cabin(slug)
  usePageTone('light')
  usePageMeta(c?.name ?? t('Page not found', 'Страница не найдена'), c?.line)
  if (!c) return <NotFound />
  const next = CABINS[(CABINS.indexOf(c) + 1) % CABINS.length]!
  const routes = ITINERARIES.map((i) => { const p = SAILINGS.filter((s) => s.itinerary === i.slug).flatMap((s) => s.offers.filter((o) => o.cabin === c.id).map((o) => o.price)); return { i, low: Math.min(...p), high: Math.max(...p) } }).filter((r) => Number.isFinite(r.low)).sort((a, b) => a.low - b.low)
  return (
    <>
      <section className="shell pt-32 lg:pt-40">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-5"><Mask as="h1" now delay={0.2} className="t-1">{c.name}</Mask><p className="num lead pb-1">{t('from ', 'от ')}{price(cabinFrom(c.id))}{t(' per person', ' за человека')}</p></div>
        <Gallery label={t(`Photographs of the ${c.name}`, `Фотографии: ${c.name}`)} names={[c.image, ...c.gallery]} ratio="aspect-[4/3] lg:aspect-[2.1/1]" />
      </section>
      <section className="shell grid gap-x-[6vw] gap-y-12 py-[13vh] lg:grid-cols-[1.3fr_1fr]">
        <div><p className="font-display text-[clamp(1.5rem,2.5vw,2.5rem)] leading-[1.22]">{c.intro}</p><p className="mt-7 max-w-[52ch] text-muted">{t(`Suits: ${c.suits.charAt(0).toLowerCase()}${c.suits.slice(1)}`, c.suits)}</p></div>
        <Facts className="self-start" items={[[t('Area', 'Площадь'), c.area], [t('Balcony', 'Балкон'), c.balcony ?? t('None', 'Нет')], [t('Guests', 'Гости'), c.guests], [t('Beds', 'Кровати'), c.beds], [t('Ships', 'Корабли'), <span key="s" className="flex flex-wrap gap-x-4">{SHIPS.filter((s) => s.cabinTypes.some((t) => t.id === c.id)).map((s) => <Link key={s.id} to={`/fleet/${s.id}`} className="inline-link">{s.name}</Link>)}</span>]]} />
      </section>
      <section className="on-dark bg-navy py-[13vh] text-warm">
        <div className="shell grid gap-x-[7vw] gap-y-14 lg:grid-cols-2">
          <div><Mask by="words" className="t-2">{t('In the cabin', 'В каюте')}</Mask><ul className="mt-8">{c.amenities.map((a) => <li key={a} className="hair border-t py-3 last:border-b">{a}</li>)}</ul></div>
          <div><Mask by="words" className="t-2">{t('Included', 'Входит в цену')}</Mask><ul className="mt-8">{c.included.map((a) => <li key={a} className="hair border-t py-3 last:border-b">{a}</li>)}</ul></div>
        </div>
      </section>
      <section className="shell py-[13vh]" aria-labelledby="per-voyage">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-6"><Mask id="per-voyage" className="t-2">{t('Price per voyage', 'Цена за круиз')}</Mask><p className="max-w-[36ch] text-muted">{t('Per person with two sharing. The range is from the quietest to the busiest date.', 'За человека при двух гостях в каюте. Первая цена для самых спокойных дат, вторая для самых популярных.')}</p></div>
        <ul>{routes.map(({ i, low, high }) => <li key={i.slug} className="border-t border-line last:border-b"><Link to={`/voyages/${i.slug}?cabin=${c.id}`} className="group grid gap-x-8 gap-y-0.5 py-4 md:grid-cols-[1fr_8.5rem_5.5rem_13rem] lg:grid-cols-[1fr_10rem_8rem_15rem] md:items-baseline"><span className="t-4 transition-transform duration-500 ease-[var(--ease-out)] md:group-hover:translate-x-3">{i.name}</span><span className="text-[0.9375rem] text-muted">{ship(i.ship)!.name}</span><span className="num text-[0.9375rem] text-muted">{plural(nights(i), 'night')}</span><span className="num md:text-right">{low === high ? price(low) : t(`${price(low)} to ${price(high)}`, `от ${price(low)} до ${price(high)}`)}</span></Link></li>)}</ul>
      </section>
      <NextPanel to={`/suites/${next.id}`} image={next.image} title={next.name} label={t('Next cabin type', 'Следующий тип каюты')} />
    </>
  )
}
