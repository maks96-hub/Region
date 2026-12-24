import { useRef, type ReactNode } from 'react'
import { BookingForm } from '../components/BookingForm'
import { Photo } from '../components/Photo'
import { hoursTable, site } from '../config/site'
import { useMotion } from '../lib/motion'
import { openStatus } from '../lib/time'
import { useTitle } from '../lib/title'

const rules: { title: string; body: ReactNode }[] = [
  { title: 'Cancelling', body: 'Free until noon on the day. After that, or if the table stays empty, we charge €40 per guest. Moving a booking to another day is always free.' },
  { title: 'Arriving late', body: 'We keep the table for fifteen minutes, then we call you. Tables are yours for two and a half hours, longer from Tuesday to Thursday.' },
  { title: 'What to wear', body: 'Whatever you would wear to dinner with friends you like. No sportswear, no jacket required.' },
  { title: 'Allergies and diets', body: 'Write them in the note or tell us at the table. For coeliac disease and nut allergies we need to know a day ahead.' },
  { title: 'Groups', body: <>Up to eight can book here. For nine to eighteen there is one long table by the courtyard with a set menu at €88. Call <a className="link link-on" href={site.phoneHref}>{site.phone}</a> or write to <a className="link link-on break-all" href={`mailto:${site.email}`}>{site.email}</a>.</> },
  { title: 'Children and dogs', body: 'Children are welcome; there are two high chairs and half portions of any pasta. Small dogs may sit under the table, not at the counter.' },
]

export default function Reservations() {
  useTitle('Reservations | VÉRONA, Munich', 'Book a table at VÉRONA in Munich. Opening hours, cancellation policy, dress code and group bookings.')
  const ref = useRef<HTMLDivElement>(null)
  useMotion(ref)
  return (
    <div ref={ref} className="bg-umber">
      <div className="grid lg:min-h-[100svh] lg:grid-cols-[minmax(0,34fr)_minmax(0,66fr)]">
        <div className="relative h-[46svh] overflow-hidden lg:sticky lg:top-0 lg:h-[100svh]"><Photo name="room-window" alt="Table for two set by a tall window at dusk" ratio="fill" className="size-full" sizes="(min-width: 1024px) 34vw, 100vw" position="50% 70%" eager /></div>
        <div className="px-[var(--gutter)] pb-20 pt-12 lg:px-[5.5vw] lg:pt-[calc(var(--nav-h)+4vh)]">
          <h1 className="t-h1">Reserve a table</h1>
          <p className="num mt-4 mb-10 text-sand">{openStatus().text}</p>
          <BookingForm />
        </div>
      </div>
      <section className="bg-ink py-[clamp(80px,9vw,150px)]" aria-label="Good to know">
        <div className="wrap grid gap-x-[6vw] gap-y-14 lg:grid-cols-[minmax(0,34fr)_minmax(0,66fr)]">
          <div>
            <h2 className="t-h2" data-split="lines">Before you come</h2>
            <dl className="num mt-9 max-w-[24rem]">
              {hoursTable.map((h) => (
                <div key={h.days} className="border-t border-cream/15 py-3"><dt className="text-sand">{h.days}</dt><dd>{h.time}</dd></div>
              ))}
            </dl>
            <p className="t-small mt-4 max-w-[24rem] text-sand">Closed 24 to 26 December and 1 January.</p>
          </div>
          <dl className="num grid gap-x-[4vw] gap-y-10 md:grid-cols-2">
            {rules.map((r) => (
              <div key={r.title} data-rise>
                <dt className="font-display text-[1.6rem] leading-tight">{r.title}</dt>
                <dd className="mt-2.5 max-w-[44ch] text-sand">{r.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </div>
  )
}
