import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CABIN_ORDER } from '@/data/cabins'
import { DESTINATIONS } from '@/data/destinations'
import { departurePort, ITINERARIES } from '@/data/itineraries'
import { port } from '@/data/ports'
import type { CabinId, DestinationId } from '@/data/types'
import type { SearchCriteria } from '@/services/booking'
import { t } from '@/lib/lang'

export const LENGTHS: [NonNullable<SearchCriteria['length']>, string][] = [['short', t('Up to 6 nights', 'До 6 ночей')], ['week', t('7 to 9 nights', 'От 7 до 9 ночей')], ['long', t('10 nights or more', '10 ночей и больше')]]
export const SORTS: [NonNullable<SearchCriteria['sort']>, string][] = [['date', t('Departure date', 'Дата отправления')], ['price', t('Lowest price', 'Сначала дешевле')], ['length', t('Shortest first', 'Сначала короткие')]]

const pick = <T extends string>(v: string | null, all: readonly T[]) => (v && (all as readonly string[]).includes(v) ? (v as T) : undefined)

export function readCriteria(q: URLSearchParams): SearchCriteria {
  const guests = Number(q.get('guests')), max = Number(q.get('max')), month = q.get('month')
  return {
    destination: pick<DestinationId>(q.get('destination'), DESTINATIONS.map((d) => d.id)),
    port: pick(q.get('port'), departurePorts().map((p) => p.id)),
    month: month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : undefined,
    exact: q.get('exact') === '1' || undefined,
    length: pick(q.get('length'), LENGTHS.map((l) => l[0])),
    guests: guests >= 1 && guests <= 5 ? guests : undefined,
    cabin: pick<CabinId>(q.get('cabin'), CABIN_ORDER),
    maxPrice: max > 0 ? max : undefined,
    sort: pick(q.get('sort'), SORTS.map((s) => s[0])),
  }
}

export function writeCriteria(c: SearchCriteria): URLSearchParams {
  const q = new URLSearchParams()
  const set = (k: string, v: unknown) => { if (v != null && v !== '' && v !== false) q.set(k, String(v)) }
  set('destination', c.destination); set('port', c.port); set('month', c.month); set('exact', c.exact ? 1 : ''); set('length', c.length)
  set('guests', c.guests); set('cabin', c.cabin); set('max', c.maxPrice); set('sort', c.sort && c.sort !== 'date' ? c.sort : '')
  return q
}

export function departurePorts(destination?: DestinationId) {
  const ids = [...new Set(ITINERARIES.filter((i) => !destination || i.destination === destination).map(departurePort))]
  return ids.map(port).sort((a, b) => a.name.localeCompare(b.name))
}

/** Search criteria kept in the address bar, so that results can be shared and the back button works. */
export function useCriteria(): [SearchCriteria, (next: Partial<SearchCriteria>) => void, () => void] {
  const [q, setQ] = useSearchParams()
  const criteria = useMemo(() => readCriteria(q), [q])
  const update = (next: Partial<SearchCriteria>) => setQ(writeCriteria({ ...criteria, ...next }), { replace: true, preventScrollReset: true })
  return [criteria, update, () => setQ(new URLSearchParams(), { replace: true, preventScrollReset: true })]
}
