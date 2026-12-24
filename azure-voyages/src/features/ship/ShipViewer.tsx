import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Picture } from '@/components/Picture'
import { SceneBoundary } from '@/components/SceneBoundary'
import type { Ship } from '@/data/types'
import { cx } from '@/lib/format'
import { useGraphics } from '@/lib/graphics'
import type { ViewerHandle } from './ShipViewer3D'

const Scene = lazy(() => import('./ShipViewer3D'))

/** The ship in 3D: drag to turn it, choose a deck to move closer, switch between day and evening. */
export function ShipViewer({ ship }: { ship: Ship }) {
  const graphics = useGraphics()
  const [spot, setSpot] = useState<number | null>(null)
  const [evening, setEvening] = useState(false)
  const [near, setNear] = useState(false)
  const [active, setActive] = useState(false)
  const [ready, setReady] = useState(false)
  const box = useRef<HTMLElement>(null)
  const pins = useRef<(HTMLElement | null)[]>([])
  const handle = useRef<ViewerHandle | null>(null)
  const three = graphics !== 'still'
  useEffect(() => {
    const far = new IntersectionObserver(([e]) => e!.isIntersecting && setNear(true), { rootMargin: '80% 0px' })
    const seen = new IntersectionObserver(([e]) => setActive(e!.isIntersecting), { rootMargin: '5% 0px' })
    far.observe(box.current!); seen.observe(box.current!)
    return () => { far.disconnect(); seen.disconnect() }
  }, [])
  const now = spot === null ? null : ship.hotspots[spot]!
  const pictures = [ship.image, ...ship.gallery.filter((g) => g.startsWith('ship-'))]
  return (
    <section ref={box} className="on-dark relative overflow-hidden bg-navy text-warm" aria-labelledby="viewer-title">
      <div className="relative h-[78svh] min-h-[34rem] lg:h-svh">
        {(!three || !ready) && <div className="absolute inset-0"><AnimatePresence initial={false}><motion.div key={three ? 'w' : (spot ?? -1)} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }}><Picture name={three || spot === null ? ship.image : pictures[(spot + 1) % pictures.length]!} sizes="100vw" /></motion.div></AnimatePresence></div>}
        {three && near && (
          <div className={cx('absolute inset-0 transition-opacity duration-1000', ready ? 'opacity-100' : 'opacity-0')} data-cursor="Drag" role="img" aria-label={`${ship.name} as a 3D model`}>
            <SceneBoundary><Suspense fallback={null}><Scene key={ship.id} ship={ship} spot={spot} evening={evening} active={active} graphics={graphics} pins={pins} handle={handle} onReady={() => setReady(true)} /></Suspense></SceneBoundary>
          </div>
        )}
        {three && ready && ship.hotspots.map((h, i) => (
          <button key={h.id} ref={(el) => { pins.current[i] = el }} type="button" onClick={() => setSpot(i)} aria-label={h.label} className="group absolute top-0 left-0 z-10 -mt-5 -ml-5 grid h-10 w-10 place-items-center opacity-0 transition-opacity duration-300">
            <span className={cx('absolute h-3 w-3 rounded-full', spot === i ? 'bg-champagne' : 'bg-warm')} /><span className="absolute h-7 w-7 rounded-full border border-warm/80 transition-transform duration-500 group-hover:scale-125" />
          </button>
        ))}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(7,20,35,.55)_0%,rgba(7,20,35,0)_28%,rgba(7,20,35,0)_44%,rgba(7,20,35,.62)_70%,rgba(7,20,35,.88)_100%)] lg:bg-[radial-gradient(62%_72%_at_12%_100%,rgba(7,20,35,.94)_0%,rgba(7,20,35,.8)_45%,rgba(7,20,35,0)_100%),linear-gradient(180deg,rgba(7,20,35,.55)_0%,rgba(7,20,35,0)_28%,rgba(7,20,35,0)_60%,rgba(7,20,35,.82)_92%)]" />
        <div className="shell pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-6 pt-10 lg:pt-28">
          <h2 id="viewer-title" className="t-2">Look around</h2>
          {three && (
            <div className="pointer-events-auto flex gap-2">
              <button type="button" onClick={() => setEvening(!evening)} aria-pressed={evening} className="h-12 border border-warm/40 px-4 text-[0.9375rem] whitespace-nowrap transition-colors hover:border-warm">{evening ? 'Show by day' : <><span className="max-sm:hidden">Show in the evening</span><span className="sm:hidden">Show at night</span></>}</button>
              <button type="button" onClick={() => handle.current?.zoom(1)} aria-label="Move closer" className="hidden h-12 w-12 border border-warm/40 text-xl hover:border-warm sm:block">+</button>
              <button type="button" onClick={() => handle.current?.zoom(-1)} aria-label="Move away" className="hidden h-12 w-12 border border-warm/40 text-xl hover:border-warm sm:block">−</button>
            </div>
          )}
        </div>
        <div className="shell pointer-events-none absolute inset-x-0 bottom-0 pb-8 lg:pb-12">
          <div className="min-h-[7.5rem] max-w-[30rem]" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={now?.id ?? 'all'} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.2 } }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
                <h3 className="t-3">{now ? now.label : ship.name}</h3>
                <p className="mt-2">{now ? now.text : three ? `${ship.length} metres long and ${ship.beam} metres wide. Drag to turn the ship, or choose a part of it below.` : `${ship.length} metres long and ${ship.beam} metres wide.`}</p>
              </motion.div>
            </AnimatePresence>
          </div>
          <ul className="no-bar pointer-events-auto mt-6 flex gap-x-7 overflow-x-auto border-t border-warm/25 pt-1">
            {[{ id: 'all', label: 'Whole ship' }, ...ship.hotspots].map((h, i) => <li key={h.id} className="shrink-0"><button type="button" aria-pressed={(spot ?? -1) === i - 1} onClick={() => setSpot(i === 0 ? null : i - 1)} className={cx('py-3 transition-colors', (spot ?? -1) === i - 1 ? 'text-champagne' : 'text-warm/85 hover:text-warm')}>{h.label}</button></li>)}
          </ul>
        </div>
      </div>
    </section>
  )
}
