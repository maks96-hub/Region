import { useId } from 'react'
import { CABINS } from '@/data/cabins'
import { DESTINATIONS } from '@/data/destinations'
import { departureMonths } from '@/data/summary'
import { cx, month } from '@/lib/format'
import type { CabinId, DestinationId } from '@/data/types'
import type { SearchCriteria } from '@/services/booking'
import { departurePorts, LENGTHS } from './criteria'

interface Props { value: SearchCriteria; onChange: (next: Partial<SearchCriteria>) => void; className?: string; tone?: 'light' | 'bar' }

/** The six search fields. Used on the home page and on the results page. */
export function SearchFields({ value, onChange, className, tone = 'light' }: Props) {
  const id = useId()
  const ports = departurePorts(value.destination)
  const field = (name: string, label: string, control: (id: string) => React.ReactNode) => (
    <div className={cx(tone === 'bar' && 'lg:border-l lg:border-line lg:pl-5 lg:first:border-0 lg:first:pl-0')}><label htmlFor={`${id}-${name}`} className="label">{label}</label>{control(`${id}-${name}`)}</div>
  )
  return (
    <div className={className}>
      {field('destination', 'Destination', (i) => (
        <select id={i} className="field" value={value.destination ?? ''} onChange={(e) => { const d = (e.target.value || undefined) as DestinationId | undefined; onChange({ destination: d, port: d && value.port && !departurePorts(d).some((p) => p.id === value.port) ? undefined : value.port }) }}>
          <option value="">All regions</option>{DESTINATIONS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      ))}
      {field('port', 'Departure port', (i) => (
        <select id={i} className="field" value={value.port ?? ''} onChange={(e) => onChange({ port: e.target.value || undefined })}>
          <option value="">Any port</option>{ports.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      ))}
      {field('month', 'Departure date', (i) => (
        <select id={i} className="field" value={value.month ?? ''} onChange={(e) => onChange({ month: e.target.value || undefined, exact: e.target.value ? true : undefined })}>
          <option value="">Any date</option>{departureMonths().map((m) => <option key={m} value={m}>{month(m)}</option>)}
        </select>
      ))}
      {field('length', 'Duration', (i) => (
        <select id={i} className="field" value={value.length ?? ''} onChange={(e) => onChange({ length: (e.target.value || undefined) as SearchCriteria['length'] })}>
          <option value="">Any length</option>{LENGTHS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      ))}
      {field('guests', 'Number of guests', (i) => (
        <select id={i} className="field" value={value.guests ?? 2} onChange={(e) => onChange({ guests: Number(e.target.value) })}>
          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n === 1 ? '1 guest' : `${n} guests`}</option>)}
        </select>
      ))}
      {field('cabin', 'Cabin type', (i) => (
        <select id={i} className="field" value={value.cabin ?? ''} onChange={(e) => onChange({ cabin: (e.target.value || undefined) as CabinId | undefined })}>
          <option value="">Any cabin</option>{CABINS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      ))}
    </div>
  )
}
