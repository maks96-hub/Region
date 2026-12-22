import { useRef, useState } from 'react'
import { cities, inMonth, type City } from '../data/cities'
import { useStore } from '../lib/store'
import { deg } from '../lib/temp'
import { Icon } from './Icon'

/** «Погода в моём городе»: берёт текущую температуру из открытого сервиса Open-Meteo, ключ не нужен */
export function WeatherPicker() {
  const setTemp = useStore((s) => s.setTemp)
  const pop = useRef<HTMLDivElement>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)

  const load = async (c: City) => {
    setBusy(c.name)
    try {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=temperature_2m`, { signal: AbortSignal.timeout(7000) })
      const t = (await r.json())?.current?.temperature_2m
      if (!r.ok || typeof t !== 'number') throw new Error('no data')
      setTemp(t)
      setMsg(`${c.name}, сейчас ${deg(t)}`)
    } catch {
      // нет связи с погодой: ставим обычную температуру для этого месяца и так и говорим
      const m = new Date().getMonth()
      setTemp(c.t[m])
      setMsg(`${c.name}, обычно ${deg(c.t[m])} в ${inMonth[m]}`)
    } finally {
      setBusy(null)
      pop.current?.hidePopover?.()
    }
  }

  return (
    <div className="weather">
      <button className="btn btn--glass btn--s" popoverTarget="cities" type="button">
        <Icon name="place" size={17} /> Мой город
      </button>
      <div id="cities" popover="auto" ref={pop} className="weather__pop glass">
        <ul>
          {cities.map((c) => (
            <li key={c.name}>
              <button type="button" disabled={!!busy} onClick={() => load(c)}>
                {c.name}
                {busy === c.name && <span className="spin" aria-label="загружаю" />}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <p className="weather__msg" role="status">{msg}</p>
    </div>
  )
}
