import { useEffect, useState } from 'react'
import { Mask } from '@/components/motion'
import { CONDITIONS } from '@/data/info'
import { usePageMeta } from '@/hooks/usePageMeta'
import { cx } from '@/lib/format'
import { scrollToTarget } from '@/lib/motion'
import { usePageTone } from '@/lib/tone'
import { t } from '@/lib/lang'

export default function Conditions() {
  usePageTone('light')
  usePageMeta(t('Booking conditions', 'Условия бронирования'), t('Deposit, payment, cancellation charges, changes, documents and rules on board.', 'Предоплата, оплата, отмена, изменения, документы и правила на борту.'))
  const [now, setNow] = useState(CONDITIONS[0]!.id)
  useEffect(() => {
    const o = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setNow(e.target.id)), { rootMargin: '-25% 0px -65% 0px' })
    CONDITIONS.forEach((c) => { const el = document.getElementById(c.id); if (el) o.observe(el) })
    return () => o.disconnect()
  }, [])
  return (
    <div className="shell pt-40 pb-[14vh] lg:pt-48">
      <Mask as="h1" now delay={0.2} className={t('t-hero max-w-[9ch]', 't-hero')}>{t('Booking conditions', 'Условия бронирования')}</Mask>
      <p className="lead mt-8 max-w-[52ch]">{t('Written for a fictional company, so that this demonstration is complete. They are not a contract.', 'Написаны для вымышленной компании, чтобы демонстрация была полной. Это не договор.')}</p>
      <div className="mt-[9vh] grid gap-x-[6vw] gap-y-10 lg:grid-cols-[18rem_1fr]">
        <nav aria-label={t('Sections', 'Разделы')} className="lg:sticky lg:top-32 lg:self-start"><ul className="border-l border-line">{CONDITIONS.map((c) => <li key={c.id}><a href={`#${c.id}`} onClick={(e) => { e.preventDefault(); scrollToTarget(`#${c.id}`, -110) }} className={cx('-ml-px block border-l py-2 pl-5 transition-colors', now === c.id ? 'border-ink' : 'border-transparent text-muted hover:text-ink')}>{c.title}</a></li>)}</ul></nav>
        <div className="grid gap-14">
          {CONDITIONS.map((c) => (
            <section key={c.id} id={c.id} className="max-w-[46rem] scroll-mt-28">
              <h2 className="t-2">{c.title}</h2>
              {c.paragraphs.map((p) => <p key={p} className="mt-4">{p}</p>)}
              {c.table && <table className="num mt-6 w-full border-collapse text-left"><thead><tr>{c.table.head.map((h) => <th key={h} scope="col" className="border-b border-ink py-3 font-semibold">{h}</th>)}</tr></thead><tbody>{c.table.rows.map((r) => <tr key={r[0]} className="border-b border-line">{r.map((x) => <td key={x} className="py-3">{x}</td>)}</tr>)}</tbody></table>}
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
