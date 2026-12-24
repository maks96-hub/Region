import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Mask } from '@/components/motion'
import { Chart } from '@/features/map/Chart'
import { StopCard } from '@/features/map/StopCard'
import { useMedia } from '@/hooks/useMedia'
import { itinerary, nights, portSequence } from '@/data/itineraries'
import { ship } from '@/data/ships'
import { cx, plural } from '@/lib/format'
import { t } from '@/lib/lang'

const ROUTES = ['western-mediterranean', 'fjords-from-hamburg', 'athens-and-istanbul', 'windward-and-dutch-caribbean', 'new-zealand-from-sydney']

/** Five routes on the chart. The ship sails by itself until somebody touches the map. */
export function RoutePreview() {
  const [slug, setSlug] = useState(ROUTES[0]!)
  const [stop, setStop] = useState(0)
  const [auto, setAuto] = useState(true)
  const [seen, setSeen] = useState(false)
  const wide = useMedia('(min-width: 64rem)')
  const box = useRef<HTMLElement>(null)
  const timer = useRef(0)
  const it = itinerary(slug)!
  const ports = portSequence(it)
  useEffect(() => { const o = new IntersectionObserver(([e]) => setSeen(e!.isIntersecting), { threshold: 0.35 }); o.observe(box.current!); return () => o.disconnect() }, [])
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => { clearTimeout(timer.current); if (auto && seen && stop === 0) timer.current = window.setTimeout(() => setStop(1), 1600) }, [auto, seen, stop, slug])
  const arrived = () => { clearTimeout(timer.current); if (auto && seen && stop > 0) timer.current = window.setTimeout(() => setStop((s) => (s + 1) % ports.length), 2600) }
  return (
    <section ref={box} className="on-dark relative overflow-clip bg-navy text-warm" aria-labelledby="map-title">
      <Chart slug={slug} position={stop} onArrive={arrived} onPort={(_, i) => { setAuto(false); setStop(i) }} inset={wide ? { left: 560, right: 90, top: 110, bottom: 90 } : { top: 230, bottom: 40, left: 46, right: 60 }} className="h-[42rem] lg:h-[112svh] lg:max-h-[70rem]" />
      <div className="pointer-events-none absolute inset-x-0 top-0 bg-[linear-gradient(180deg,rgba(11,30,51,.92),rgba(11,30,51,0))] lg:inset-y-0 lg:w-[46rem] lg:bg-[linear-gradient(90deg,rgba(11,30,51,.94)_30%,rgba(11,30,51,0))]">
        <div className="shell flex h-full flex-col justify-between pt-14 pb-14 lg:py-[11vh]">
          <div className="pointer-events-auto lg:max-w-[27rem]">
            <Mask id="map-title" className="t-2">{t('Follow a route', 'Маршрут на карте')}</Mask>
            <ul className="no-bar mt-6 flex gap-x-6 overflow-x-auto lg:mt-10 lg:block">
              {ROUTES.map((r) => (
                <li key={r} className="hair shrink-0 lg:border-t lg:last:border-b"><button type="button" aria-pressed={r === slug} onClick={() => { setSlug(r); setStop(0); setAuto(true) }} className="group flex w-full items-baseline justify-between gap-4 py-3 text-left"><span className={cx('transition-[translate,color] duration-500 whitespace-nowrap', r === slug ? 'text-champagne lg:translate-x-3' : 'text-warm group-hover:text-champagne')}>{itinerary(r)!.name}</span><span className="num hidden text-[0.875rem] text-silver lg:inline">{plural(nights(itinerary(r)!), 'night')}</span></button></li>
              ))}
            </ul>
          </div>
          <div className="pointer-events-auto hidden max-w-[27rem] lg:block"><StopCard itinerary={it} stop={stop} compact /></div>
        </div>
      </div>
      <div className="lg:hidden"><div className="shell pb-10"><StopCard itinerary={it} stop={stop} compact /></div></div>
      <div className="shell flex flex-wrap items-center justify-between gap-5 pb-12 lg:absolute lg:inset-x-0 lg:bottom-0 lg:justify-end lg:pb-[7vh]">
        <p className="text-[0.9375rem] text-silver lg:hidden">{ship(it.ship)!.name}, {plural(nights(it), 'night')}</p>
        <div className="flex flex-wrap gap-3"><Link to={`/voyages/${slug}`} className="btn btn-gold">{t('See this voyage', 'Об этом круизе')}</Link><Link to="/route-map" className="btn btn-ghost">{t('All 18 routes', 'Все 18 маршрутов')}</Link></div>
      </div>
    </section>
  )
}
