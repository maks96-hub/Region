import { CABINS, CABIN_ORDER } from './cabins.ts'
import { ITINERARIES, nights } from './itineraries.ts'
import { SHIPS } from './ships.ts'
import type { CabinId, Itinerary, ShipId } from './types.ts'

export type Availability = 'available' | 'few' | 'waitlist'

export interface CabinOffer {
  cabin: CabinId
  /** Per person in euros, two sharing. */
  price: number
  availability: Availability
  left: number
}

export interface Sailing {
  id: string
  itinerary: string
  ship: ShipId
  /** ISO date, no time zone. */
  departs: string
  returns: string
  nights: number
  offers: CabinOffer[]
  from: number
}

/**
 * The yearly programme. Every block starts on `from` and runs its sequence back to back
 * until `until`, so a ship is never in two places at once.
 * Dates are generated for the current and the next two years, which keeps the demo in season.
 */
interface Block { ship: ShipId; from: [month: number, day: number]; until: [month: number, day: number]; sequence: string[] }

const PROGRAMME: Block[] = [
  { ship: 'aurelia', from: [1, 9], until: [3, 31], sequence: ['bahamas-and-hispaniola', 'windward-and-dutch-caribbean'] },
  { ship: 'aurelia', from: [4, 17], until: [10, 31], sequence: ['western-mediterranean', 'sicily-and-malta', 'western-mediterranean'] },
  { ship: 'aurelia', from: [11, 20], until: [12, 31], sequence: ['windward-and-dutch-caribbean', 'bahamas-and-hispaniola'] },
  { ship: 'thalassa', from: [1, 8], until: [3, 26], sequence: ['arabian-gulf'] },
  { ship: 'thalassa', from: [5, 2], until: [10, 10], sequence: ['adriatic-and-ionian'] },
  { ship: 'thalassa', from: [12, 4], until: [12, 31], sequence: ['arabian-gulf'] },
  { ship: 'halcyon', from: [1, 6], until: [2, 16], sequence: ['society-islands'] },
  { ship: 'halcyon', from: [2, 26], until: [4, 8], sequence: ['new-zealand-from-sydney'] },
  { ship: 'halcyon', from: [5, 22], until: [9, 20], sequence: ['baltic-capitals', 'north-sea-cities'] },
  { ship: 'solenne', from: [1, 9], until: [3, 27], sequence: ['grenada-and-curacao'] },
  { ship: 'solenne', from: [4, 18], until: [6, 8], sequence: ['four-nights-on-the-riviera', 'riviera-and-corsica'] },
  { ship: 'solenne', from: [6, 16], until: [9, 28], sequence: ['cyclades-and-ephesus', 'athens-and-istanbul'] },
  { ship: 'solenne', from: [10, 6], until: [10, 31], sequence: ['riviera-and-corsica', 'four-nights-on-the-riviera'] },
  { ship: 'solenne', from: [12, 5], until: [12, 31], sequence: ['grenada-and-curacao'] },
  { ship: 'borealis', from: [1, 8], until: [3, 14], sequence: ['northern-lights'] },
  { ship: 'borealis', from: [5, 6], until: [9, 20], sequence: ['fjords-from-hamburg', 'lofoten-and-tromso'] },
]

const DAY = 86_400_000
const iso = (t: number) => new Date(t).toISOString().slice(0, 10)

/** Small stable hash, so prices and availability do not change between visits. */
function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  h ^= h >>> 13
  h = Math.imul(h, 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** School holidays and midsummer cost more, the edges of a season less. */
function seasonFactor(it: Itinerary, t: number): number {
  const d = new Date(t)
  const m = d.getUTCMonth() + 1
  const day = d.getUTCDate()
  if (m === 12 && day >= 14) return 1.3
  switch (it.destination) {
    case 'mediterranean': return m === 7 || m === 8 ? 1.24 : m === 6 || m === 9 ? 1.1 : 1
    case 'greek-islands': return m === 7 || m === 8 ? 1.15 : 1.04
    case 'northern-europe': return m === 7 ? 1.14 : m === 6 || m === 8 ? 1.08 : 1
    case 'norwegian-fjords': return m === 6 || m === 7 ? 1.12 : m === 2 ? 1.06 : 1
    case 'caribbean': return m === 2 ? 1.14 : m === 1 || m === 3 ? 1.06 : 1
    case 'french-riviera': return m === 5 ? 1.1 : 1
    default: return m === 2 ? 1.08 : 1
  }
}

const round = (n: number) => Math.round(n / 10) * 10

function offersFor(it: Itinerary, id: string, departs: number, now: number): CabinOffer[] {
  const vessel = SHIPS.find((s) => s.id === it.ship)!
  const lowest = CABIN_ORDER.find((c) => vessel.cabinTypes.some((v) => v.id === c))!
  const base = CABINS.find((c) => c.id === lowest)!.factor
  const season = seasonFactor(it, departs)
  const soon = Math.max(0, 1 - (departs - now) / (150 * DAY))
  return vessel.cabinTypes.map(({ id: cabinId, count }) => {
    const factor = CABINS.find((c) => c.id === cabinId)!.factor / base
    const h = hash(`${id}:${cabinId}`)
    const free = Math.floor(count * Math.max(0, 0.62 - h * 0.6 - soon * 0.34))
    const availability: Availability = free <= 0 ? 'waitlist' : free <= Math.max(3, count * 0.05) ? 'few' : 'available'
    return { cabin: cabinId, price: round(it.basePrice * factor * season), availability, left: free }
  })
}

export function buildSailings(now = Date.now()): Sailing[] {
  const year = new Date(now).getUTCFullYear()
  const out: Sailing[] = []
  for (let y = year; y <= year + 2; y++) {
    for (const block of PROGRAMME) {
      let t = Date.UTC(y, block.from[0] - 1, block.from[1])
      const end = Date.UTC(y, block.until[0] - 1, block.until[1]) + 6 * DAY
      for (let n = 0; ; n++) {
        const it = ITINERARIES.find((i) => i.slug === block.sequence[n % block.sequence.length])!
        const len = nights(it)
        if (t + len * DAY > end) break
        const id = `${it.ship.slice(0, 3)}-${iso(t).replaceAll('-', '')}`
        if (t > now + 4 * DAY && t < now + 470 * DAY) {
          const offers = offersFor(it, id, t, now)
          const open = offers.filter((o) => o.availability !== 'waitlist')
          out.push({ id, itinerary: it.slug, ship: it.ship, departs: iso(t), returns: iso(t + len * DAY), nights: len, offers, from: Math.min(...(open.length ? open : offers).map((o) => o.price)) })
        }
        t += len * DAY
      }
    }
  }
  return out.sort((a, b) => a.departs.localeCompare(b.departs))
}

export const SAILINGS = buildSailings()
export const sailing = (id: string) => SAILINGS.find((s) => s.id === id)
export const sailingsFor = (slug: string) => SAILINGS.filter((s) => s.itinerary === slug)
