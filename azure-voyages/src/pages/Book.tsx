import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Picture } from '@/components/Picture'
import { cabin } from '@/data/cabins'
import { departurePort, itinerary } from '@/data/itineraries'
import { fromPort } from '@/data/ports'
import { sailing, type Sailing } from '@/data/sailings'
import { ship } from '@/data/ships'
import { GuestForm, validate, type Errors } from '@/features/booking/GuestForm'
import { usePageMeta } from '@/hooks/usePageMeta'
import { cx, dateLong, plural, price } from '@/lib/format'
import { scrollToTarget } from '@/lib/motion'
import { usePageTone } from '@/lib/tone'
import { booking, cabinCapacity, type BookingConfirmation, type Guest, type Quote } from '@/services/booking'
import NotFound from './NotFound'
import { t } from '@/lib/lang'

const STEPS = [t('Cabin', 'Каюта'), t('Guests', 'Гости'), t('Review', 'Проверка'), t('Done', 'Готово')]
const blank = (): Guest => ({ firstName: '', lastName: '', born: '' })

export default function Book() {
  const { sailingId = '' } = useParams()
  const [q, setQ] = useSearchParams()
  const [s, setS] = useState<Sailing | null | undefined>(() => (booking.demo ? (sailing(sailingId) ?? null) : undefined))
  useEffect(() => {
    let live = true
    booking.sailing(sailingId).then((r) => live && setS(r), () => live && setS(null))
    return () => { live = false }
  }, [sailingId])
  usePageTone('light')
  usePageMeta(s ? t(`Book ${itinerary(s.itinerary)!.name}`, `Бронирование: ${itinerary(s.itinerary)!.name}`) : t('Departure not found', 'Отправление не найдено'))
  const open = useMemo(() => s?.offers.filter((o) => o.availability !== 'waitlist') ?? [], [s])
  const cabinId = (open.find((o) => o.cabin === q.get('cabin')) ?? open.find((o) => o.cabin === 'balcony') ?? open[0])?.cabin
  const limit = cabinId ? cabinCapacity(cabinId) : 2
  const [step, setStep] = useState(0)
  const [guests, setGuests] = useState<Guest[]>([blank(), blank()])
  const [contact, setContact] = useState({ email: '', phone: '' })
  const [notes, setNotes] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [quote, setQuote] = useState<Quote | null>(null)
  const [done, setDone] = useState<BookingConfirmation | null>(null)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const title = useRef<HTMLHeadingElement>(null)

  useEffect(() => { if (guests.length > limit) setGuests(guests.slice(0, limit)) }, [guests, limit])
  useEffect(() => {
    if (!s || !cabinId) return
    let live = true
    booking.quote(s.id, cabinId, guests.length).then((r) => live && setQuote(r), (e: Error) => live && setFailure(e.message))
    return () => { live = false }
  }, [s, cabinId, guests.length])

  // An error message goes away as soon as its field is right.
  const shown = useMemo(() => {
    if (!s || !Object.keys(errors).length) return errors
    const now: Errors = { ...validate(guests, contact, s.departs), ...(errors.terms && { terms: errors.terms }) }
    return Object.fromEntries(Object.keys(errors).filter((k) => now[k]).map((k) => [k, now[k]!]))
  }, [errors, guests, contact, s])

  if (s === undefined) return <div className="min-h-svh" aria-busy="true" />
  if (!s || !cabinId) return <NotFound />
  const it = itinerary(s.itinerary)!, chosen = cabin(cabinId)!
  const go = (n: number) => { setStep(n); setFailure(''); scrollToTarget(0); setTimeout(() => title.current?.focus({ preventScroll: true }), 80) }
  const count = (n: number) => setGuests(Array.from({ length: n }, (_, i) => guests[i] ?? blank()))
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (step === 0) return go(1)
    if (step === 1) {
      const found = validate(guests, contact, s.departs)
      setErrors(found)
      const first = Object.keys(found)[0]
      if (first) { const el = document.getElementById(first); el?.focus({ preventScroll: true }); if (el) scrollToTarget(el, -180); return }
      return go(2)
    }
    if (!agreed) { setErrors({ terms: t('Please confirm that you have read the booking conditions.', 'Подтвердите, что вам известны условия бронирования.') }); return document.getElementById('terms')?.focus() }
    setBusy(true); setFailure('')
    try { setDone(await booking.book({ sailingId: s.id, cabin: cabinId, guests, contact, notes })); go(3) } catch (err) { setFailure(err instanceof Error ? err.message : t('The booking could not be completed. Please try again.', 'Не получилось завершить бронирование. Попробуйте ещё раз.')) } finally { setBusy(false) }
  }

  return (
    <div className="shell pt-32 pb-[14vh] lg:pt-40">
      {booking.demo && <p className="mb-8 border border-gold bg-[#f7efdd] px-5 py-3.5 text-[0.9688rem]"><strong className="font-semibold">{t('Demonstration booking.', 'Пробное бронирование.')}</strong>{t(' No payment is taken, nothing is reserved and your details stay in this browser.', ' Денег мы не берём, ничего не бронируем, а ваши данные остаются в этом браузере.')}</p>}
      <ol className="mb-10 grid grid-cols-4 gap-2 sm:gap-4" aria-label={t('Booking steps', 'Шаги бронирования')}>
        {STEPS.map((name, i) => <li key={name} aria-current={i === step ? 'step' : undefined}><span className="relative block h-0.5 overflow-hidden bg-line"><span className={cx('absolute inset-0 origin-left bg-ink transition-transform duration-700 ease-[var(--ease-out)]', i <= step ? 'scale-x-100' : 'scale-x-0')} /></span>{i < step && step < 3 ? <button type="button" onClick={() => go(i)} className="inline-link mt-2.5 text-[0.875rem] sm:text-[0.9688rem]">{name}</button> : <span className={cx('mt-2.5 block text-[0.875rem] sm:text-[0.9688rem]', i > step && 'text-muted')}>{name}</span>}</li>)}
      </ol>
      <div className={cx('grid gap-x-[5vw] gap-y-12', step < 3 && 'lg:grid-cols-[1fr_23rem]')}>
        <form onSubmit={submit} noValidate className="min-w-0">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={step} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30, transition: { duration: 0.2 } }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
              <h1 ref={title} tabIndex={-1} className="t-2 outline-none">{[t('Choose a cabin', 'Выберите каюту'), t('Who is travelling?', 'Кто едет?'), t('Check the details', 'Проверьте данные'), t('Your demonstration booking', 'Ваше пробное бронирование')][step]}</h1>

              {step === 0 && (
                <div className="mt-8">
                  <div className="mb-8 max-w-60"><label htmlFor="count" className="label">{t('Number of guests', 'Число гостей')}</label><select id="count" className="field" value={guests.length} onChange={(e) => count(Number(e.target.value))}>{[1, 2, 3, 4, 5].filter((n) => n <= limit).map((n) => <option key={n} value={n}>{plural(n, 'guest')}</option>)}</select></div>
                  <fieldset><legend className="sr">{t('Cabin type', 'Тип каюты')}</legend>
                    {s.offers.map((o) => {
                      const c = cabin(o.cabin)!, full = o.availability === 'waitlist', small = cabinCapacity(o.cabin) < guests.length, on = o.cabin === cabinId
                      return (
                        <label key={o.cabin} className={cx('grid cursor-pointer grid-cols-[6.5rem_1fr] items-center gap-x-5 gap-y-2 border-t border-line py-4 transition-[background-color,padding] duration-400 last:border-b sm:grid-cols-[10rem_1fr_auto] sm:gap-x-7', on && 'bg-ivory px-3 sm:px-5', full && 'cursor-not-allowed opacity-50')}>
                          <input type="radio" name="cabin" className="peer sr" checked={on} disabled={full} onChange={() => { const n = new URLSearchParams(q); n.set('cabin', o.cabin); setQ(n, { replace: true, preventScrollReset: true }) }} />
                          <span className="block aspect-[4/3] overflow-hidden outline-offset-4 peer-focus-visible:outline-2 peer-focus-visible:outline-sea"><Picture name={c.image} sizes="10rem" alt="" /></span>
                          <span><span className="t-4 block">{c.name}</span><span className="block text-[0.9375rem] text-muted">{c.area}, {c.guests}{t(' guests', ' гостей')}{small && !full ? t(`. Fits ${cabinCapacity(o.cabin)}, so the number of guests will be reduced`, `. Вмещает до ${cabinCapacity(o.cabin)}, число гостей уменьшится`) : ''}</span><span className="block text-[0.9375rem]">{full ? t('Sold out', 'Мест нет') : o.availability === 'few' ? t(`${o.left} left`, `Осталось ${o.left}`) : on ? t('Selected', 'Выбрано') : ''}</span></span>
                          <span className="num col-start-2 sm:col-start-auto sm:text-right"><span className="t-4">{price(o.price)}</span> <span className="text-[0.875rem] text-muted sm:block">{t('per person', 'за человека')}</span></span>
                        </label>
                      )
                    })}
                  </fieldset>
                </div>
              )}

              {step === 1 && <div className="mt-8"><GuestForm guests={guests} contact={contact} notes={notes} errors={shown} onGuests={setGuests} onContact={setContact} onNotes={setNotes} /></div>}

              {step === 2 && (
                <div className="mt-8 grid gap-9">
                  <Review title={t('Cabin', 'Каюта')} edit={() => go(0)} rows={[[chosen.name, `${chosen.area}${chosen.balcony ? t(`, balcony ${chosen.balcony}`, `, балкон ${chosen.balcony}`) : ''}`], [t('Beds', 'Кровати'), chosen.beds]]} />
                  <Review title={t('Guests', 'Гости')} edit={() => go(1)} rows={guests.map((g) => [`${g.firstName} ${g.lastName}`, t(`Born ${dateLong(g.born)}`, `Дата рождения: ${dateLong(g.born)}`)] as [string, string])} />
                  <Review title={t('Contact', 'Контакты')} edit={() => go(1)} rows={[[t('Email', 'Почта'), contact.email], [t('Phone', 'Телефон'), contact.phone], ...(notes ? [[t('Requests', 'Пожелания'), notes] as [string, string]] : [])]} />
                  <div>
                    <label className="flex cursor-pointer items-start gap-3.5"><input id="terms" type="checkbox" checked={agreed} aria-invalid={shown.terms ? true : undefined} aria-describedby={shown.terms ? 'terms-note' : undefined} onChange={(e) => { setAgreed(e.target.checked); setErrors({}) }} className="mt-1 h-5 w-5 shrink-0 accent-[#1f7a84]" /><span>{t('I have read the ', 'Мне известны  ')}<Link to="/booking-conditions" target="_blank" className="inline-link">{t('booking conditions', 'условия бронирования')}</Link>{t(' and know that this is a demonstration.', ' , и я понимаю, что это демонстрация.')}</span></label>
                    {shown.terms && <p id="terms-note" className="mt-2 text-[0.875rem] text-[#96311f]">{shown.terms}</p>}
                  </div>
                </div>
              )}

              {step === 3 && done && (
                <div className="mt-6 grid gap-x-[5vw] gap-y-10 lg:grid-cols-[1fr_1fr]">
                  <div>
                    <p className="lead max-w-[42ch]">{done.demo ? t(`Reference ${done.reference}. This is what a guest would see after paying the deposit. Nothing has been reserved and no message has been sent.`, `Номер ${done.reference}. Так выглядела бы эта страница после предоплаты. Ничего не забронировано, писем мы не отправляли.`) : t(`Reference ${done.reference}. We have sent the confirmation to ${done.request.contact.email}.`, `Номер ${done.reference}. Подтверждение отправлено на ${done.request.contact.email}.`)}</p>
                    <dl className="num mt-8">{[[t('Voyage', 'Круиз'), it.name], [t('Departure', 'Отправление'), `${dateLong(s.departs)} ${fromPort(departurePort(it))}`], [t('Ship', 'Корабль'), ship(s.ship)!.name], [t('Cabin', 'Каюта'), chosen.name], [t('Guests', 'Гости'), done.request.guests.map((g) => `${g.firstName} ${g.lastName}`).join(', ')], [t('Total', 'Всего'), price(done.quote.total)], [t('Deposit', 'Предоплата'), price(done.quote.deposit)], [t('Balance due', 'Остаток до'), dateLong(done.quote.balanceDue)]].map(([k, v]) => <div key={k} className="grid grid-cols-[8rem_1fr] gap-4 border-t border-line py-3 last:border-b"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>)}</dl>
                    <div className="mt-8 flex flex-wrap gap-3"><Link to={`/voyages/${it.slug}`} className="btn">{t('Back to the voyage', 'Вернуться к круизу')}</Link><button type="button" className="btn btn-line" onClick={() => window.print()}>{t('Print', 'Распечатать')}</button></div>
                  </div>
                  <div className="aspect-[4/5] max-h-[80svh] w-full overflow-hidden"><Picture name={it.image} sizes="(min-width: 64rem) 42vw, 92vw" /></div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
          {failure && <p role="alert" className="mt-6 border border-[#a23a2a] px-5 py-3.5 text-[#96311f]">{failure}</p>}
          {step < 3 && <div className="mt-10 flex flex-wrap gap-3">{step > 0 && <button type="button" className="btn btn-line" onClick={() => go(step - 1)}>{t('Back', 'Назад')}</button>}<button type="submit" className="btn grow sm:grow-0" disabled={busy}>{busy ? t('One moment', 'Секунду') : [t('Continue to guests', 'Дальше: гости'), t('Continue to review', 'Дальше: проверка'), t('Complete demo booking', 'Завершить пробную бронь')][step]}</button></div>}
        </form>

        {step < 3 && (
          <aside className="self-start bg-ivory lg:sticky lg:top-28" aria-label={t('Your voyage', 'Ваш круиз')}>
            <div className="aspect-[16/9] overflow-hidden"><Picture name={it.image} sizes="(min-width: 64rem) 23rem, 92vw" /></div>
            <div className="p-6">
              <h2 className="t-3">{it.name}</h2>
              <p className="num mt-2 text-[0.9688rem] text-muted">{dateLong(s.departs)} {t('to', '–')} {dateLong(s.returns)}<br />{ship(s.ship)!.name}, {fromPort(departurePort(it))}</p>
              {quote && (
                <dl className="num mt-6 text-[0.9688rem]" aria-live="polite">
                  <Line k={`${chosen.name}, ${plural(guests.length, 'guest')}`} v={price(quote.total - quote.supplement)} />
                  {quote.supplement > 0 && <Line k={t('Single supplement', 'Доплата за одного')} v={price(quote.supplement)} />}
                  <Line k={t('Port charges, taxes and service', 'Портовые сборы, налоги, обслуживание')} v={t('included', 'включены')} />
                  <div className="flex items-baseline justify-between gap-4 border-t border-ink py-3"><dt>{t('Total', 'Всего')}</dt><dd className="t-3">{price(quote.total)}</dd></div>
                  <p className="text-[0.9375rem] text-muted">{quote.deposit === quote.total ? t('Departure is within 90 days, so the full amount would be due now.', 'До отправления меньше 90 дней, поэтому пришлось бы сразу оплатить всю сумму.') : t(`Deposit ${price(quote.deposit)}. The balance would be due on ${dateLong(quote.balanceDue)}.`, `Предоплата ${price(quote.deposit)}. Остаток нужно было бы оплатить до ${dateLong(quote.balanceDue)}.`)}{guests.length > 2 ? t(' Third and further guests pay 60% of the fare.', 'Третий и следующие гости платят 60% цены.') : ''}</p>
                </dl>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}

const Line = ({ k, v }: { k: string; v: string }) => <div className="flex items-baseline justify-between gap-4 border-t border-line py-2.5"><dt>{k}</dt><dd>{v}</dd></div>

function Review({ title, rows, edit }: { title: string; rows: [string, string][]; edit: () => void }) {
  return <section><div className="flex items-baseline justify-between"><h2 className="t-3">{title}</h2><button type="button" onClick={edit} className="inline-link text-[0.9375rem]">{t('Change', 'Изменить')}<span className="sr"> {title.toLowerCase()}</span></button></div><dl className="mt-3">{rows.map(([k, v], i) => <div key={i} className="grid gap-x-4 border-t border-line py-3 last:border-b sm:grid-cols-[14rem_1fr]"><dt className="break-words">{k}</dt><dd className="break-words text-muted">{v}</dd></div>)}</dl></section>
}
