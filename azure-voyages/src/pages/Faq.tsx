import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Mask, Uncover } from '@/components/motion'
import { Picture } from '@/components/Picture'
import { CONTACT, FAQ } from '@/data/info'
import { usePageMeta } from '@/hooks/usePageMeta'
import { cx } from '@/lib/format'
import { usePageTone } from '@/lib/tone'
import { t } from '@/lib/lang'

export default function Faq() {
  usePageTone('light')
  usePageMeta(t('Questions and answers', 'Вопросы и ответы'), t('What the fare includes, deposits, changes, documents, health and rules on board.', 'Что входит в цену, предоплата, изменения, документы, здоровье и правила на борту.'))
  const [open, setOpen] = useState('0-0')
  return (
    <>
      <section className="shell grid gap-x-[6vw] gap-y-10 pt-40 pb-[10vh] lg:grid-cols-[1.5fr_1fr] lg:items-end lg:pt-48"><Mask as="h1" now delay={0.2} className="t-hero max-w-[8ch]">{t('Questions and answers', 'Вопросы и ответы')}</Mask><div className="aspect-[4/3] max-lg:hidden"><Uncover from="right" delay={0.4}><Picture name="porthole" sizes="34vw" priority /></Uncover></div></section>
      <div className="shell grid gap-[9vh] pb-[14vh]">
        {FAQ.map((g, gi) => (
          <section key={g.title} className="grid gap-x-[6vw] gap-y-6 lg:grid-cols-[1fr_2fr]" aria-labelledby={`faq-${gi}`}>
            <h2 id={`faq-${gi}`} className="t-2 lg:sticky lg:top-32 lg:self-start">{g.title}</h2>
            <div>
              {g.items.map((q, i) => {
                const id = `${gi}-${i}`, on = open === id
                return (
                  <div key={q.q} className="border-t border-line last:border-b">
                    <h3 className="font-sans"><button type="button" aria-expanded={on} aria-controls={`a-${id}`} onClick={() => setOpen(on ? '' : id)} className="flex w-full items-center justify-between gap-6 py-5 text-left text-[1.125rem] font-medium"><span>{q.q}</span><span aria-hidden="true" className="relative h-3.5 w-3.5 shrink-0"><span className="absolute top-1/2 h-px w-full bg-ink" /><span className={cx('absolute top-1/2 h-px w-full bg-ink transition-transform duration-500 ease-[var(--ease-out)]', !on && 'rotate-90')} /></span></button></h3>
                    <AnimatePresence initial={false}>{on && <motion.div id={`a-${id}`} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden"><p className="max-w-[62ch] pb-6 text-muted">{q.a}</p></motion.div>}</AnimatePresence>
                  </div>
                )
              })}
            </div>
          </section>
        ))}
      </div>
      <section className="on-dark bg-navy py-[11vh] text-warm"><div className="shell flex flex-wrap items-end justify-between gap-8"><h2 className="t-2 max-w-[18ch]">{t('Not answered here? Write or call.', 'Не нашли ответа? Напишите или позвоните.')}</h2><div className="flex flex-wrap items-center gap-6"><p className="num text-silver">{CONTACT.hours}</p><Link to="/contact" className="btn btn-gold">{t('Contact us', 'Написать нам')}</Link></div></div></section>
    </>
  )
}
