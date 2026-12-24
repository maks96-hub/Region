import { Link, useParams } from 'react-router-dom'
import { Drift, Mask, Uncover } from '@/components/motion'
import { PhotoHero } from '@/components/PhotoHero'
import { Picture } from '@/components/Picture'
import { RouteRow } from '@/components/RouteRow'
import { DESTINATIONS, destination } from '@/data/destinations'
import { portsOf } from '@/data/itineraries'
import { port } from '@/data/ports'
import { itinerariesIn, lowestPrice, nightsText } from '@/data/summary'
import { usePageMeta } from '@/hooks/usePageMeta'
import { price } from '@/lib/format'
import { usePageTone } from '@/lib/tone'
import NotFound from './NotFound'
import { t } from '@/lib/lang'

export default function DestinationDetail() {
  const { slug = '' } = useParams()
  const d = destination(slug)
  usePageTone('dark')
  usePageMeta(d?.name ?? t('Page not found', 'Страница не найдена'), d?.line)
  if (!d) return <NotFound />
  const routes = itinerariesIn(d.id)
  const ports = [...new Set(routes.flatMap(portsOf))].map(port)
  const next = DESTINATIONS[(DESTINATIONS.indexOf(d) + 1) % DESTINATIONS.length]!
  return (
    <>
      <PhotoHero image={d.image} title={d.name}>
        <div className="mt-7 flex flex-wrap items-end justify-between gap-x-12 gap-y-6"><p className="lead max-w-[40ch]">{d.line}</p><p className="num lead">{nightsText(routes)}{t(', from ', ', от ')}{price(lowestPrice(routes))}</p></div>
      </PhotoHero>

      <section className="shell grid gap-x-[6vw] gap-y-12 py-[14vh] lg:grid-cols-[1.4fr_1fr]">
        <p className="font-display text-[clamp(1.6rem,2.7vw,2.7rem)] leading-[1.2]">{d.intro}</p>
        <dl className="self-start text-[1rem]">{[{ label: t('Season', 'Сезон'), value: d.season }, { label: t('Temperature', 'Температура'), value: d.weather }, ...d.facts].map((f) => <div key={f.label} className="hair grid grid-cols-[9rem_1fr] gap-4 border-t py-3.5 last:border-b"><dt className="text-muted">{f.label}</dt><dd>{f.value}</dd></div>)}</dl>
      </section>

      <section className="shell pb-[14vh]" aria-label={t('Photographs', 'Фотографии')}>
        <div className="grid grid-cols-12 items-start gap-4 lg:gap-8">
          <div className="col-span-12 aspect-[16/9] lg:col-span-8"><Uncover from="left"><Picture name={d.gallery[0]!} sizes="(min-width: 64rem) 62vw, 92vw" /></Uncover></div>
          <Drift by={40} className="col-span-7 lg:col-span-4 lg:mt-[18vh]"><div className="aspect-[4/5]"><Uncover from="up"><Picture name={d.gallery[1]!} sizes="(min-width: 64rem) 31vw, 54vw" /></Uncover></div></Drift>
          <Drift by={-25} className="col-span-5 mt-12 lg:col-span-5 lg:col-start-3 lg:-mt-[12vh]"><div className="aspect-[3/4] lg:aspect-[3/2]"><Uncover from="right"><Picture name={d.gallery[2]!} sizes="(min-width: 64rem) 40vw, 38vw" /></Uncover></div></Drift>
        </div>
      </section>

      <section className="bg-ivory py-[14vh]" aria-labelledby="routes">
        <div className="shell"><Mask id="routes" className="t-1 mb-[8vh]">{routes.length === 1 ? t('The route', 'Маршрут') : t('The routes', 'Маршруты')}</Mask><div className="grid gap-[12vh]">{routes.map((r, i) => <RouteRow key={r.slug} it={r} flip={i % 2 === 1} />)}</div></div>
      </section>

      <section className="on-dark bg-navy py-[14vh] text-warm" aria-labelledby="ports">
        <div className="shell grid gap-x-[6vw] gap-y-14 lg:grid-cols-2">
          <div>
            <Mask id="ports" by="words" className="t-2">{t('Ports of call', 'Порты захода')}</Mask>
            <ul className="mt-10">{ports.map((p) => <li key={p.id} className="hair grid grid-cols-[auto_1fr] items-baseline gap-4 border-t py-3 last:border-b"><span className="t-4">{p.name}</span><span className="text-right text-[0.9375rem] text-silver">{p.country}{p.tender ? t(', by tender', ', на катере') : ''}</span></li>)}</ul>
          </div>
          <div className="lg:pt-24">{d.notes.map((n) => <div key={n.title} className="mb-10 max-w-[48ch] last:mb-0"><h3 className="t-3">{n.title}</h3><p className="mt-2.5 text-silver">{n.text}</p></div>)}</div>
        </div>
      </section>

      <NextPanel to={`/destinations/${next.id}`} image={next.image} title={next.name} label={t('Next region', 'Следующий регион')} />
    </>
  )
}

/** Wide link to the following page, half a screen tall. */
export function NextPanel({ to, image, title, label }: { to: string; image: string; title: string; label: string }) {
  return (
    <Link to={to} className="on-dark group relative flex h-[58svh] items-end overflow-hidden bg-night text-warm" data-cursor={t('Open', 'Открыть')}>
      <div className="absolute inset-0"><Picture name={image} sizes="100vw" imgClassName="transition-[transform,opacity] duration-[1800ms] ease-[var(--ease-out)] group-hover:scale-[1.05]" /></div>
      <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(7,20,35,.78),rgba(7,20,35,.1)_70%)]" />
      <div className="shell relative flex flex-wrap items-end justify-between gap-5 pb-10"><span className="t-1">{title}</span><span className="link mb-3">{label}</span></div>
    </Link>
  )
}
