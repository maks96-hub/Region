import { closedDates, hours, type Service } from '../config/site'

const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

/** Время ресторана, а не посетителя: статус «открыто» верен из любой точки мира. */
export function munichNow() {
  const p = Object.fromEntries(fmt.formatToParts(new Date()).map((x) => [x.type, x.value]))
  const iso = `${p.year}-${p.month}-${p.day}`
  return { iso, weekday: weekdayOf(iso), minutes: Number(p.hour) * 60 + Number(p.minute), month: Number(p.month) }
}

export const weekdayOf = (iso: string) => new Date(iso + 'T12:00:00Z').getUTCDay()
export const addDays = (iso: string, n: number) => {
  const d = new Date(iso + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
export const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
export const toTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
export const longDate = (iso: string) => new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(iso + 'T12:00:00Z'))

/** Смены в конкретный день с учётом праздников. */
export const servicesOn = (iso: string): Service[] => (closedDates.includes(iso.slice(5)) ? [] : hours[weekdayOf(iso)])

const dayName = (iso: string) => new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' }).format(new Date(iso + 'T12:00:00Z'))

/** Короткая строка о ближайшей посадке: «Open now, last seating 21:30». */
export function openStatus(): { open: boolean; text: string } {
  const n = munichNow()
  const after = (s: Service) => { const c = toMin(s.closes); const f = toMin(s.from); return c < f ? c + 1440 : c }
  // смена, начавшаяся вчера и закрывающаяся после полуночи
  const y = servicesOn(addDays(n.iso, -1)).find((s) => after(s) > 1440 && n.minutes < after(s) - 1440)
  if (y) return { open: true, text: `Open until ${y.closes}` }
  for (const s of servicesOn(n.iso)) {
    if (n.minutes < toMin(s.from)) return { open: false, text: `${s.name} today from ${s.from}` }
    if (n.minutes <= toMin(s.lastSeating)) return { open: true, text: `Open now, last seating ${s.lastSeating}` }
    if (n.minutes < after(s)) return { open: true, text: `Open until ${s.closes}` }
  }
  for (let i = 1; i < 14; i++) {
    const d = addDays(n.iso, i)
    const s = servicesOn(d)[0]
    if (s) return { open: false, text: `Closed now. ${s.name} ${i === 1 ? 'tomorrow' : i < 7 ? 'on ' + dayName(d) : 'on ' + longDate(d)} from ${s.from}` }
  }
  return { open: false, text: '' }
}
