import { useId } from 'react'
import { CABINS } from '@/data/cabins'
import { DESTINATIONS } from '@/data/destinations'
import { departureMonths } from '@/data/summary'
import { cx, month, plural } from '@/lib/format'
import type { CabinId, DestinationId } from '@/data/types'
import type { SearchCriteria } from '@/services/booking'
import { departurePorts, LENGTHS } from './criteria'
import { t } from '@/lib/lang'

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
      {field('destination', t('Destination', 'Направление'), (i) => (
        <select id={i} className="field" value={value.destination ?? ''} onChange={(e) => { const d = (e.target.value || undefined) as DestinationId | undefined; onChange({ destination: d, port: d && value.port && !departurePorts(d).some((p) => p.id === value.port) ? undefined : value.port }) }}>
          <option value="">{t('All regions', 'Все регионы')}</option>{DESTINATIONS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      ))}
      {field('port', t('Departure port', 'Порт отправления'), (i) => (
        <select id={i} className="field" value={value.port ?? ''} onChange={(e) => onChange({ port: e.target.value || undefined })}>
          <option value="">{t('Any port', 'Любой порт')}</option>{ports.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      ))}
      {field('month', t('Departure date', 'Дата отправления'), (i) => (
        <select id={i} className="field" value={value.month ?? ''} onChange={(e) => onChange({ month: e.target.value || undefined, exact: e.target.value ? true : undefined })}>
          <option value="">{t('Any date', 'Любая дата')}</option>{departureMonths().map((m) => <option key={m} value={m}>{month(m)}</option>)}
        </select>
      ))}
      {field('length', t('Duration', 'Длительность'), (i) => (
        <select id={i} className="field" value={value.length ?? ''} onChange={(e) => onChange({ length: (e.target.value || undefined) as SearchCriteria['length'] })}>
          <option value="">{t('Any length', 'Любая')}</option>{LENGTHS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      ))}
      {field('guests', t('Number of guests', 'Число гостей'), (i) => (
        <select id={i} className="field" value={value.guests ?? 2} onChange={(e) => onChange({ guests: Number(e.target.value) })}>
          {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{plural(n, 'guest')}</option>)}
        </select>
      ))}
      {field('cabin', t('Cabin type', 'Тип каюты'), (i) => (
        <select id={i} className="field" value={value.cabin ?? ''} onChange={(e) => onChange({ cabin: (e.target.value || undefined) as CabinId | undefined })}>
          <option value="">{t('Any cabin', 'Любая каюта')}</option>{CABINS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      ))}
    </div>
  )
}
