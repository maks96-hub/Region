import { reservationEndpoint, room, site } from '../config/site'
import { addDays, munichNow, servicesOn, toMin, toTime } from './time'

export type Booking = {
  guests: number
  date: string
  time: string
  name: string
  phone: string
  email: string
  note: string
}
export type Errors = Partial<Record<keyof Booking, string>>
export type Slots = { service: string; times: string[] }[]

const LEAD = 60 // минимум минут до посадки

export const isDemo = !reservationEndpoint

/** Времена посадки каждые полчаса. Прошедшие сегодня убираются. */
export function slotsFor(iso: string): Slots {
  const now = munichNow()
  if (iso < now.iso || iso > addDays(now.iso, room.bookAheadDays)) return []
  return servicesOn(iso)
    .map((s) => {
      const times: string[] = []
      for (let m = toMin(s.from); m <= toMin(s.lastSeating); m += 30) if (iso > now.iso || m >= now.minutes + LEAD) times.push(toTime(m))
      return { service: s.name, times }
    })
    .filter((s) => s.times.length)
}

/** Ближайший вечер, на который ещё можно записаться. */
export function firstOpen(): { date: string; time: string } {
  let d = munichNow().iso
  for (let i = 0; i < 20; i++, d = addDays(d, 1)) {
    const dinner = slotsFor(d).find((s) => s.service === 'Dinner')
    if (dinner) return { date: d, time: dinner.times.includes('19:30') ? '19:30' : dinner.times[0] }
  }
  return { date: d, time: '19:30' }
}

export function validate(b: Booking): Errors {
  const e: Errors = {}
  if (!slotsFor(b.date).some((s) => s.times.includes(b.time))) e.time = 'Please choose a time.'
  if (b.guests < 1 || b.guests > room.maxOnline) e.guests = 'Please choose the number of guests.'
  if (b.name.trim().length < 2) e.name = 'Please enter your name.'
  if (b.phone.replace(/\D/g, '').length < 7) e.phone = 'Please enter a number we can call.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(b.email.trim())) e.email = 'Please check the email address.'
  return e
}

export type Result = { mode: 'demo' } | { mode: 'sent'; reference?: string }

/**
 * Единственная точка отправки. Если VITE_RESERVATION_ENDPOINT не задан, запрос не уходит никуда
 * и форма прямо об этом говорит. Формат тела описан в README.
 */
export async function submitReservation(b: Booking): Promise<Result> {
  if (isDemo) return { mode: 'demo' }
  const ctrl = new AbortController()
  const t = window.setTimeout(() => ctrl.abort(), 12000)
  try {
    const res = await fetch(reservationEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: ctrl.signal,
      body: JSON.stringify({
        restaurant: site.name, date: b.date, time: b.time, timezone: 'Europe/Berlin', guests: b.guests,
        name: b.name.trim(), phone: b.phone.trim(), email: b.email.trim(), note: b.note.trim(),
      }),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json().catch(() => ({}))) as { reference?: string }
    return { mode: 'sent', reference: data.reference }
  } finally {
    window.clearTimeout(t)
  }
}

/** Файл календаря. Предлагается только после настоящей отправки. */
export function calendarFile(b: Booking) {
  const start = `${b.date.replaceAll('-', '')}T${b.time.replace(':', '')}00`
  const endM = toMin(b.time) + 150
  const endDay = endM >= 1440 ? addDays(b.date, 1) : b.date
  const end = `${endDay.replaceAll('-', '')}T${toTime(endM % 1440).replace(':', '')}00`
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//VERONA//Reservations//EN', 'BEGIN:VEVENT', `UID:${start}-${b.guests}@verona`, `DTSTART;TZID=Europe/Berlin:${start}`, `DTEND;TZID=Europe/Berlin:${end}`, `SUMMARY:Table for ${b.guests} at ${site.name}`, `LOCATION:${site.street}\\, ${site.postcode} ${site.city}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  return URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
}
