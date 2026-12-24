import { SAILINGS } from '@/data/sailings'
import type { CabinId } from '@/data/types'
import { addDays } from '@/lib/format'
import { filterSailings } from './search'
import type { BookingConfirmation, BookingProvider, BookingRequest, Quote } from './types'
import { t } from '@/lib/lang'

/** A short pause, so that loading states behave as they will with a real server. */
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const KEY = 'azure-demo-bookings'

/** Single travellers pay a supplement that depends on the cabin. Third and later guests get 40% off. */
const SINGLE: Record<CabinId, number> = { interior: 0.25, 'ocean-view': 0.3, balcony: 0.45, premium: 0.6, royal: 0.7 }

export function calculateQuote(perPerson: number, cabin: CabinId, guests: number, departs: string): Quote {
  const extra = Math.max(0, guests - 2)
  const supplement = guests === 1 ? Math.round((perPerson * SINGLE[cabin]) / 10) * 10 : 0
  const total = Math.min(guests, 2) * perPerson + supplement + extra * Math.round((perPerson * 0.6) / 10) * 10
  const today = new Date().toISOString().slice(0, 10), due = addDays(departs, -90)
  const late = due <= today
  return { perPerson, supplement, total, deposit: late ? total : Math.round(total * 0.2), balanceDue: late ? today : due }
}

const find = (id: string) => SAILINGS.find((s) => s.id === id) ?? null

export const demoProvider: BookingProvider = {
  demo: true,
  async search(criteria) { await wait(220); return filterSailings(SAILINGS, criteria) },
  async sailing(id) { return find(id) },
  async quote(id, cabin, guests) {
    const s = find(id), offer = s?.offers.find((o) => o.cabin === cabin)
    if (!s || !offer) throw new Error(t('This cabin is not offered on the chosen sailing.', 'На этом отправлении такой каюты нет.'))
    return calculateQuote(offer.price, cabin, guests, s.departs)
  },
  async book(request: BookingRequest) {
    await wait(900)
    const quote = await this.quote(request.sailingId, request.cabin, request.guests.length)
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
    const reference = `DEMO-${Array.from({ length: 5 }, () => letters[Math.floor(Math.random() * letters.length)]).join('')}`
    const confirmation: BookingConfirmation = { reference, createdAt: new Date().toISOString(), request, quote, demo: true }
    try { sessionStorage.setItem(KEY, JSON.stringify(confirmation)) } catch { /* private mode: the confirmation is still shown */ }
    return confirmation
  },
}
