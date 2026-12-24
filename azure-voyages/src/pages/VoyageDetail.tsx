import { Link, useParams } from 'react-router-dom'
import { Facts } from '@/components/Facts'
import { Gallery } from '@/components/Gallery'
import { Mask } from '@/components/motion'
import { PhotoHero } from '@/components/PhotoHero'
import { destination } from '@/data/destinations'
import { departurePort, ITINERARIES, itinerary, nights, portsOf } from '@/data/itineraries'
import { port } from '@/data/ports'
import { sailingsFor } from '@/data/sailings'
import { ship } from '@/data/ships'
import { lowestPrice } from '@/data/summary'
import { Dates } from '@/features/voyage/Dates'
import { DayMap } from '@/features/voyage/DayMap'
import { useRouteChart } from '@/features/map/chart-data'
import { usePageMeta } from '@/hooks/usePageMeta'
import { dateLong, listOf, price } from '@/lib/format'
import { scrollToTarget } from '@/lib/motion'
import { usePageTone } from '@/lib/tone'
import { NextPanel } from './DestinationDetail'
import NotFound from './NotFound'

export default function VoyageDetail() {
  const { slug = '' } = useParams()
  const it = itinerary(slug)
  usePageTone('dark')
  usePageMeta(it?.name ?? 'Page not found', it?.summary)
  const chart = useRouteChart(it ? slug : null)
  if (!it) return <NotFound />
  const dates = sailingsFor(it.slug), vessel = ship(it.ship)!, region = destination(it.destination)!
  const end = it.days.at(-1)!.port!, start = departurePort(it)
  const others = ITINERARIES.filter((i) => i.slug !== it.slug)
  const next = others.find((i) => i.destination === it.destination) ?? others.find((i) => i.ship === it.ship) ?? others[0]!
  return (
    <>
      <PhotoHero image={it.image} title={it.name}>
        <div className="mt-7 flex flex-wrap items-end justify-between gap-x-12 gap-y-7">
          <p className="lead max-w-[42ch]">{it.summary}</p>
          <div className="flex flex-wrap items-center gap-x-7 gap-y-4"><p className="num"><span className="t-3">from {price(lowestPrice([it]))}</span><span className="block text-[0.9375rem] text-silver">per person, {nights(it)} nights</span></p><button type="button" className="btn btn-gold" onClick={() => scrollToTarget('#dates')}>Choose a date</button></div>
        </div>
      </PhotoHero>
      <section className="shell grid gap-x-[6vw] gap-y-12 py-[14vh] lg:grid-cols-[1.35fr_1fr]">
        <p className="font-display text-[clamp(1.6rem,2.7vw,2.7rem)] leading-[1.2]">{it.detail}</p>
        <Facts className="self-start" items={[
          ['Ship', <Link key="s" to={`/fleet/${vessel.id}`} className="inline-link">{vessel.name}</Link>],
          ['Region', <Link key="r" to={`/destinations/${region.id}`} className="inline-link">{region.name}</Link>],
          ['From', port(start).name], ['To', end === start ? `${port(end).name}, a round trip` : port(end).name],
          ['Ports', listOf(portsOf(it).map((p) => port(p).name))],
          ...(chart ? [['Distance', `${Math.round(chart.nm).toLocaleString('en-GB')} nautical miles`] as [string, string]] : []),
          ['Departures', dates.length ? `${dates.length} dates, the next on ${dateLong(dates[0]!.departs)}` : 'New dates are being planned'],
        ]} />
      </section>
      <DayMap it={it} />
      <Dates it={it} />
      <section className="shell grid gap-x-[6vw] gap-y-14 py-[14vh] lg:grid-cols-[1fr_1.7fr]" aria-labelledby="know">
        <div>
          <Mask id="know" by="words" className="t-2">Good to know</Mask>
          <ul className="mt-8">{it.goodToKnow.map((g) => <li key={g} className="border-t border-line py-4 last:border-b">{g}</li>)}</ul>
          <p className="mt-6 text-[0.9688rem] text-muted">The deposit is 20%, and changes are free up to 90 days before departure. <Link to="/booking-conditions" className="inline-link text-ink">Read the conditions</Link></p>
        </div>
        <Gallery label={`Photographs of ${it.name}`} names={[...new Set([...it.gallery, it.image])]} />
      </section>
      <NextPanel to={`/voyages/${next.slug}`} image={next.image} title={next.name} label="Next route" />
    </>
  )
}
