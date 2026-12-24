import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Mask } from '@/components/motion'
import { Picture } from '@/components/Picture'
import { CABINS } from '@/data/cabins'
import { cabinFrom } from '@/data/summary'
import { cx, price } from '@/lib/format'
import { preload } from '@/lib/images'
import { t } from '@/lib/lang'

export function SuitesList() {
  const [active, setActive] = useState(2)
  const cabin = CABINS[active]!
  return (
    <section className="on-dark relative overflow-clip bg-navy py-[15vh] text-warm" aria-labelledby="suites-title">
      <div className="shell grid gap-x-[6vw] gap-y-12 lg:grid-cols-[1fr_1.15fr] lg:items-center">
        <div className="lg:order-2">
          <div className="relative aspect-[4/3] overflow-hidden lg:aspect-[6/7] lg:max-h-[82svh] lg:w-full">
            <AnimatePresence initial={false}>
              <motion.div key={cabin.id} className="absolute inset-0" initial={{ clipPath: 'inset(0% 0% 100% 0%)' }} animate={{ clipPath: 'inset(0% 0% 0% 0%)' }} exit={{ opacity: 0.999 }} transition={{ duration: 0.95, ease: [0.76, 0, 0.24, 1] }}>
                <motion.div className="h-full w-full" initial={{ scale: 1.2, y: '-8%' }} animate={{ scale: 1, y: 0 }} transition={{ duration: 1.3, ease: [0.16, 1, 0.3, 1] }}><Picture name={cabin.image} sizes="(min-width: 64rem) 52vw, 92vw" /></motion.div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
        <div>
          <Mask id="suites-title" by="words" className="t-2 max-w-[14ch]">{t('Five ways to sleep at sea', 'Пять кают на выбор')}</Mask>
          <ul className="mt-10 lg:mt-14">
            {CABINS.map((c, i) => (
              <li key={c.id} className="hair border-t last:border-b">
                <Link to={`/suites/${c.id}`} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setActive(i) }} onFocus={() => setActive(i)} onPointerDown={() => preload(c.image)} className="group block py-4 lg:py-5">
                  <span className="flex items-baseline justify-between gap-5">
                    <span className={cx('t-3 transition-[translate,color] duration-500 ease-[var(--ease-out)]', i === active ? 'text-champagne lg:translate-x-4' : 'text-warm')}>{c.name}</span>
                    <span className="num shrink-0 text-[0.9375rem] text-silver">{t('from ', 'от ')}{price(cabinFrom(c.id))}</span>
                  </span>
                  <span className={cx('grid transition-[grid-template-rows,opacity] duration-600 ease-[var(--ease-out)]', i === active ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}><span className="overflow-hidden"><span className="block pt-2 text-silver lg:pl-4">{c.line} {c.area}{c.balcony ? t(` plus a ${c.balcony} balcony`, `и балкон ${c.balcony}`) : ''}, {c.guests} {t('guests', 'гостей')}.</span></span></span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-[0.9375rem] text-silver">{t('Prices are per person for a whole voyage, two sharing.', 'Цена за человека за весь круиз при двух гостях в каюте.')}</p>
          <Link to="/suites" className="link mt-5 text-champagne">{t('Compare all cabins', 'Сравнить все каюты')}</Link>
        </div>
      </div>
    </section>
  )
}
