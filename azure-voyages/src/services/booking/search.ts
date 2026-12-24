import { departurePort, ITINERARIES } from '@/data/itineraries'
import type { Sailing } from '@/data/sailings'
import type { CabinId } from '@/data/types'
import { cabin as cabinOf } from '@/data/cabins'
import type { SearchCriteria } from './types'

const inLength = (n: number, l: SearchCriteria['length']) => !l || (l === 'short' ? n <= 6 : l === 'week' ? n >= 7 && n <= 9 : n >= 10)
/** Largest party for one cabin of this type. */
export const cabinCapacity = (id: CabinId) => Number(cabinOf(id)?.guests.match(/(\d)\s*$/)?.[1] ?? 2)

/** The price that matters for the search: the chosen cabin, or the cheapest one with space. */
export function priceFor(s: Sailing, cabin?: CabinId): number { return cabin ? (s.offers.find((o) => o.cabin === cabin)?.price ?? s.from) : s.from }

export function filterSailings(all: Sailing[], c: SearchCriteria): Sailing[] {
  const found = all.filter((s) => {
    const it = ITINERARIES.find((i) => i.slug === s.itinerary)!
    if (c.destination && it.destination !== c.destination) return false
    if (c.port && departurePort(it) !== c.port) return false
    if (c.month && (c.exact ? s.departs.slice(0, 7) !== c.month : s.departs.slice(0, 7) < c.month)) return false
    if (!inLength(s.nights, c.length)) return false
    const open = s.offers.filter((o) => o.availability !== 'waitlist' && (!c.guests || cabinCapacity(o.cabin) >= Math.min(c.guests, 5)))
    if (c.cabin ? !open.some((o) => o.cabin === c.cabin) : !open.length) return false
    return !c.maxPrice || priceFor(s, c.cabin) <= c.maxPrice
  })
  const by = { date: (a: Sailing, b: Sailing) => a.departs.localeCompare(b.departs), price: (a: Sailing, b: Sailing) => priceFor(a, c.cabin) - priceFor(b, c.cabin), length: (a: Sailing, b: Sailing) => a.nights - b.nights || a.departs.localeCompare(b.departs) }
  return found.sort(by[c.sort ?? 'date'])
}
