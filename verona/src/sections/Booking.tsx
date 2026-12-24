import { useMemo, useRef, useState, type ReactNode } from 'react'
import { Button } from '../components/Button'
import { Photo } from '../components/Photo'
import { useReservation } from '../components/Reservation'
import { TransitionLink } from '../components/Transition'
import { room } from '../config/site'
import { firstOpen, slotsFor } from '../lib/booking'
import { useMotion } from '../lib/motion'
import { addDays, longDate, munichNow } from '../lib/time'

const words = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight']

/** Бронь одной фразой: каждое подчёркнутое слово можно изменить. */
export function Booking() {
  const ref = useRef<HTMLElement>(null)
  useMotion(ref)
  const { openReservation } = useReservation()
  const first = useMemo(firstOpen, [])
  const [guests, setGuests] = useState(2)
  const [date, setDate] = useState(first.date)
  const [time, setTime] = useState(first.time)

  const days = useMemo(() => {
    const today = munichNow().iso
    return Array.from({ length: 45 }, (_, i) => addDays(today, i)).filter((d) => slotsFor(d).length)
  }, [])
  const times = slotsFor(date).flatMap((s) => s.times)
  const pick = (d: string) => {
    const t = slotsFor(d).flatMap((s) => s.times)
    setDate(d)
    if (!t.includes(time)) setTime(t.includes('19:30') ? '19:30' : t[t.length - 1])
  }

  return (
    <section ref={ref} id="reserve" className="relative overflow-hidden bg-graphite" aria-label="Reserve a table">
      <div className="grid lg:grid-cols-[minmax(0,64fr)_minmax(0,36fr)]">
        <div className="flex flex-col justify-center px-[var(--gutter)] py-[clamp(80px,10vw,170px)]">
          <h2 className="t-lead font-sans text-sand">Reserve a table</h2>
          <p className="t-h1 num mt-6 !leading-[1.12]">
            A table for{' '}
            <Pick label="Number of guests" value={String(guests)} shown={words[guests - 1]} onChange={(v) => setGuests(Number(v))}>
              {words.slice(0, room.maxOnline).map((w, i) => <option key={w} value={i + 1}>{i + 1}</option>)}
            </Pick>{' '}
            on{' '}
            <Pick label="Date" value={date} shown={longDate(date)} onChange={pick}>
              {days.map((d) => <option key={d} value={d}>{longDate(d)}</option>)}
            </Pick>{' '}
            at{' '}
            <Pick label="Time" value={time} shown={time} onChange={setTime}>
              {times.map((t) => <option key={t} value={t}>{t}</option>)}
            </Pick>
            .
          </p>
          <div className="mt-12 flex flex-wrap items-center gap-x-9 gap-y-5">
            <Button tone="solid" onClick={() => openReservation({ guests, date, time })}>Continue</Button>
            <TransitionLink to="/reservations" className="link link-on">Cancellation, dress code, large groups</TransitionLink>
          </div>
        </div>
        <div data-reveal="right" className="relative min-h-[88vw] md:min-h-[60vw] lg:min-h-0"><Photo name="room-two" alt="Corner table laid for two beside a dark window" ratio="fill" className="!absolute inset-0" sizes="(min-width: 1024px) 36vw, 100vw" position="50% 70%" /></div>
      </div>
    </section>
  )
}

function Pick({ label, value, shown, onChange, children }: { label: string; value: string; shown: string; onChange: (v: string) => void; children: ReactNode }) {
  return (
    <span className="group relative inline-block text-brass">
      <span aria-hidden="true" className="underline decoration-brass/55 decoration-1 underline-offset-[0.13em] transition-colors duration-300 group-hover:decoration-brass group-has-[:focus-visible]:decoration-cream">{shown}</span>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 size-full cursor-pointer appearance-none bg-umber text-base text-cream opacity-0">
        {children}
      </select>
    </span>
  )
}
