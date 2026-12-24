import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Picture } from '@/components/Picture'
import { SceneBoundary } from '@/components/SceneBoundary'
import { cx } from '@/lib/format'
import { useGraphics } from '@/lib/graphics'
import { gsap, ScrollTrigger } from '@/lib/motion'
import { MOTION, useGsap } from '@/hooks/useGsap'

const Voyage3D = lazy(() => import('@/three/Voyage3D'))

/** Captions follow the camera stops in src/three/Voyage3D.tsx. */
const STOPS = [
  { until: 0.1, image: 'ship-aurelia-1', title: 'Azure Aurelia', text: 'Our largest ship: 292 metres, 15 decks and room for 2,180 guests.', side: 'left' },
  { until: 0.27, image: 'ship-aurelia-5', title: 'The bow', text: 'Bow thrusters let her berth without tugs, so she can use harbours close to the old towns.', side: 'left' },
  { until: 0.46, image: 'ship-aurelia-1', title: 'Seven decks of balconies', text: 'More than two thirds of the cabins have one. The quietest are on decks 8 and 9.', side: 'right' },
  { until: 0.65, image: 'ship-aurelia-4', title: 'The pool deck', text: 'Two pools, one with a glass roof that closes when the temperature drops below 18 °C.', side: 'left' },
  { until: 0.87, image: 'ship-aurelia-3', title: 'Bridge and Observatory', text: 'The lounge above the bridge opens at six for early arrivals and has a pianist from five in the afternoon.', side: 'right' },
  { until: 2, image: 'ship-aurelia-2', title: 'The aft terraces', text: 'Dinner outside, sheltered from the wind, with the wake below.', side: 'left' },
] as const

export function ShipJourney() {
  const graphics = useGraphics()
  const progress = useRef(0)
  const [near, setNear] = useState(false)
  const [active, setActive] = useState(false)
  const [ready, setReady] = useState(false)
  const [stop, setStop] = useState(0)
  const three = graphics !== 'still'

  const ref = useGsap<HTMLElement>((el, media) => {
    ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', onUpdate: (s) => { progress.current = s.progress; const i = STOPS.findIndex((c) => s.progress < c.until); setStop(i < 0 ? STOPS.length - 1 : i) } })
    media.add(MOTION, () => { gsap.fromTo('[data-open]', { clipPath: 'inset(14% 9% 0% 9% round 2px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: el, start: 'top 85%', end: 'top top', scrub: true } }) })
  }, [])
  useEffect(() => {
    const el = ref.current!
    const far = new IntersectionObserver(([e]) => e!.isIntersecting && setNear(true), { rootMargin: '120% 0px' })
    const seen = new IntersectionObserver(([e]) => setActive(e!.isIntersecting), { rootMargin: '10% 0px' })
    far.observe(el); seen.observe(el)
    return () => { far.disconnect(); seen.disconnect() }
  }, [ref])
  useEffect(() => { if (!three) setReady(false) }, [three])

  const now = STOPS[stop]!
  return (
    <section ref={ref} className="on-dark relative h-[620svh] bg-warm" aria-label="Azure Aurelia in detail">
      <div className="sticky top-0 h-svh overflow-hidden">
        <div data-open className="absolute inset-0 overflow-hidden bg-navy text-warm">
          <AnimatePresence initial={false}>
            {(!three || !ready) && <motion.div key={three ? 'wait' : now.image} className="absolute inset-0" initial={{ opacity: 0, scale: 1.06 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: three ? 0.8 : 1.1, ease: [0.16, 1, 0.3, 1] }}><Picture name={three ? 'ship-aurelia-1' : now.image} sizes="100vw" /></motion.div>}
          </AnimatePresence>
          {three && near && <div className={cx('absolute inset-0 transition-opacity duration-1000', ready ? 'opacity-100' : 'opacity-0')} aria-hidden="true"><SceneBoundary><Suspense fallback={null}><Voyage3D progress={progress} active={active} graphics={graphics} onReady={() => setReady(true)} /></Suspense></SceneBoundary></div>}
          <div className={cx('pointer-events-none absolute inset-0 transition-opacity duration-1000 bg-[linear-gradient(0deg,rgba(7,20,35,.78)_0%,rgba(7,20,35,.36)_26%,rgba(7,20,35,0)_60%)]')} />
          {(['left', 'right'] as const).map((side) => <div key={side} className={cx('pointer-events-none absolute bottom-0 hidden h-[70%] w-[62%] transition-opacity duration-1000 lg:block', side === 'left' ? 'left-0 bg-[radial-gradient(100%_100%_at_0%_100%,rgba(7,20,35,.62),rgba(7,20,35,0)_72%)]' : 'right-0 bg-[radial-gradient(100%_100%_at_100%_100%,rgba(7,20,35,.72),rgba(7,20,35,0)_74%)]', now.side === side ? 'opacity-100' : 'opacity-0')} />)}
          <div className="shell absolute inset-x-0 bottom-0 pb-10 lg:pb-14">
            <div className="relative min-h-[11.5rem] sm:min-h-[12rem]">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div key={now.title} className={cx('absolute inset-x-0 bottom-0', now.side === 'right' && 'lg:left-auto lg:w-[44%]')} exit={{ opacity: 0, transition: { duration: 0.25 } }}>
                  <h2 className="t-1 overflow-hidden pb-[0.12em]"><motion.span className="block" initial={{ y: '110%' }} animate={{ y: 0 }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}>{now.title}</motion.span></h2>
                  <motion.p className="lead mt-2 max-w-[38ch] text-warm/90" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}>{now.text}</motion.p>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
          <div aria-hidden="true" className="absolute top-1/2 right-[clamp(1.25rem,4.6vw,5.5rem)] hidden -translate-y-1/2 flex-col gap-3 lg:flex">{STOPS.map((s, i) => <span key={s.title} className={cx('h-8 w-px origin-top transition-all duration-500', i === stop ? 'scale-y-150 bg-champagne' : 'bg-warm/40')} />)}</div>
          <Link to="/fleet/aurelia" className={cx('btn btn-gold absolute right-[clamp(1.25rem,4.6vw,5.5rem)] bottom-14 hidden transition-[opacity,visibility] duration-500 lg:inline-flex', stop === STOPS.length - 1 ? 'opacity-100' : 'invisible opacity-0')}>View the ship</Link>
        </div>
      </div>
    </section>
  )
}
