import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Picture } from '@/components/Picture'
import type { Ship } from '@/data/types'
import { cx } from '@/lib/format'
import { t } from '@/lib/lang'

/** The parts of the ship with a photograph each. On phones a row of cards, on larger screens a list that changes the picture. */
export function Decks({ ship }: { ship: Ship }) {
  const [on, setOn] = useState(0)
  const now = ship.areas[on]!
  return (
    <section className="on-dark overflow-hidden bg-navy text-warm" aria-label={t('Around the ship', 'Прогулка по кораблю')}>
      <div className="py-[12vh] lg:hidden">
        <h2 className="shell t-1">{t('Around the ship', 'Прогулка по кораблю')}</h2>
        <ul className="no-bar mt-9 flex snap-x snap-mandatory gap-4 overflow-x-auto px-[clamp(1.25rem,4.6vw,5.5rem)]">
          {ship.areas.map((a) => <li key={a.id} className="w-[80vw] shrink-0 snap-center sm:w-[52vw]"><div className="aspect-[4/5]"><Picture name={a.image} sizes="(min-width: 40rem) 52vw, 80vw" /></div><h3 className="t-3 mt-5">{a.label}</h3><p className="mt-1.5 max-w-[34ch] text-silver">{a.text}</p></li>)}
        </ul>
      </div>
      <div className="hidden h-svh min-h-[40rem] grid-cols-[1fr_1.35fr] lg:grid">
        <div className="flex flex-col justify-between py-[12vh] pr-[4vw] pl-[clamp(1.25rem,4.6vw,5.5rem)]">
          <h2 className="t-1">{t('Around the ship', 'Прогулка по кораблю')}</h2>
          <ul>
            {ship.areas.map((a, i) => (
              <li key={a.id} className="hair border-t last:border-b">
                <button type="button" aria-expanded={i === on} onClick={() => setOn(i)} onPointerEnter={() => setOn(i)} onFocus={() => setOn(i)} className="block w-full py-4 text-left">
                  <span className={cx('t-3 block transition-[color,transform] duration-500 ease-[var(--ease-out)]', i === on ? 'translate-x-3 text-champagne' : 'text-warm')}>{a.label}</span>
                  <span className={cx('grid transition-[grid-template-rows,opacity] duration-500 ease-[var(--ease-out)]', i === on ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}><span className="overflow-hidden"><span className="block max-w-[40ch] translate-x-3 pt-1.5 text-silver">{a.text}</span></span></span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="relative overflow-hidden">
          <AnimatePresence initial={false}>
            <motion.div key={now.image} className="absolute inset-0" initial={{ clipPath: 'inset(100% 0% 0% 0%)', zIndex: 2 }} animate={{ clipPath: 'inset(0% 0% 0% 0%)', zIndex: 2 }} exit={{ zIndex: 1, opacity: 0.999 }} transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}>
              <motion.div className="h-full w-full" initial={{ scale: 1.16 }} animate={{ scale: 1 }} transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}><Picture name={now.image} sizes="58vw" /></motion.div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}
