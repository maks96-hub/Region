import type { CSSProperties } from 'react'
import { useStore } from '../lib/store'
import { deg, T_MAX, T_MIN } from '../lib/temp'

const TICKS = [-20, -10, 0, 10, 20, 30]

export function TempSlider({ id, label = 'Температура за окном' }: { id: string; label?: string }) {
  const temp = useStore((s) => s.temp)
  const setTemp = useStore((s) => s.setTemp)
  const k = (temp - T_MIN) / (T_MAX - T_MIN)
  return (
    <div className="temp" style={{ '--k': k } as CSSProperties}>
      <label className="sr" htmlFor={id}>{label}</label>
      <input id={id} type="range" min={T_MIN} max={T_MAX} step={1} value={Math.round(temp)} aria-valuetext={`${deg(temp)}C`} onChange={(e) => setTemp(+e.target.value)} />
      <div className="temp__track" aria-hidden><i /></div>
      <output className="temp__thumb" htmlFor={id} aria-hidden>{deg(temp)}</output>
      <div className="temp__ticks" aria-hidden>
        {TICKS.map((t) => (
          <span key={t} style={{ '--k': (t - T_MIN) / (T_MAX - T_MIN) } as CSSProperties}>{deg(t)}</span>
        ))}
      </div>
    </div>
  )
}
