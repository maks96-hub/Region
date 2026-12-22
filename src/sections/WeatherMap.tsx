import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { Icon } from '../components/Icon'
import { fits, items } from '../data/catalog'
import { cities, months } from '../data/cities'
import { plural } from '../lib/format'
import { MAP_H, MAP_W, project } from '../lib/geo'
import { startMap, tempIn, type WeatherMapView } from '../lib/map'
import { reduced, useInView } from '../lib/motion'
import { useStore } from '../lib/store'
import { clamp, deg, T_MAX, T_MIN } from '../lib/temp'

const spots = cities.map((c) => {
  const [x, y] = project(c.lat, c.lon)
  return { ...c, x: (x / MAP_W) * 100, y: (y / MAP_H) * 100 }
})

export function WeatherMap() {
  const { setTemp, setOnly, setCat } = useStore()
  const [ref, view] = useInView<HTMLElement>('100px')
  const [month, setMonth] = useState(() => new Date().getMonth())
  const [play, setPlay] = useState(false)
  const [name, setName] = useState(cities[0].name)
  const [probe, setProbe] = useState<{ x: number; y: number; t: number } | null>(null)
  const pan = useRef<HTMLDivElement>(null)
  const heat = useRef<HTMLCanvasElement>(null)
  const wind = useRef<HTMLCanvasElement>(null)
  const map = useRef<WeatherMapView | null>(null)
  const calm = useMemo(reduced, [])

  useEffect(() => {
    if (!view.ever) return
    map.current = startMap(heat.current!, wind.current!, month, calm)
    // на телефоне карта шире экрана: ставим Москву на видное место
    const p = pan.current!
    p.scrollLeft = (spots[0].x / 100) * p.scrollWidth - p.clientWidth * 0.42
    return () => map.current?.stop()
    // месяц дальше меняет следующий эффект
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view.ever, calm])
  useEffect(() => map.current?.month(month), [month])
  useEffect(() => map.current?.active(view.now), [view.now, view.ever])
  useEffect(() => {
    if (!play || !view.now) return
    const t = setInterval(() => setMonth((m) => (m + 1) % 12), 1100)
    return () => clearInterval(t)
  }, [play, view.now])

  const city = cities.find((c) => c.name === name)!
  const t = tempIn(city, month)
  const n = items.filter((i) => fits(i, clamp(t, T_MIN, T_MAX))).length

  const hover = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || (e.target as Element).closest('button')) return setProbe(null)
    const b = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - b.left) / b.width
    const y = (e.clientY - b.top) / b.height
    const v = map.current?.at(x, y)
    setProbe(v === undefined ? null : { x: x * 100, y: y * 100, t: v })
  }

  return (
    <section className="map" id="map" ref={ref}>
      <div className="wrap map__top">
        <h2>Где сейчас пуховик, а&nbsp;где сандалии</h2>
        <p>Ведите по месяцам: холод уходит на север, и гардероб меняется вслед за ним.</p>
      </div>
      <div className="map__pan" ref={pan} tabIndex={-1}>
        <div className="map__box" onPointerMove={hover} onPointerLeave={() => setProbe(null)}>
          <canvas ref={heat} aria-hidden />
          <canvas ref={wind} aria-hidden />
          {probe && <span className="map__probe" aria-hidden style={{ left: `${probe.x}%`, top: `${probe.y}%` }}>{deg(probe.t)}</span>}
          <ul>
            {spots.map((c) => (
              <li key={c.name} style={{ left: `${c.x}%`, top: `${c.y}%` }} data-side={c.side ?? 'r'}>
                <button type="button" aria-pressed={c.name === name} onClick={() => setName(c.name)}>
                  <b>{deg(tempIn(c, month))}</b>
                  <span>{c.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="wrap map__foot">
        <div className="map__year">
          <button className="round btn--dark" type="button" aria-label={play ? 'Остановить год' : 'Прокрутить год'} aria-pressed={play} onClick={() => setPlay(!play)}><Icon name={play ? 'pause' : 'play'} size={20} /></button>
          <div className="temp temp--year" style={{ '--k': month / 11 } as CSSProperties}>
            <label className="sr" htmlFor="month">Месяц на карте</label>
            <input id="month" type="range" min={0} max={11} step={1} value={month} aria-valuetext={months[month]} onChange={(e) => { setPlay(false); setMonth(+e.target.value) }} />
            <div className="temp__track" aria-hidden />
            <output className="temp__thumb" htmlFor="month" aria-hidden>{months[month]}</output>
          </div>
        </div>
        <div className="map__city" aria-live="polite">
          <p><b>{city.name}</b><br />обычно {deg(t)}, {months[month]}</p>
          <a className="btn btn--main" href="#catalog" onClick={() => { setTemp(t); setCat(null); setOnly(true) }}>Показать {n} {plural(n, 'вещь', 'вещи', 'вещей')}</a>
        </div>
        <p className="map__note">Средняя температура по месяцам, округлённо. Белая линия проходит там, где 0°. Ветер нарисован условно.</p>
      </div>
    </section>
  )
}
