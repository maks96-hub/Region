import { Link } from 'react-router-dom'
import { Mask, Uncover } from '@/components/motion'
import { Picture } from '@/components/Picture'
import { CABINS } from '@/data/cabins'
import { SHIPS } from '@/data/ships'
import { cabinFrom } from '@/data/summary'
import { DESKTOP, useGsap } from '@/hooks/useGsap'
import { usePageMeta } from '@/hooks/usePageMeta'
import { cx, listOf, price } from '@/lib/format'
import { gsap } from '@/lib/motion'
import { usePageTone } from '@/lib/tone'
import { t } from '@/lib/lang'

export default function Suites() {
  usePageTone('light')
  usePageMeta(t('Cabins and suites', 'Каюты и люксы'), t('Five cabin types from 17 to 84 square metres. Compare size, beds, balcony, amenities and price per voyage.', 'Пять типов кают от 17 до 84 квадратных метров. Сравните площадь, кровати, балкон, оснащение и цену за круиз.'))
  const ref = useGsap<HTMLDivElement>((_, media) => {
    media.add(DESKTOP, () => {
      gsap.utils.toArray<HTMLElement>('[data-plan]').forEach((el) => gsap.from(el, { width: '0%', height: '0%', duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 95%', once: true } }))
    })
  }, [])
  return (
    <div ref={ref}>
      <section className="shell pt-40 pb-[9vh] lg:pt-52"><div className="flex flex-wrap items-end justify-between gap-8"><Mask as="h1" now delay={0.2} className="t-hero max-w-[9ch]">{t('Cabins and suites', 'Каюты и люксы')}</Mask><p className="lead max-w-[34ch] pb-2">{t('Five types, from 17 to 84 m². Service is the same in all of them. What changes is the space and the view.', 'Пять типов, от 17 до 84 м². Обслуживание везде одинаковое, разница в площади и виде из окна.')}</p></div></section>
      <div className="shell grid gap-[13vh] pb-[14vh]">
        {CABINS.map((c, i) => {
          const wide = i === 2 || i === 4, flip = i % 2 === 1
          return (
            <article key={c.id} className={cx('group relative grid items-end gap-x-[5vw] gap-y-7', !wide && 'lg:grid-cols-12')}>
              <div className={cx('overflow-hidden', wide ? 'aspect-[16/10] lg:aspect-[21/10]' : 'aspect-[4/3] lg:col-span-7', flip && !wide && 'lg:order-2 lg:col-start-6')}><Uncover from={wide ? 'iris' : flip ? 'right' : 'left'} drift={wide ? 4 : 0}><Picture name={c.image} sizes={wide ? '92vw' : '(min-width: 64rem) 55vw, 92vw'} /></Uncover></div>
              <div className={cx(wide ? 'grid gap-x-[5vw] gap-y-5 lg:grid-cols-[1.1fr_1fr_auto] lg:items-end' : 'lg:col-span-5', flip && !wide && 'lg:order-1')}>
                <div><h2 className="t-2"><Link to={`/suites/${c.id}`} className="after:absolute after:inset-0 after:content-['']">{c.name}</Link></h2><p className="mt-3 max-w-[44ch] text-muted">{c.line}</p></div>
                <dl className={cx('num text-[0.9688rem]', !wide && 'mt-7')}>{[[t('Area', 'Площадь'), c.balcony ? t(`${c.area} and a ${c.balcony} balcony`, `${c.area} и балкон ${c.balcony}`) : c.area], [t('Guests', 'Гости'), c.guests], [t('Price per voyage', 'Цена за круиз'), t(`from ${price(cabinFrom(c.id))} per person`, `от ${price(cabinFrom(c.id))} за человека`)]].map(([k, v]) => <div key={k} className="grid grid-cols-[9.5rem_1fr] border-t border-line py-2.5"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>)}</dl>
                <div className={cx(!wide && 'mt-7')}><span className="btn btn-line">{t('View details', 'Подробнее')}</span></div>
              </div>
            </article>
          )
        })}
      </div>
      <section className="bg-ivory py-[14vh]" aria-labelledby="compare">
        <div className="shell">
          <Mask id="compare" className="t-1">{t('Side by side', 'Все каюты рядом')}</Mask>
          <p className="mt-5 max-w-[50ch] text-muted">{t('The floor areas are drawn to the same scale. The lighter strip is the balcony.', 'Площади нарисованы в одном масштабе. Светлая полоса показывает балкон.')}</p>
          <div className="no-bar relative -mx-5 mt-[6vh] overflow-x-auto px-5">
            <table className="w-full min-w-[54rem] md:min-w-0 table-fixed border-collapse text-[0.9688rem]">
              <caption className="sr">{t('Comparison of the five cabin types', 'Сравнение пяти типов кают')}</caption>
              <thead><tr className="align-bottom"><th className="w-[7.5rem] lg:w-[11rem]"><span className="sr">{t('Feature', 'Параметр')}</span></th>{CABINS.map((c) => { const a = parseInt(c.area), b = parseInt(c.balcony ?? '0'), side = Math.sqrt(a / 84) * 100; return <th key={c.id} scope="col" className="pr-3 pb-5 text-left font-normal lg:pr-5"><span aria-hidden="true" className="flex h-44 items-end"><span className="flex h-full w-full items-end"><span data-plan className="flex flex-col" style={{ width: `${side}%`, height: `${side}%` }}>{b > 0 && <span className="block border border-b-0 border-sea bg-lagoon/25" style={{ height: `${(b / (a + b)) * 100}%` }} />}<span className="block grow bg-deep" /></span></span></span><Link to={`/suites/${c.id}`} className="t-4 mt-4 block hover:text-sea max-lg:text-[1.0625rem]">{c.name}</Link></th> })}</tr></thead>
              <tbody className="num">
                {([[t('Area', 'Площадь'), (c) => c.area], [t('Balcony', 'Балкон'), (c) => c.balcony ?? t('None', 'Нет')], [t('Guests', 'Гости'), (c) => c.guests], [t('Beds', 'Кровати'), (c) => c.beds], [t('Ships', 'Корабли'), (c) => { const on = SHIPS.filter((s) => s.cabinTypes.some((t) => t.id === c.id)); return on.length === SHIPS.length ? t('All five', 'Все пять') : listOf(on.map((s) => s.name.replace('Azure ', ''))) }], [t('Price from', 'Цена от'), (c) => price(cabinFrom(c.id))]] as [string, (c: (typeof CABINS)[number]) => string][]).map(([k, f]) => <tr key={k} className="border-t border-line align-top last:border-b"><th scope="row" className="py-3.5 text-left font-normal text-muted">{k}</th>{CABINS.map((c) => <td key={c.id} className="py-3.5 pr-5">{f(c)}</td>)}</tr>)}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  )
}
