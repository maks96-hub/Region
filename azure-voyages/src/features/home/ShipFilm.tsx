import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { asset } from '@/lib/asset'
import { cx } from '@/lib/format'
import { gsap, ScrollTrigger } from '@/lib/motion'
import { useFilm } from '@/hooks/useFilm'
import { MOTION, useGsap } from '@/hooks/useGsap'
import { t } from '@/lib/lang'

const NOTES = [
  { title: t('Five ships', 'Пять кораблей'), text: t('The largest takes 2,180 guests. The smallest takes 480 and fits into the narrow Norwegian fjords.', 'На самом большом 2 180 гостей. На самом маленьком 480, и он проходит в узкие норвежские фьорды.') },
  { title: t('Balconies', 'Балконы'), text: t('On Azure Aurelia, more than two thirds of the cabins have one. The quietest are on decks 8 and 9.', 'На Azure Aurelia балкон есть больше чем у двух третей кают. Тише всего на 8-й и 9-й палубах.') },
  { title: t('Meals outside', 'Еда на палубе'), text: t('Breakfast and lunch are served on the aft deck, where the ship keeps the wind off.', 'Завтрак и обед подают на корме, там корабль сам закрывает от ветра.') },
]

/** The camera flies up to a ship at sunset and passes over its decks. The captions change with the scroll. */
export function ShipFilm() {
  const [near, setNear] = useState(false)
  const { video, portrait, film, paused, setPaused } = useFilm(near)
  const [note, setNote] = useState(0)
  const ref = useGsap<HTMLElement>((el, media) => {
    ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', onUpdate: (s) => setNote(Math.min(NOTES.length - 1, Math.floor(s.progress * NOTES.length))) })
    media.add(MOTION, () => {
      gsap.fromTo('[data-open]', { clipPath: 'inset(14% 9% 0% 9% round 2px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: el, start: 'top 85%', end: 'top top', scrub: true } })
      gsap.fromTo('[data-drift]', { scale: 1.14 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom bottom', scrub: true } })
    })
  }, [])
  // The file is requested one screen before it is needed.
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => { if (e!.isIntersecting) { setNear(true); o.disconnect() } }, { rootMargin: '110% 0px' })
    o.observe(ref.current!)
    return () => o.disconnect()
  }, [ref])

  const now = NOTES[note]!
  const poster = asset(portrait ? 'video/approach-poster-portrait.webp' : 'video/approach-poster.webp')
  return (
    <section ref={ref} className="on-dark relative h-[300svh] bg-warm" aria-label={t('The ships', 'Корабли')}>
      <div className="sticky top-0 h-svh overflow-hidden">
        <div data-open className="absolute inset-0 overflow-hidden bg-navy text-warm">
          <div data-drift className="absolute inset-0 will-change-transform">
            {film && near ? (
              <video ref={video} className="h-full w-full object-cover" poster={poster} muted loop playsInline preload="auto" aria-hidden="true">
                {portrait ? <source src={asset('video/approach-portrait.mp4')} type="video/mp4" /> : window.innerWidth > 1000 ? <><source src={asset('video/approach-1080-av1.mp4')} type='video/mp4; codecs="av01.0.08M.10"' /><source src={asset('video/approach-1080.mp4')} type="video/mp4" /></> : <source src={asset('video/approach-720.mp4')} type="video/mp4" />}
              </video>
            ) : <img src={poster} alt={t('A white cruise ship on a calm sea in the evening', 'Белый круизный корабль в спокойном вечернем море')} loading="lazy" className="h-full w-full object-cover" />}
          </div>
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgba(7,20,35,.88)_0%,rgba(7,20,35,.62)_24%,rgba(7,20,35,0)_58%)] lg:bg-[radial-gradient(70%_74%_at_0%_100%,rgba(7,20,35,.84),rgba(7,20,35,0)_82%),linear-gradient(0deg,rgba(7,20,35,.5)_0%,rgba(7,20,35,0)_40%)]" />
          <div className="shell absolute inset-x-0 bottom-0 flex items-end justify-between gap-10 pb-10 lg:pb-14">
            <div className="relative min-h-[13rem] grow">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div key={now.title} className="absolute inset-x-0 bottom-0" exit={{ opacity: 0, transition: { duration: 0.25 } }}>
                  <h2 className="t-1 overflow-hidden pb-[0.12em]"><motion.span className="block" initial={{ y: '110%' }} animate={{ y: 0 }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}>{now.title}</motion.span></h2>
                  <motion.p className="lead mt-2 max-w-[38ch] text-warm/95" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}>{now.text}</motion.p>
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="hidden shrink-0 items-center gap-7 sm:flex">
              {film && <button type="button" className="btn btn-ghost" onClick={() => setPaused(!paused)}>{paused ? t('Play film', 'Включить фильм') : t('Pause film', 'Остановить фильм')}</button>}
              <Link to="/fleet" className="btn btn-gold">{t('View our fleet', 'Наши корабли')}</Link>
            </div>
          </div>
          <div aria-hidden="true" className="absolute top-1/2 right-[clamp(1.25rem,4.6vw,5.5rem)] hidden -translate-y-1/2 flex-col gap-3 lg:flex">{NOTES.map((n, i) => <span key={n.title} className={cx('h-10 w-px transition-all duration-500', i === note ? 'scale-y-125 bg-champagne' : 'bg-warm/40')} />)}</div>
        </div>
      </div>
    </section>
  )
}
