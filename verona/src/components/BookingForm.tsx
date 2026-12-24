import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { room, site } from '../config/site'
import { calendarFile, firstOpen, isDemo, slotsFor, submitReservation, validate, type Booking, type Errors, type Result } from '../lib/booking'
import { longDate } from '../lib/time'
import { Button } from './Button'
import { Calendar } from './Calendar'
import { Arrow } from './Dialog'
import type { Draft } from './Reservation'

type Step = 'table' | 'details' | 'done'
const slide = { initial: { opacity: 0, x: 36 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -36 }, transition: { duration: 0.4, ease: [0.19, 1, 0.22, 1] as const } }
const people = (n: number) => `${n} ${n === 1 ? 'guest' : 'guests'}`

export function BookingForm({ initial, onDone, heading }: { initial?: Draft; onDone?: () => void; heading?: boolean }) {
  const [b, setB] = useState<Booking>(() => {
    const f = firstOpen()
    const date = initial?.date ?? f.date
    const time = initial?.time ?? (date === f.date ? f.time : '')
    return { guests: initial?.guests ?? 2, date, time, name: '', phone: '', email: '', note: '' }
  })
  const [step, setStep] = useState<Step>(initial?.date && initial?.time ? 'details' : 'table')
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const top = useRef<HTMLDivElement>(null)
  const moved = useRef(false)

  const set = <K extends keyof Booking>(k: K, v: Booking[K]) => {
    setB((x) => ({ ...x, [k]: v }))
    setErrors((e) => ({ ...e, [k]: undefined }))
  }
  const slots = slotsFor(b.date)
  const pickDate = (iso: string) => {
    const all = slotsFor(iso).flatMap((s) => s.times)
    setB((x) => ({ ...x, date: iso, time: all.includes(x.time) ? x.time : '' }))
  }
  const go = (s: Step) => { moved.current = true; setStep(s) }
  useEffect(() => {
    if (!moved.current) return
    top.current?.focus({ preventScroll: true })
    top.current?.scrollIntoView({ block: 'nearest' })
  }, [step])

  const next = () => {
    if (!b.time) return setErrors({ time: 'Please choose a time.' })
    go('details')
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const v = validate(b)
    setErrors(v)
    const first = (['time', 'name', 'phone', 'email'] as const).find((k) => v[k])
    if (first === 'time') return go('table')
    if (first) return document.getElementById(`${uid}-${first}`)?.focus()
    setBusy(true)
    setFailed(false)
    try {
      setResult(await submitReservation(b))
      go('done')
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }
  const uid = useId()
  const summary = `${people(b.guests)}, ${longDate(b.date)}${b.time ? `, ${b.time}` : ''}`

  return (
    <div ref={top} tabIndex={-1} className="scroll-mt-[calc(var(--nav-h)+28px)] outline-none">
      <AnimatePresence mode="wait" initial={false}>
        {step === 'table' && (
          <motion.div key="table" {...slide}>
            {heading && <h2 className="t-h2 mb-8">Reserve a table</h2>}
            <fieldset>
              <legend className="mb-3 text-sand">Guests</legend>
              <div className="num flex flex-wrap gap-1.5">
                {Array.from({ length: room.maxOnline }, (_, i) => i + 1).map((n) => (
                  <button key={n} type="button" aria-pressed={b.guests === n} aria-label={people(n)} onClick={() => set('guests', n)} className={`grid size-12 place-items-center transition-colors duration-300 ${b.guests === n ? 'bg-brass text-ink' : 'shadow-[inset_0_0_0_1px_rgb(241_231_216/0.22)] hover:bg-cream/10'}`}>
                    {n}
                  </button>
                ))}
              </div>
              <p className="t-small mt-3 text-sand">
                Nine or more: <a className="link link-on" href={site.phoneHref}>{site.phone}</a>
              </p>
            </fieldset>
            <div className="mt-9 grid gap-x-14 gap-y-9 md:grid-cols-[minmax(0,21rem)_1fr]">
              <Calendar value={b.date} onChange={pickDate} />
              <fieldset className="num">
                <legend className="mb-4 font-display text-xl">{longDate(b.date)}</legend>
                {slots.map((s) => (
                  <div key={s.service} className="mb-6">
                    <p className="t-small mb-2.5 text-sand">{s.service}</p>
                    <div className="grid grid-cols-4 gap-1.5 md:grid-cols-3">
                      {s.times.map((t) => (
                        <button key={t} type="button" aria-pressed={b.time === t} onClick={() => set('time', t)} className={`h-12 transition-colors duration-300 ${b.time === t ? 'bg-brass text-ink' : 'shadow-[inset_0_0_0_1px_rgb(241_231_216/0.22)] hover:bg-cream/10'}`}>
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                {errors.time && <p role="alert" className="text-[#f0a084]">{errors.time}</p>}
              </fieldset>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
              <Button tone="solid" onClick={next} icon={<Arrow />}>Continue</Button>
              <p className="num text-sand" aria-live="polite">{summary}</p>
            </div>
          </motion.div>
        )}

        {step === 'details' && (
          <motion.form key="details" {...slide} onSubmit={submit} noValidate>
            <h2 className="t-h2">Your details</h2>
            <p className="num mt-4 flex flex-wrap items-baseline gap-x-5 text-sand">
              {summary}
              <button type="button" className="link link-on text-cream" onClick={() => go('table')}>Change</button>
            </p>
            <div className="mt-8 grid gap-x-10 gap-y-6 md:grid-cols-2">
              <Field id={`${uid}-name`} label="Name" value={b.name} error={errors.name} onChange={(v) => set('name', v)} autoComplete="name" wide />
              <Field id={`${uid}-phone`} label="Phone number" type="tel" value={b.phone} error={errors.phone} onChange={(v) => set('phone', v)} autoComplete="tel" />
              <Field id={`${uid}-email`} label="Email" type="email" value={b.email} error={errors.email} onChange={(v) => set('email', v)} autoComplete="email" />
              <div className="md:col-span-2">
                <span className="field">
                  <textarea id={`${uid}-note`} placeholder=" " value={b.note} maxLength={400} onChange={(e) => set('note', e.target.value)} rows={2} />
                  <label htmlFor={`${uid}-note`}>Allergies, a high chair, a birthday (optional)</label>
                </span>
              </div>
            </div>
            <p className="t-small mt-7 max-w-[62ch] text-sand">
              We hold tables for fifteen minutes. Please cancel before noon on the day; later than that we charge €40 per guest.
            </p>
            {isDemo && <DemoNote className="mt-5">Demo mode: this site is not connected to a reservation system yet. The form checks your details but sends nothing.</DemoNote>}
            {failed && <p role="alert" className="mt-5 text-[#f0a084]">The request did not go through. Please try again, or call {site.phone}.</p>}
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
              <Button tone="solid" type="submit" disabled={busy}>{busy ? 'Sending' : isDemo ? 'Try the form' : 'Request this table'}</Button>
              <button type="button" className="link" onClick={() => go('table')}>Back</button>
            </div>
          </motion.form>
        )}

        {step === 'done' && result && (
          <motion.div key="done" {...slide} role="status">
            <Tick />
            {result.mode === 'demo' ? (
              <>
                <h2 className="t-h2 mt-7">The form works. Nothing was sent.</h2>
                <p className="t-lead mt-5 max-w-[52ch] text-sand">
                  This is a demo, so there is no booking behind it: your details were neither sent nor stored. Once a reservation system is connected, this is where a guest would read the confirmation.
                </p>
              </>
            ) : (
              <>
                <h2 className="t-h2 mt-7">Request received</h2>
                <p className="t-lead mt-5 max-w-[52ch] text-sand">
                  We will confirm by email to {b.email}, usually within the hour when the restaurant is open.{result.reference ? ` Reference ${result.reference}.` : ''}
                </p>
              </>
            )}
            <dl className="num mt-9 grid max-w-[34rem] grid-cols-[8rem_1fr] gap-y-3 border-y border-cream/15 py-6">
              <dt className="text-sand">Table for</dt><dd>{people(b.guests)}</dd>
              <dt className="text-sand">Date</dt><dd>{longDate(b.date)}</dd>
              <dt className="text-sand">Time</dt><dd>{b.time}</dd>
              <dt className="text-sand">Name</dt><dd className="break-words">{b.name}</dd>
              {b.note && <><dt className="text-sand">Note</dt><dd className="break-words">{b.note}</dd></>}
            </dl>
            <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-3">
              {onDone ? <Button tone="solid" onClick={onDone}>Close</Button> : <Button tone="solid" to="/menu">See the menu</Button>}
              {result.mode === 'sent' && <a className="link link-on" href={calendarFile(b)} download="verona-table.ics">Add to calendar</a>}
              {result.mode === 'demo' && <button type="button" className="link link-on" onClick={() => go('table')}>Start again</button>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function DemoNote({ children, className = '' }: { children: string; className?: string }) {
  return <p className={`t-small max-w-[62ch] border-l border-brass pl-4 ${className}`}>{children}</p>
}

function Field({ id, label, value, onChange, error, type = 'text', autoComplete, wide }: { id: string; label: string; value: string; onChange: (v: string) => void; error?: string; type?: string; autoComplete?: string; wide?: boolean }) {
  return (
    <div className={wide ? 'md:col-span-2' : ''}>
      <span className="field" data-bad={!!error}>
        <input id={id} type={type} placeholder=" " value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} />
        <label htmlFor={id}>{label}</label>
      </span>
      {error && <p id={`${id}-e`} className="t-small mt-2 text-[#f0a084]">{error}</p>}
    </div>
  )
}

function Tick() {
  return (
    <svg viewBox="0 0 64 64" className="size-16 text-brass" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
      <motion.circle cx="32" cy="32" r="30" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: 'easeInOut' }} />
      <motion.path d="M20 33l8.5 8.5L45 24" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, delay: 0.7, ease: 'easeOut' }} />
    </svg>
  )
}
