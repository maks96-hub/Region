import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mask } from '@/components/motion'
import { Picture } from '@/components/Picture'
import { DESTINATIONS } from '@/data/destinations'
import { itinerariesIn, lowestPrice, monthsOf, nightsText } from '@/data/summary'
import { usePageMeta } from '@/hooks/usePageMeta'
import { DESKTOP, useGsap } from '@/hooks/useGsap'
import { cx, listOf, MONTHS, plural, price } from '@/lib/format'
import { gsap } from '@/lib/motion'
import { usePageTone } from '@/lib/tone'
import { t } from '@/lib/lang'

export default function Destinations() {
  usePageTone('light')
  usePageMeta(t('Destinations', 'Направления'), t('Eight cruise regions with their seasons, routes and prices: Mediterranean, Caribbean, Norway, Greece, the Riviera, the Gulf, Northern Europe and the South Pacific.', 'Восемь круизных регионов с сезонами, маршрутами и ценами: Средиземное и Карибское море, Норвегия, Греция, Ривьера, Персидский залив, Северная Европа и Южные моря.'))
  const [month, setMonth] = useState<number | null>(null)
  const open = DESTINATIONS.filter((d) => month === null || monthsOf(itinerariesIn(d.id)).has(month))
  return (
    <>
      <section className="shell pt-40 pb-[10vh] lg:pt-52">
        <div className="flex flex-wrap items-end justify-between gap-8"><Mask as="h1" now delay={0.2} className="t-hero">{t('Where we sail', 'Куда мы ходим')}</Mask><p className="lead max-w-[34ch] pb-2">{t('Each ship follows the weather. Pick a month to see which regions are open.', 'Каждый корабль идёт за хорошей погодой. Выберите месяц и посмотрите, какие регионы открыты.')}</p></div>
        <div className="mt-14 lg:mt-20">
          <div className="mb-6 grid grid-cols-6 border-t border-l border-line sm:hidden" role="group" aria-label={t('Month', 'Месяц')}>{MONTHS.map((m, i) => <button key={m} type="button" aria-pressed={month === i} aria-label={m} onClick={() => setMonth(month === i ? null : i)} className={cx('h-11 border-r border-b border-line text-[0.9375rem] transition-colors duration-300', month === i ? 'bg-ink text-warm' : 'text-muted')}>{m.slice(0, 3)}</button>)}</div>
          <div className="relative">
            <table className="w-full table-fixed border-collapse">
              <caption className="sr">{t('Months with departures in each region', 'Месяцы, в которые есть отправления, по регионам')}</caption>
              <thead><tr><th scope="col" className="w-[38%] text-left sm:w-[24%]"><span className="sr">{t('Region', 'Регион')}</span></th>{MONTHS.map((m, i) => <th key={m} scope="col" className="relative p-0 font-normal"><button type="button" aria-pressed={month === i} onClick={() => setMonth(month === i ? null : i)} className={cx('w-full py-3 text-[0.9375rem] max-sm:hidden transition-colors duration-300', month === i ? 'bg-ink text-warm' : 'text-muted hover:text-ink')}><span aria-hidden="true">{m.slice(0, 3)}</span><span className="sr">{m}</span></button><span className="block py-2 text-[0.8125rem] text-muted sm:hidden"><span aria-hidden="true">{m[0]}</span><span className="sr">{m}</span></span></th>)}</tr></thead>
              <tbody>
                {DESTINATIONS.map((d) => {
                  const on = monthsOf(itinerariesIn(d.id)), lit = open.includes(d)
                  return (
                    <tr key={d.id} className={cx('border-t border-line transition-opacity duration-500 last:border-b', !lit && 'opacity-30')}>
                      <th scope="row" className="py-1 text-left font-normal"><a href={`#${d.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(d.id)?.scrollIntoView({ behavior: 'smooth' }) }} className={cx('t-4 inline-block py-2.5 pr-2 max-sm:text-[1.0625rem] sm:pr-4 transition-colors hover:text-sea', t('whitespace-nowrap', 'xl:whitespace-nowrap'))}>{d.name}</a></th>
                      {MONTHS.map((m, i) => <td key={m} className="h-14 p-0">{on.has(i) ? <span className={cx('block h-2 bg-sea transition-colors duration-500', month === i && '!bg-gold', !on.has((i + 11) % 12) && 'ml-[18%] rounded-l-full', !on.has((i + 1) % 12) && 'mr-[18%] rounded-r-full')}><span className="sr">{t('departures', 'есть отправления')}</span></span> : null}</td>)}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-5 text-[0.9375rem] text-muted" aria-live="polite">{month === null ? t('Showing all departures currently on sale.', 'Показаны все отправления, которые сейчас в продаже.') : open.length ? `${MONTHS[month]}: ${listOf(open.map((d) => d.name))}.` : t(`No departures in ${MONTHS[month]}.`, `${MONTHS[month]}: отправлений нет.`)}</p>
        </div>
      </section>
      <Stack ids={open.map((d) => d.id)} />
    </>
  )
}

/** Full-screen pages that slide over each other. The page underneath sinks back a little. */
function Stack({ ids }: { ids: string[] }) {
  const key = ids.join()
  const ref = useGsap<HTMLDivElement>((el, media) => {
    media.add(DESKTOP, () => {
      const pages = gsap.utils.toArray<HTMLElement>('[data-page]', el)
      pages.forEach((p, i) => { if (i < pages.length - 1) gsap.to(p.firstElementChild, { scale: 0.92, filter: 'brightness(.55)', ease: 'none', scrollTrigger: { trigger: pages[i + 1], start: 'top bottom', end: 'top top', scrub: true } }) })
    })
  }, [key])
  return (
    <div ref={ref} key={key} className="bg-night">
      {ids.map((id, i) => {
        const d = DESTINATIONS.find((x) => x.id === id)!, routes = itinerariesIn(d.id)
        return (
          <section key={id} id={id} data-page className="on-dark sticky top-0 min-h-svh overflow-hidden max-lg:relative" aria-labelledby={`${id}-name`}>
            <div className="relative min-h-svh origin-top bg-night text-warm">
              <div className="absolute inset-0"><Picture name={d.image} sizes="100vw" /></div>
              <div className={cx('absolute inset-0', i % 2 ? 'bg-[linear-gradient(270deg,rgba(7,20,35,.86)_0%,rgba(7,20,35,.5)_38%,rgba(7,20,35,0)_70%)]' : 'bg-[linear-gradient(90deg,rgba(7,20,35,.86)_0%,rgba(7,20,35,.5)_38%,rgba(7,20,35,0)_70%)]', 'max-lg:bg-[linear-gradient(0deg,rgba(7,20,35,.92)_20%,rgba(7,20,35,.1)_80%)]')} />
              <div className={cx('shell relative flex min-h-svh flex-col justify-end py-14 lg:justify-center lg:py-28', i % 2 === 1 && 'lg:items-end')}>
                <div className="max-w-[38rem]">
                  <h2 id={`${id}-name`} className="t-1">{d.name}</h2>
                  <p className="lead mt-5">{d.line}</p>
                  <dl className="num mt-8 grid grid-cols-2 gap-x-8 gap-y-3 text-[0.9688rem]">{[[t('Season', 'Сезон'), d.season], [t('Length', 'Длительность'), nightsText(routes)], [t('Routes', 'Маршруты'), plural(routes.length, 'route')], [t('Price', 'Цена'), t(`from ${price(lowestPrice(routes))}`, `от ${price(lowestPrice(routes))}`)]].map(([k, v]) => <div key={k} className="hair border-t pt-2"><dt className="text-silver">{k}</dt><dd>{v}</dd></div>)}</dl>
                  <Link to={`/destinations/${d.id}`} className="btn btn-gold mt-9">{t(routes.length > 1 ? 'Explore routes' : 'Explore route', routes.length > 1 ? 'Смотреть маршруты' : 'Смотреть маршрут')}</Link>
                </div>
              </div>
            </div>
          </section>
        )
      })}
    </div>
  )
}
