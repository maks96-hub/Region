import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Arrow } from '@/components/Arrow'
import { DESTINATIONS } from '@/data/destinations'
import { itinerary, nights, portSequence } from '@/data/itineraries'
import { ship } from '@/data/ships'
import { itinerariesIn, lowestPrice } from '@/data/summary'
import { Chart } from '@/features/map/Chart'
import { StopCard } from '@/features/map/StopCard'
import { useMedia } from '@/hooks/useMedia'
import { usePageMeta } from '@/hooks/usePageMeta'
import { cx, price } from '@/lib/format'
import { usePageTone } from '@/lib/tone'

/** World chart with every route. Choosing one zooms in and lets the ship sail it port by port. */
export default function RouteMapPage() {
  usePageTone('dark')
  usePageMeta('Route map', 'All 18 routes on one chart. Choose a route to see its ports, times and photographs.')
  const [q, setQ] = useSearchParams()
  const slug = itinerary(q.get('route') ?? '') ? q.get('route') : null
  const it = slug ? itinerary(slug)! : null
  const [stop, setStop] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [hover, setHover] = useState<string | null>(null)
  const timer = useRef(0)
  const wide = useMedia('(min-width: 64rem)')
  const last = it ? portSequence(it).length - 1 : 0
  const choose = (s: string | null) => { setStop(0); setPlaying(false); setHover(null); setQ(s ? { route: s } : {}, { preventScrollReset: true }) }
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => { clearTimeout(timer.current) }, [slug, playing])
  const play = () => { if (playing) return setPlaying(false); setPlaying(true); setStop(stop >= last ? 0 : stop + 1) }
  const arrived = () => { if (!playing) return; clearTimeout(timer.current); timer.current = window.setTimeout(() => { if (stop >= last) setPlaying(false); else setStop(stop + 1) }, 1700) }
  const step = (d: number) => { setPlaying(false); setStop(Math.max(0, Math.min(last, stop + d))) }

  return (
    <section className="on-dark relative bg-navy text-warm lg:h-svh lg:min-h-[44rem] lg:overflow-hidden">
      <h1 className="sr">Route map</h1>
      <Chart world={!slug} slug={slug} position={stop} highlight={hover} onHighlight={setHover} onRoute={choose} onPort={(_, i) => { setPlaying(false); setStop(i) }} onArrive={arrived}
        inset={wide ? { left: 460, right: 80, top: 110, bottom: 80 } : { top: 96, right: 50, bottom: 40, left: 40 }} className="h-[58svh] lg:h-full" />
      <div className="lg:pointer-events-none lg:absolute lg:inset-y-0 lg:left-0 lg:w-[30rem] lg:bg-[linear-gradient(90deg,rgba(11,30,51,.96)_72%,rgba(11,30,51,0))]">
        <div className="pointer-events-auto flex h-full flex-col px-[clamp(1.25rem,4.6vw,5.5rem)] pt-8 pb-10 lg:w-[27.5rem] lg:pt-28 lg:pr-0 lg:pb-8">
          {!it ? (
            <>
              <p className="t-2" aria-hidden="true">Route map</p>
              <p className="mt-3 text-silver">Choose a route on the chart or in the list.</p>
              <div className="no-bar mt-6 min-h-0 grow lg:overflow-y-auto" data-lenis-prevent>
                {DESTINATIONS.map((d) => (
                  <div key={d.id} className="mb-6"><h2 className="font-sans text-[0.9375rem] text-silver">{d.name}</h2>
                    <ul className="mt-1">{itinerariesIn(d.id).map((i) => <li key={i.slug} className="hair border-b"><button type="button" onClick={() => choose(i.slug)} onPointerEnter={() => setHover(i.slug)} onPointerLeave={() => setHover(null)} onFocus={() => setHover(i.slug)} onBlur={() => setHover(null)} className={cx('flex w-full items-baseline justify-between gap-4 py-2.5 text-left transition-[color,translate] duration-300', hover === i.slug && 'translate-x-1.5 text-champagne')}><span>{i.name}</span><span className="num shrink-0 text-[0.875rem] text-silver">{nights(i)} nights</span></button></li>)}</ul>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex min-h-0 grow flex-col">
              <button type="button" onClick={() => choose(null)} className="flex items-center gap-3 self-start py-2 text-[0.9375rem] text-silver transition-colors hover:text-warm"><Arrow className="rotate-180" />All routes</button>
              <h2 className="t-2 mt-3">{it.name}</h2>
              <p className="num mt-2 text-silver">{ship(it.ship)!.name}, {nights(it)} nights, from {price(lowestPrice([it]))}</p>
              <div className="no-bar mt-6 min-h-0 grow lg:overflow-y-auto" data-lenis-prevent><StopCard itinerary={it} stop={stop} /></div>
              <div className="mt-6 flex items-center gap-2">
                <button type="button" onClick={() => step(-1)} disabled={stop === 0} aria-label="Previous port" className="grid h-12 w-12 place-items-center border border-warm/35 transition hover:border-warm disabled:opacity-35"><Arrow className="rotate-180" /></button>
                <button type="button" onClick={play} className="h-12 grow border border-warm/35 text-[0.9375rem] transition-colors hover:border-warm">{playing ? 'Pause' : 'Sail the route'}</button>
                <button type="button" onClick={() => step(1)} disabled={stop === last} aria-label="Next port" className="grid h-12 w-12 place-items-center border border-warm/35 transition hover:border-warm disabled:opacity-35"><Arrow /></button>
              </div>
              <Link to={`/voyages/${it.slug}`} className="btn btn-gold mt-3">See dates and prices</Link>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
