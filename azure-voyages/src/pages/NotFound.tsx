import { Link } from 'react-router-dom'
import { Picture } from '@/components/Picture'
import { usePageMeta } from '@/hooks/usePageMeta'
import { usePageTone } from '@/lib/tone'
import { t } from '@/lib/lang'

export default function NotFound() {
  usePageTone('dark')
  usePageMeta(t('Page not found', 'Страница не найдена'))
  return (
    <section className="on-dark relative flex min-h-svh items-end overflow-hidden bg-night text-warm">
      <div className="absolute inset-0"><Picture name="alta" sizes="100vw" priority /></div>
      <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(7,20,35,.85),rgba(7,20,35,.15)_75%)]" />
      <div className="shell relative pt-40 pb-14"><h1 className="t-hero">{t('Off the chart', 'Этого нет на карте')}</h1><p className="lead mt-5 max-w-[38ch]">{t('This page does not exist, or it has moved. The voyages and the route map are still where they were.', 'Такой страницы нет, или она переехала. Круизы и карта маршрутов на прежнем месте.')}</p><div className="mt-8 flex flex-wrap gap-3"><Link to="/voyages" className="btn btn-gold">{t('See voyages', 'Выбрать круиз')}</Link><Link to="/route-map" className="btn btn-ghost">{t('Open the route map', 'Открыть карту')}</Link></div></div>
    </section>
  )
}
