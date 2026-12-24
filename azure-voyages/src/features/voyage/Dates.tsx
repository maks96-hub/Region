import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Mask } from '@/components/motion'
import { Picture } from '@/components/Picture'
import { cabin } from '@/data/cabins'
import { sailingsFor } from '@/data/sailings'
import type { CabinId, Itinerary } from '@/data/types'
import { cx, dateLong, dateShort, month, plural, price } from '@/lib/format'
import { t } from '@/lib/lang'

/** All departures of one route on the left, cabins and prices for the chosen one on the right. */
export function Dates({ it }: { it: Itinerary }) {
  const [q, setQ] = useSearchParams()
  const all = useMemo(() => sailingsFor(it.slug), [it.slug])
  const [hover, setHover] = useState<CabinId | null>(null)
  const chosen = all.find((s) => s.id === q.get('sailing')) ?? all[0]
  const wanted = q.get('cabin') as CabinId | null
  if (!chosen) return null
  const months = [...new Set(all.map((s) => s.departs.slice(0, 7)))]
  const shown = hover ?? wanted ?? chosen.offers.find((o) => o.cabin === 'balcony')?.cabin ?? chosen.offers[0]!.cabin
  const choose = (id: string) => { const n = new URLSearchParams(q); n.set('sailing', id); setQ(n, { replace: true, preventScrollReset: true }) }
  return (
    <section id="dates" className="scroll-mt-20 bg-ivory py-[14vh]" aria-labelledby="dates-title">
      <div className="shell">
        <Mask id="dates-title" className="t-1">{t('Dates and prices', 'Даты и цены')}</Mask>
        <div className="mt-[7vh] grid gap-x-[5vw] gap-y-12 lg:grid-cols-[20rem_1fr]">
          <div>
            <div className="no-bar max-h-[26rem] overflow-y-auto pr-2 lg:max-h-[38rem]" data-lenis-prevent tabIndex={0} role="group" aria-label={t('Departure dates', 'Даты отправления')}>
              {months.map((m) => (
                <div key={m} className="mb-6">
                  <h3 className="font-sans text-[0.9375rem] text-muted">{month(m)}</h3>
                  <ul>{all.filter((s) => s.departs.startsWith(m)).map((s) => <li key={s.id} className="border-b border-line"><button type="button" aria-pressed={s.id === chosen.id} onClick={() => choose(s.id)} className={cx('num flex w-full items-baseline justify-between py-3 text-left transition-[padding,background-color,color] duration-400 ease-[var(--ease-out)]', s.id === chosen.id ? 'bg-ink px-4 text-warm' : 'hover:pl-3')}><span>{dateShort(s.departs)}{t(' to ', ' – ')}{dateShort(s.returns)}</span><span className={cx('text-[0.9375rem]', s.id !== chosen.id && 'text-muted')}>{price(s.from)}</span></button></li>)}</ul>
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-8 grid items-end gap-8 sm:grid-cols-[1fr_16rem]">
              <div><h3 className="t-2">{dateLong(chosen.departs)}</h3><p className="mt-2 text-muted">{plural(chosen.nights, 'night')}, {t('back on', 'возвращение')} {dateLong(chosen.returns)}{t('. Prices per person, two sharing.', '. Цена за человека при двух гостях в каюте.')}</p></div>
              <div className="relative hidden aspect-[3/2] overflow-hidden sm:block"><AnimatePresence initial={false}><motion.div key={shown} className="absolute inset-0" initial={{ clipPath: 'inset(100% 0% 0% 0%)' }} animate={{ clipPath: 'inset(0% 0% 0% 0%)' }} exit={{ opacity: 0.999 }} transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}><Picture name={cabin(shown)!.image} sizes="16rem" /></motion.div></AnimatePresence></div>
            </div>
            <ul>
              {chosen.offers.map((o) => {
                const c = cabin(o.cabin)!, full = o.availability === 'waitlist'
                return (
                  <li key={o.cabin} onPointerEnter={() => setHover(o.cabin)} onPointerLeave={() => setHover(null)} className={cx('grid items-center gap-x-6 gap-y-3 border-t border-line py-5 last:border-b sm:grid-cols-[1fr_9rem_11rem]', wanted === o.cabin && 'bg-warm px-4')}>
                    <div><Link to={`/suites/${c.id}`} className="t-4 hover:text-sea">{c.name}</Link><p className="text-[0.9375rem] text-muted">{c.area}{c.balcony ? t(`, balcony ${c.balcony}`, `, балкон ${c.balcony}`) : ''}, {c.guests} {t('guests', 'гостей')}</p></div>
                    <div className="num"><p className={cx('t-4', full && 'text-muted line-through')}>{price(o.price)}</p><p className="text-[0.875rem] text-muted">{full ? t('Sold out', 'Мест нет') : o.availability === 'few' ? t(`${o.left} left`, `Осталось ${o.left}`) : t('Available', 'Есть места')}</p></div>
                    {full ? <Link to="/contact?topic=waiting-list" className="btn btn-line">{t('Waiting list', 'В лист ожидания')}</Link> : <Link to={`/book/${chosen.id}?cabin=${o.cabin}`} className="btn">{t('Select', 'Выбрать')}</Link>}
                  </li>
                )
              })}
            </ul>
            <p className="mt-5 text-[0.9375rem] text-muted">{t('Sample prices and availability for a fictional company. No real booking is made.', 'Цены и места показаны для примера, компания вымышленная. Настоящего бронирования нет.')}</p>
          </div>
        </div>
      </div>
    </section>
  )
}
