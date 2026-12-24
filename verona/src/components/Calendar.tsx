import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { room } from '../config/site'
import { addDays, longDate, munichNow, weekdayOf } from '../lib/time'
import { slotsFor } from '../lib/booking'
import { Arrow } from './Dialog'

const WD = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
const monthName = (ym: string) => new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(ym + '-15T12:00:00Z'))
const shift = (ym: string, n: number) => {
  const d = new Date(ym + '-15T12:00:00Z')
  d.setUTCMonth(d.getUTCMonth() + n)
  return d.toISOString().slice(0, 7)
}

/** Календарь: закрытые дни, прошедшие даты и даты за горизонтом записи недоступны. */
export function Calendar({ value, onChange }: { value: string; onChange: (iso: string) => void }) {
  const today = munichNow().iso
  const last = addDays(today, room.bookAheadDays)
  const [ym, setYm] = useState((value || today).slice(0, 7))
  const [dir, setDir] = useState(1)
  const go = (n: number) => { setDir(n); setYm((m) => shift(m, n)) }

  const cells = useMemo(() => {
    const firstDay = `${ym}-01`
    const lead = (weekdayOf(firstDay) + 6) % 7
    const count = new Date(Date.UTC(Number(ym.slice(0, 4)), Number(ym.slice(5)), 0)).getUTCDate()
    return { lead, days: Array.from({ length: count }, (_, i) => addDays(firstDay, i)) }
  }, [ym])

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="font-display text-xl" aria-live="polite">{monthName(ym)}</p>
        <div className="flex">
          <button type="button" className="grid size-11 place-items-center transition-opacity disabled:opacity-25" onClick={() => go(-1)} disabled={ym <= today.slice(0, 7)} aria-label="Previous month"><Arrow dir="left" /></button>
          <button type="button" className="grid size-11 place-items-center transition-opacity disabled:opacity-25" onClick={() => go(1)} disabled={ym >= last.slice(0, 7)} aria-label="Next month"><Arrow /></button>
        </div>
      </div>
      <div className="grid grid-cols-7 text-center text-sm opacity-65">{WD.map((d) => <span key={d} className="pb-2">{d}</span>)}</div>
      <div className="relative min-h-[17.25rem] overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div
            key={ym}
            custom={dir}
            initial={{ x: dir * 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: dir * -40, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.19, 1, 0.22, 1] }}
            className="num grid grid-cols-7 gap-y-0.5"
          >
            {cells.days.map((iso, i) => {
              const free = slotsFor(iso).length > 0
              const on = iso === value
              return (
                <button
                  key={iso}
                  type="button"
                  disabled={!free}
                  onClick={() => onChange(iso)}
                  aria-pressed={on}
                  aria-label={longDate(iso) + (free ? '' : ', not available')}
                  style={i === 0 ? { gridColumnStart: cells.lead + 1 } : undefined}
                  className={`mx-auto grid size-11 place-items-center text-[0.98rem] transition-colors duration-300 ${on ? 'bg-brass text-ink' : free ? 'hover:bg-current/12' : 'line-through decoration-current/50 opacity-30'} ${iso === today && !on ? 'shadow-[inset_0_-1px_0_currentColor]' : ''}`}
                >
                  {Number(iso.slice(8))}
                </button>
              )
            })}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
