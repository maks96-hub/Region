import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Picture } from '@/components/Picture'
import { cabin } from '@/data/cabins'
import { departurePort, itinerary } from '@/data/itineraries'
import { port } from '@/data/ports'
import { sailing, type Sailing } from '@/data/sailings'
import { ship } from '@/data/ships'
import { GuestForm, validate, type Errors } from '@/features/booking/GuestForm'
import { usePageMeta } from '@/hooks/usePageMeta'
import { cx, dateLong, plural, price } from '@/lib/format'
import { scrollToTarget } from '@/lib/motion'
import { usePageTone } from '@/lib/tone'
import { booking, cabinCapacity, type BookingConfirmation, type Guest, type Quote } from '@/services/booking'
import NotFound from './NotFound'

const STEPS = ['Cabin', 'Guests', 'Review', 'Done']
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
  usePageMeta(s ? `Book ${itinerary(s.itinerary)!.name}` : 'Departure not found')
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
    if (!agreed) { setErrors({ terms: 'Please confirm that you have read the booking conditions.' }); return document.getElementById('terms')?.focus() }
    setBusy(true); setFailure('')
    try { setDone(await booking.book({ sailingId: s.id, cabin: cabinId, guests, contact, notes })); go(3) } catch (err) { setFailure(err instanceof Error ? err.message : 'The booking could not be completed. Please try again.') } finally { setBusy(false) }
  }

  return (
    <div className="shell pt-32 pb-[14vh] lg:pt-40">
      {booking.demo && <p className="mb-8 border border-gold bg-[#f7efdd] px-5 py-3.5 text-[0.9688rem]"><strong className="font-semibold">Demonstration booking.</strong> No payment is taken, nothing is reserved and your details stay in this browser.</p>}
      <ol className="mb-10 grid grid-cols-4 gap-2 sm:gap-4" aria-label="Booking steps">
        {STEPS.map((name, i) => <li key={name} aria-current={i === step ? 'step' : undefined}><span className="relative block h-0.5 overflow-hidden bg-line"><span className={cx('absolute inset-0 origin-left bg-ink transition-transform duration-700 ease-[var(--ease-out)]', i <= step ? 'scale-x-100' : 'scale-x-0')} /></span>{i < step && step < 3 ? <button type="button" onClick={() => go(i)} className="inline-link mt-2.5 text-[0.875rem] sm:text-[0.9688rem]">{name}</button> : <span className={cx('mt-2.5 block text-[0.875rem] sm:text-[0.9688rem]', i > step && 'text-muted')}>{name}</span>}</li>)}
      </ol>
      <div className={cx('grid gap-x-[5vw] gap-y-12', step < 3 && 'lg:grid-cols-[1fr_23rem]')}>
        <form onSubmit={submit} noValidate className="min-w-0">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={step} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30, transition: { duration: 0.2 } }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
              <h1 ref={title} tabIndex={-1} className="t-2 outline-none">{['Choose a cabin', 'Who is travelling?', 'Check the details', 'Your demonstration booking'][step]}</h1>

              {step === 0 && (
                <div className="mt-8">
                  <div className="mb-8 max-w-60"><label htmlFor="count" className="label">Number of guests</label><select id="count" className="field" value={guests.length} onChange={(e) => count(Number(e.target.value))}>{[1, 2, 3, 4, 5].filter((n) => n <= limit).map((n) => <option key={n} value={n}>{plural(n, 'guest')}</option>)}</select></div>
                  <fieldset><legend className="sr">Cabin type</legend>
                    {s.offers.map((o) => {
                      const c = cabin(o.cabin)!, full = o.availability === 'waitlist', small = cabinCapacity(o.cabin) < guests.length, on = o.cabin === cabinId
                      return (
                        <label key={o.cabin} className={cx('grid cursor-pointer grid-cols-[6.5rem_1fr] items-center gap-x-5 gap-y-2 border-t border-line py-4 transition-[background-color,padding] duration-400 last:border-b sm:grid-cols-[10rem_1fr_auto] sm:gap-x-7', on && 'bg-ivory px-3 sm:px-5', full && 'cursor-not-allowed opacity-50')}>
                          <input type="radio" name="cabin" className="peer sr" checked={on} disabled={full} onChange={() => { const n = new URLSearchParams(q); n.set('cabin', o.cabin); setQ(n, { replace: true, preventScrollReset: true }) }} />
                          <span className="block aspect-[4/3] overflow-hidden outline-offset-4 peer-focus-visible:outline-2 peer-focus-visible:outline-sea"><Picture name={c.image} sizes="10rem" alt="" /></span>
                          <span><span className="t-4 block">{c.name}</span><span className="block text-[0.9375rem] text-muted">{c.area}, {c.guests} guests{small && !full ? `. Fits ${cabinCapacity(o.cabin)}, so the number of guests will be reduced` : ''}</span><span className="block text-[0.9375rem]">{full ? 'Sold out' : o.availability === 'few' ? `${o.left} left` : on ? 'Selected' : ''}</span></span>
                          <span className="num col-start-2 sm:col-start-auto sm:text-right"><span className="t-4">{price(o.price)}</span> <span className="text-[0.875rem] text-muted sm:block">per person</span></span>
                        </label>
                      )
                    })}
                  </fieldset>
                </div>
              )}

              {step === 1 && <div className="mt-8"><GuestForm guests={guests} contact={contact} notes={notes} errors={shown} onGuests={setGuests} onContact={setContact} onNotes={setNotes} /></div>}

              {step === 2 && (
                <div className="mt-8 grid gap-9">
                  <Review title="Cabin" edit={() => go(0)} rows={[[chosen.name, `${chosen.area}${chosen.balcony ? `, balcony ${chosen.balcony}` : ''}`], ['Beds', chosen.beds]]} />
                  <Review title="Guests" edit={() => go(1)} rows={guests.map((g) => [`${g.firstName} ${g.lastName}`, `Born ${dateLong(g.born)}`] as [string, string])} />
                  <Review title="Contact" edit={() => go(1)} rows={[['Email', contact.email], ['Phone', contact.phone], ...(notes ? [['Requests', notes] as [string, string]] : [])]} />
                  <div>
                    <label className="flex cursor-pointer items-start gap-3.5"><input id="terms" type="checkbox" checked={agreed} aria-invalid={shown.terms ? true : undefined} aria-describedby={shown.terms ? 'terms-note' : undefined} onChange={(e) => { setAgreed(e.target.checked); setErrors({}) }} className="mt-1 h-5 w-5 shrink-0 accent-[#1f7a84]" /><span>I have read the <Link to="/booking-conditions" target="_blank" className="inline-link">booking conditions</Link> and know that this is a demonstration.</span></label>
                    {shown.terms && <p id="terms-note" className="mt-2 text-[0.875rem] text-[#96311f]">{shown.terms}</p>}
                  </div>
                </div>
              )}

              {step === 3 && done && (
                <div className="mt-6 grid gap-x-[5vw] gap-y-10 lg:grid-cols-[1fr_1fr]">
                  <div>
                    <p className="lead max-w-[42ch]">{done.demo ? `Reference ${done.reference}. This is what a guest would see after paying the deposit. Nothing has been reserved and no message has been sent.` : `Reference ${done.reference}. We have sent the confirmation to ${done.request.contact.email}.`}</p>
                    <dl className="num mt-8">{[['Voyage', it.name], ['Departure', `${dateLong(s.departs)} from ${port(departurePort(it)).name}`], ['Ship', ship(s.ship)!.name], ['Cabin', chosen.name], ['Guests', done.request.guests.map((g) => `${g.firstName} ${g.lastName}`).join(', ')], ['Total', price(done.quote.total)], ['Deposit', price(done.quote.deposit)], ['Balance due', dateLong(done.quote.balanceDue)]].map(([k, v]) => <div key={k} className="grid grid-cols-[8rem_1fr] gap-4 border-t border-line py-3 last:border-b"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>)}</dl>
                    <div className="mt-8 flex flex-wrap gap-3"><Link to={`/voyages/${it.slug}`} className="btn">Back to the voyage</Link><button type="button" className="btn btn-line" onClick={() => window.print()}>Print</button></div>
                  </div>
                  <div className="aspect-[4/5] max-h-[80svh] w-full overflow-hidden"><Picture name={it.image} sizes="(min-width: 64rem) 42vw, 92vw" /></div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
          {failure && <p role="alert" className="mt-6 border border-[#a23a2a] px-5 py-3.5 text-[#96311f]">{failure}</p>}
          {step < 3 && <div className="mt-10 flex flex-wrap gap-3">{step > 0 && <button type="button" className="btn btn-line" onClick={() => go(step - 1)}>Back</button>}<button type="submit" className="btn grow sm:grow-0" disabled={busy}>{busy ? 'One moment' : ['Continue to guests', 'Continue to review', 'Complete demo booking'][step]}</button></div>}
        </form>

        {step < 3 && (
          <aside className="self-start bg-ivory lg:sticky lg:top-28" aria-label="Your voyage">
            <div className="aspect-[16/9] overflow-hidden"><Picture name={it.image} sizes="(min-width: 64rem) 23rem, 92vw" /></div>
            <div className="p-6">
              <h2 className="t-3">{it.name}</h2>
              <p className="num mt-2 text-[0.9688rem] text-muted">{dateLong(s.departs)} to {dateLong(s.returns)}<br />{ship(s.ship)!.name}, from {port(departurePort(it)).name}</p>
              {quote && (
                <dl className="num mt-6 text-[0.9688rem]" aria-live="polite">
                  <Line k={`${chosen.name}, ${plural(guests.length, 'guest')}`} v={price(quote.total - quote.supplement)} />
                  {quote.supplement > 0 && <Line k="Single supplement" v={price(quote.supplement)} />}
                  <Line k="Port charges, taxes and service" v="included" />
                  <div className="flex items-baseline justify-between gap-4 border-t border-ink py-3"><dt>Total</dt><dd className="t-3">{price(quote.total)}</dd></div>
                  <p className="text-[0.9375rem] text-muted">{quote.deposit === quote.total ? 'Departure is within 90 days, so the full amount would be due now.' : `Deposit ${price(quote.deposit)}. The balance would be due on ${dateLong(quote.balanceDue)}.`}{guests.length > 2 ? ' Third and further guests pay 60% of the fare.' : ''}</p>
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
  return <section><div className="flex items-baseline justify-between"><h2 className="t-3">{title}</h2><button type="button" onClick={edit} className="inline-link text-[0.9375rem]">Change<span className="sr"> {title.toLowerCase()}</span></button></div><dl className="mt-3">{rows.map(([k, v], i) => <div key={i} className="grid gap-x-4 border-t border-line py-3 last:border-b sm:grid-cols-[14rem_1fr]"><dt className="break-words">{k}</dt><dd className="break-words text-muted">{v}</dd></div>)}</dl></section>
}
