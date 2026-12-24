import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { SplitText } from 'gsap/SplitText'
import { SAILINGS } from '@/data/sailings'
import { writeCriteria } from '@/features/search/criteria'
import { SearchFields } from '@/features/search/SearchFields'
import { MOTION, useGsap } from '@/hooks/useGsap'
import { plural } from '@/lib/format'
import { gsap } from '@/lib/motion'
import type { SearchCriteria } from '@/services/booking'
import { filterSailings } from '@/services/booking/search'
import { t } from '@/lib/lang'

/** One paragraph that darkens word by word while it is read, followed by the search. */
export function Statement() {
  const navigate = useNavigate()
  const [criteria, setCriteria] = useState<SearchCriteria>({ guests: 2 })
  const count = useMemo(() => filterSailings(SAILINGS, criteria).length, [criteria])
  const ref = useGsap<HTMLElement>((el, media) => {
    media.add(MOTION, () => {
      const p = el.querySelector('[data-read]')
      const split = SplitText.create(p, { type: 'words', aria: 'none', wordDelimiter: ' ' })
      gsap.fromTo(split.words, { opacity: 0.16 }, { opacity: 1, stagger: 0.05, ease: 'none', scrollTrigger: { trigger: p, start: 'top 82%', end: 'bottom 48%', scrub: 0.4 } })
      gsap.from('[data-search]', { y: 90, scrollTrigger: { trigger: '[data-search]', start: 'top 100%', end: 'top 62%', scrub: 0.6 }, ease: 'none' })
      return () => split.revert()
    })
  }, [])
  const submit = (e: FormEvent) => { e.preventDefault(); navigate(`/voyages?${writeCriteria(criteria)}`) }
  return (
    <section ref={ref} className="relative bg-warm pt-[14vh] pb-[16vh]" aria-label={t('About Azure Voyages', 'О компании Azure Voyages')}>
      <div className="shell">
        <p data-read className="ml-auto max-w-[30ch] font-display text-[clamp(1.9rem,4.1vw,4.2rem)] leading-[1.12] tracking-[-0.012em] lg:mr-[6vw]">
          {t('We run five ships, the smallest for 480 guests and the largest for 2,180. They stay in port late, sail with about one crew member for every two guests, and every price you see here is the price you pay.', 'У нас пять кораблей: на самом маленьком 480 гостей, на самом большом 2 180. Они стоят в портах допоздна, на двух гостей приходится примерно один член экипажа, а цена на сайте и есть та цена, которую вы платите.')}
        </p>
        <form data-search onSubmit={submit} className="relative mt-[12vh] border border-line bg-ivory p-5 sm:p-8 lg:p-10" aria-label={t('Find a voyage', 'Подбор круиза')}>
          <div className="mb-7 flex flex-wrap items-baseline justify-between gap-3"><h2 className="t-3">{t('Find a voyage', 'Подобрать круиз')}</h2><p className="small text-muted num" aria-live="polite">{count ? t(`${plural(count, 'departure')} match`, `Нашлось: ${plural(count, 'departure')}`) : t('No departures match. Try another month or cabin.', 'Ничего не нашлось. Попробуйте другой месяц или каюту.')}</p></div>
          <SearchFields value={criteria} onChange={(n) => setCriteria({ ...criteria, ...n })} className="grid gap-x-5 gap-y-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6" />
          <button type="submit" className="btn mt-7 w-full sm:w-auto">{t('Show voyages', 'Показать круизы')}</button>
        </form>
      </div>
    </section>
  )
}
