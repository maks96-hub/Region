import { useRef, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Mask, Uncover } from '@/components/motion'
import { Picture } from '@/components/Picture'
import { CONTACT } from '@/data/info'
import { Field, type Errors } from '@/features/booking/GuestForm'
import { usePageMeta } from '@/hooks/usePageMeta'
import { scrollToTarget } from '@/lib/motion'
import { usePageTone } from '@/lib/tone'
import { t } from '@/lib/lang'

const TOPICS = [['booking', t('A new booking', 'Новое бронирование')], ['existing', t('A booking I already have', 'У меня уже есть бронирование')], ['waiting-list', t('Waiting list for a cabin', 'Лист ожидания каюты')], ['groups', t('A group of ten or more', 'Группа от десяти человек')], ['access', t('Accessibility', 'Доступность для людей с инвалидностью')], ['other', t('Something else', 'Другое')]]

export default function Contact() {
  usePageTone('light')
  usePageMeta(t('Contact', 'Контакты'), t('Phone, email and opening hours of the Azure Voyages office.', 'Телефон, почта и часы работы офиса Azure Voyages.'))
  const [q] = useSearchParams()
  const [form, setForm] = useState({ name: '', email: '', topic: TOPICS.some(([v]) => v === q.get('topic')) ? q.get('topic')! : 'booking', message: '' })
  const [errors, setErrors] = useState<Errors>({})
  const [sent, setSent] = useState(false)
  const card = useRef<HTMLDivElement>(null)
  const check = () => {
    const found: Errors = {}
    if (!form.name.trim()) found.name = t('Enter your name.', 'Введите имя.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) found['contact-email'] = t('Enter an email address such as name@example.com.', 'Введите адрес почты, например name@example.com.')
    if (form.message.trim().length < 10) found.message = t('Write a sentence or two, so that we can answer properly.', 'Напишите одно или два предложения, чтобы мы могли ответить по делу.')
    return found
  }
  const now = check()
  const shown: Errors = Object.fromEntries(Object.keys(errors).filter((k) => now[k]).map((k) => [k, now[k]!]))
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const found = check()
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) document.getElementById(first)?.focus()
    else { setSent(true); setTimeout(() => card.current && scrollToTarget(card.current, -140), 60) }
  }
  return (
    <>
      <section className="shell pt-40 lg:pt-48"><Mask as="h1" now delay={0.2} className="t-hero">{t('Contact', 'Контакты')}</Mask></section>
      <section className="shell grid gap-x-[7vw] gap-y-14 pt-[8vh] pb-[14vh] lg:grid-cols-[1fr_1.15fr]">
        <div>
          <p className="t-2"><a href={CONTACT.phoneHref} className="transition-colors hover:text-sea">{CONTACT.phone}</a></p>
          <p className="mt-2 text-muted">{CONTACT.hours}</p>
          <dl className="mt-10">{[[t('Bookings and questions', 'Бронирование и вопросы'), CONTACT.email], [t('Groups', 'Группы'), CONTACT.groups], [t('Press', 'Для прессы'), CONTACT.press]].map(([k, v]) => <div key={k} className="grid gap-x-4 border-t border-line py-3.5 sm:grid-cols-[13rem_1fr]"><dt className="text-muted">{k}</dt><dd><a href={`mailto:${v}`} className="inline-link break-all">{v}</a></dd></div>)}<div className="grid gap-x-4 border-t border-line py-3.5 sm:grid-cols-[13rem_1fr]"><dt className="text-muted">{t('Office', 'Офис')}</dt><dd>{CONTACT.office}</dd></div><div className="grid gap-x-4 border-y border-line py-3.5 sm:grid-cols-[13rem_1fr]"><dt className="text-muted">{t('Guests on a voyage, day and night', 'Для гостей в круизе, круглые сутки')}</dt><dd className="num">{CONTACT.emergency}</dd></div></dl>
          <div className="mt-12 aspect-[3/2]"><Uncover from="left"><Picture name="deck-rail" sizes="(min-width: 64rem) 40vw, 92vw" /></Uncover></div>
        </div>
        <div ref={card} className="self-start bg-ivory p-6 sm:p-10">
          <AnimatePresence mode="wait" initial={false}>
            {sent ? (
              <motion.div key="sent" role="status" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}><h2 className="t-2">{t('Form completed', 'Форма заполнена')}</h2><p className="mt-4 max-w-[44ch]">{t('This is a demonstration, so your message was not sent and has not been stored. On a live site you would receive an answer within one working day.', 'Это демонстрация: сообщение никуда не ушло и нигде не сохранено. На настоящем сайте вам ответили бы в течение одного рабочего дня.')}</p><button type="button" className="btn btn-line mt-8" onClick={() => { setSent(false); setForm({ ...form, message: '' }) }}>{t('Write another message', 'Написать ещё одно')}</button></motion.div>
            ) : (
              <motion.form key="form" noValidate onSubmit={submit} exit={{ opacity: 0 }} className="grid gap-5">
                <h2 className="t-2">{t('Write to us', 'Напишите нам')}</h2>
                <p className="text-[0.9688rem] text-muted">{t('Azure Voyages is a fictional company. The form checks your entries but does not send them.', 'Azure Voyages — вымышленная компания. Форма проверяет поля, но ничего не отправляет.')}</p>
                <Field id="topic" label={t('Subject', 'Тема')}>{(p) => <select {...p} className="field" value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })}>{TOPICS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>}</Field>
                <div className="grid items-start gap-5 sm:grid-cols-2"><Field id="name" label={t('Name', 'Имя')} error={shown.name}>{(p) => <input {...p} className="field" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />}</Field><Field id="contact-email" label={t('Email', 'Почта')} error={shown['contact-email']}>{(p) => <input {...p} type="email" className="field" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />}</Field></div>
                <Field id="message" label={t('Message', 'Сообщение')} error={shown.message}>{(p) => <textarea {...p} rows={6} className="field" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />}</Field>
                <button type="submit" className="btn justify-self-start">{t('Send message', 'Отправить')}</button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </section>
    </>
  )
}
