import { ITINERARIES, nights } from './itineraries'
import { SAILINGS } from './sailings'
import type { CabinId, DestinationId, Itinerary, ShipId } from './types'
import { plural } from '@/lib/format'
import { t } from '@/lib/lang'

/** Figures shown on cards, always worked out from the routes and sailings themselves. */
export const itinerariesIn = (id: DestinationId) => ITINERARIES.filter((i) => i.destination === id)
export const itinerariesOf = (id: ShipId) => ITINERARIES.filter((i) => i.ship === id)
export const lowestPrice = (list: Itinerary[]) => { const p = SAILINGS.filter((s) => list.some((i) => i.slug === s.itinerary)).map((s) => s.from); return p.length ? Math.min(...p) : Math.min(...list.map((i) => i.basePrice)) }
export function nightsText(list: Itinerary[]): string {
  const n = [...new Set(list.map(nights))].sort((a, b) => a - b)
  return n.length === 1 ? plural(n[0]!, 'night') : n.length === 2 ? t(`${n[0]} or ${n[1]} nights`, `${n[0]} или ${plural(n[1]!, 'night')}`) : t(`${n[0]} to ${n.at(-1)} nights`, `от ${n[0]} до ${plural(n.at(-1)!, 'night')}`)
}
/** Months (0 to 11) in which a set of routes departs. */
export const monthsOf = (list: Itinerary[]) => new Set(SAILINGS.filter((s) => list.some((i) => i.slug === s.itinerary)).map((s) => Number(s.departs.slice(5, 7)) - 1))
export const departureMonths = () => [...new Set(SAILINGS.map((s) => s.departs.slice(0, 7)))]
/** Lowest price of a cabin type over all departures, per person. */
export const cabinFrom = (id: CabinId) => Math.min(...SAILINGS.flatMap((s) => s.offers.filter((o) => o.cabin === id).map((o) => o.price)))
