import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Mask } from '@/components/motion'
import { Picture } from '@/components/Picture'
import { SAILINGS, type Sailing } from '@/data/sailings'
import { SORTS, useCriteria } from '@/features/search/criteria'
import { SailingCard } from '@/features/search/SailingCard'
import { SearchFields } from '@/features/search/SearchFields'
import { usePageMeta } from '@/hooks/usePageMeta'
import { cx, month, plural, price } from '@/lib/format'
import { ScrollTrigger } from '@/lib/motion'
import { usePageTone } from '@/lib/tone'
import { booking, type SearchCriteria } from '@/services/booking'
import { t } from '@/lib/lang'

const PAGE = 12
const CEILING = 8000
const ON_SALE = SAILINGS.filter((s) => s.offers.some((o) => o.availability !== 'waitlist')).length

export default function Voyages() {
  usePageTone('light')
  usePageMeta(t('Voyages and departure dates', 'Круизы и даты отправления'), t('Search all departures by region, port, date, length, guests and cabin. Prices per person in euros, including port charges and taxes.', 'Все отправления: поиск по региону, порту, дате, длительности, числу гостей и каюте. Цены в евро за человека, портовые сборы и налоги включены.'))
  const [criteria, update, reset] = useCriteria()
  const [found, setFound] = useState<Sailing[] | null>(null)
  const [error, setError] = useState(false)
  const [shown, setShown] = useState(PAGE)
  const [open, setOpen] = useState(false)
  const key = JSON.stringify(criteria)

  useEffect(() => {
    let live = true
    setError(false)
    booking.search(JSON.parse(key) as SearchCriteria).then((r) => { if (live) { setFound(r); setShown(PAGE); requestAnimationFrame(() => ScrollTrigger.refresh()) } }, () => live && setError(true))
    return () => { live = false }
  }, [key])

  const groups = useMemo(() => {
    const list = (found ?? []).slice(0, shown)
    if (criteria.sort && criteria.sort !== 'date') return [{ title: '', items: list }]
    const out: { title: string; items: Sailing[] }[] = []
    for (const s of list) { const m = month(s.departs); if (out.at(-1)?.title === m) out.at(-1)!.items.push(s); else out.push({ title: m, items: [s] }) }
    return out
  }, [found, shown, criteria.sort])
  const dirty = Object.entries(criteria).some(([k, v]) => v != null && k !== 'sort' && k !== 'guests')

  return (
    <>
      <section className="shell pt-36 pb-12 lg:pt-44">
        <div className="flex flex-wrap items-end justify-between gap-8"><Mask as="h1" now delay={0.2} className="t-hero">{t('Voyages', 'Круизы')}</Mask><p className="lead max-w-[34ch] pb-2">{t(`${ON_SALE} departures in the coming fifteen months. Prices are per person and include port charges, taxes and service.`, `${plural(ON_SALE, 'departure')} на ближайшие пятнадцать месяцев. Цены за человека, портовые сборы, налоги и обслуживание включены.`)}</p></div>
      </section>

      <div className="shell grid gap-x-[4vw] pb-[16vh] lg:grid-cols-[17rem_1fr]">
        <aside className="lg:sticky lg:top-28 lg:self-start" aria-label={t('Filters', 'Фильтры')}>
          <button type="button" className="btn btn-line mb-2 w-full lg:!hidden" aria-expanded={open} aria-controls="filters" onClick={() => setOpen(!open)}>{open ? t('Hide filters', 'Скрыть фильтры') : t('Filter voyages', 'Фильтры')}</button>
          <div id="filters" className={cx('border border-line bg-ivory p-5 lg:block lg:max-h-[calc(100svh-8.5rem)] lg:overflow-y-auto', open ? 'block' : 'hidden')} data-lenis-prevent>
            <SearchFields value={criteria} onChange={update} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1" />
            <PriceRange value={criteria.maxPrice} onChange={(maxPrice) => update({ maxPrice })} />
            {dirty && <button type="button" className="inline-link mt-5 text-[0.9375rem]" onClick={reset}>{t('Clear all filters', 'Сбросить фильтры')}</button>}
          </div>
        </aside>

        <section aria-label={t('Results', 'Результаты')} className="min-w-0 max-lg:mt-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4">
            <p className="num" aria-live="polite">{error ? t('The search is not available at the moment.', 'Поиск сейчас не работает.') : found ? t(`${plural(found.length, 'departure')} found`, `Найдено: ${plural(found.length, 'departure')}`) : t('Searching', 'Идёт поиск')}</p>
            <div className="flex items-center gap-3"><label htmlFor="sort" className="text-[0.9375rem] text-muted">{t('Sort by', 'Сортировка')}</label><select id="sort" className="field !min-h-11 !w-auto !py-2" value={criteria.sort ?? 'date'} onChange={(e) => update({ sort: e.target.value as SearchCriteria['sort'] })}>{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
          </div>
          {!found && !error && <ul aria-hidden="true">{[0, 1, 2].map((i) => <li key={i} className="grid gap-8 border-t border-line py-7 md:grid-cols-[15rem_1fr] xl:grid-cols-[19rem_1fr_14rem]"><div className="aspect-[4/3] animate-pulse bg-sand" /><div><div className="h-4 w-40 animate-pulse bg-sand" /><div className="mt-4 h-8 w-3/4 animate-pulse bg-sand" /><div className="mt-5 h-4 w-1/2 animate-pulse bg-sand" /></div></li>)}</ul>}
          {found && !found.length && (
            <div className="grid items-center gap-8 border-t border-line pt-8 md:grid-cols-2">
              <div><h2 className="t-2">{t('Nothing on these dates', 'На эти даты ничего нет')}</h2><p className="mt-4 max-w-[40ch]">{t('No departure matches all of your choices. Most regions are seasonal, so another month or a different cabin usually helps.', 'Ни одно отправление не подходит под все условия. Большинство регионов работает по сезонам, поэтому чаще всего помогает другой месяц или другая каюта.')}</p><div className="mt-7 flex flex-wrap gap-3">{criteria.month && <button type="button" className="btn" onClick={() => update({ month: undefined, exact: undefined })}>{t('Search all dates', 'Искать на все даты')}</button>}<button type="button" className="btn btn-line" onClick={reset}>{t('Clear all filters', 'Сбросить фильтры')}</button></div></div>
              <div className="aspect-[4/3]"><Picture name="deck-rail" sizes="(min-width: 48rem) 36vw, 92vw" /></div>
            </div>
          )}
          <motion.div key={key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
            {groups.map((g) => (
              <section key={g.title || 'all'} aria-label={g.title || t('Departures', 'Отправления')}>
                {g.title && <h2 className="t-2 border-t border-ink pt-5 pb-6">{g.title}</h2>}
                {g.items.map((s) => <SailingCard key={s.id} s={s} cabinType={criteria.cabin} />)}
              </section>
            ))}
          </motion.div>
          {found && found.length > shown && <div className="border-t border-line pt-8 text-center"><button type="button" className="btn" onClick={() => setShown(shown + PAGE)}>{t('Show', 'Показать ещё')} {Math.min(PAGE, found.length - shown)}{t(' more', '')}</button><p className="num mt-3 text-[0.9375rem] text-muted">{t(`${shown} of ${found.length} shown`, `Показано ${shown} из ${found.length}`)}</p></div>}
          {booking.demo && <p className="mt-10 border-t border-line pt-5 text-[0.9375rem] text-muted">{t('This is a demonstration. Azure Voyages is a fictional company, and dates, prices and availability come from sample data.', 'Это демонстрация. Компания Azure Voyages вымышленная, а даты, цены и места взяты из примера.')}</p>}
        </section>
      </div>
    </>
  )
}

function PriceRange({ value, onChange }: { value?: number; onChange: (v?: number) => void }) {
  const [draft, setDraft] = useState(value ?? CEILING)
  useEffect(() => setDraft(value ?? CEILING), [value])
  useEffect(() => { const next = draft >= CEILING ? undefined : draft; if (next === value) return; const t = setTimeout(() => onChange(next), 260); return () => clearTimeout(t) }) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="mt-5">
      <div className="flex items-baseline justify-between"><label htmlFor="max" className="label !mb-0">{t('Highest price per person', 'Цена за человека не выше')}</label></div>
      <input id="max" type="range" min={600} max={CEILING} step={100} value={draft} onChange={(e) => setDraft(Number(e.target.value))} className="range mt-3 w-full" aria-valuetext={draft >= CEILING ? t('Any price', 'Любая цена') : price(draft)} />
      <p className="num mt-1 text-[0.9375rem] text-muted">{draft >= CEILING ? t('Any price', 'Любая цена') : t(`Up to ${price(draft)}`, `До ${price(draft)}`)}</p>
    </div>
  )
}
