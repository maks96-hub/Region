import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react'
import { Button, Split } from '../components/ui'
import { shipments, type Shipment } from '../data/shipments'
import { gsap, reducedMotion } from '../lib/gsap'
import { frame, project, smoothPath } from '../lib/map'
import { nearby } from '../lib/later'

const ease = [0.22, 1, 0.36, 1] as const
const at = (days: number) => { const d = new Date(); d.setDate(d.getDate() + days); return d }
const short = (days: number) => at(days).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const long = (days: number) => at(days).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
const tidy = (v: string) => {
  const s = v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10)
  return [s.slice(0, 3), s.slice(3, 6), s.slice(6)].filter(Boolean).join('-')
}

export function Tracking() {
  const id = useId()
  const [value, setValue] = useState('')
  const [found, setFound] = useState<Shipment | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const timer = useRef(0)
  const input = useRef<HTMLInputElement>(null)

  /* пример открыт сразу: видно, что получит клиент. Даты считаются уже в браузере. */
  useEffect(() => { setFound(shipments[0]!); setValue(shipments[0]!.id); return () => window.clearTimeout(timer.current) }, [])

  const search = (raw: string) => {
    const code = tidy(raw)
    setValue(code)
    setError('')
    window.clearTimeout(timer.current)
    if (!code) { setError('Enter a tracking number. It starts with NXR and has seven digits.'); input.current?.focus(); return }
    setBusy(true)
    timer.current = window.setTimeout(() => {
      setBusy(false)
      const s = shipments.find((x) => x.id === code)
      if (s) setFound(s)
      else {
        setError(/^NXR-\d{3}-\d{4}$/.test(code) ? `No shipment matches ${code}. Check the number on your booking confirmation, or open one of the examples.` : 'That number is incomplete. The format is NXR-000-0000.')
        input.current?.focus()
      }
    }, reducedMotion() ? 0 : 650)
  }

  return (
    <section id="track" className="track" data-tone="light" aria-labelledby="track-h">
      <div className="wrap">
        <div className="track__top">
          <Split as="h2" id="track-h" className="t-h2">Track a shipment</Split>
          <form className="track__form" onSubmit={(e: FormEvent) => { e.preventDefault(); search(value) }} noValidate>
            <div className={`field ${error ? 'is-bad' : ''}`}>
              <label htmlFor={id}>Tracking number</label>
              <div className="field__box">
                <input ref={input} id={id} className="num" value={value} onChange={(e) => { setValue(tidy(e.target.value)); setError('') }} placeholder="NXR-000-0000" autoComplete="off" spellCheck={false} inputMode="text" aria-invalid={!!error} aria-describedby={`${id}-e`} />
                <span className="field__bar" />
              </div>
              <p className="field__error" id={`${id}-e`} role="alert">{error}</p>
            </div>
            <Button type="submit" disabled={busy}>{busy ? 'Searching' : 'Search'}</Button>
          </form>
          <div className="track__try">
            <span>Demo shipments</span>
            {shipments.map((s) => <button key={s.id} className="num" aria-pressed={found?.id === s.id} onClick={() => search(s.id)}>{s.id}</button>)}
          </div>
        </div>
        <div className={`track__panel ${busy ? 'is-busy' : ''}`} aria-busy={busy}>
          <p className="sr-only" role="status">{found && !busy ? `${found.id}: ${found.status}, estimated delivery ${long(found.eta)}` : ''}</p>
          <AnimatePresence mode="wait" initial={false}>
            {found && (
              <motion.div key={found.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.18 } }} transition={{ duration: 0.45, ease }}>
                <Result s={found} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}

function Result({ s }: { s: Shipment }) {
  const done = s.milestones.filter((m) => m.day < 0 || (m.day === 0 && m.note)).length
  const current = done - 1
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = root.current
    if (!el) return
    const pct = s.status === 'Delivered' ? 1 : current / (s.milestones.length - 1)
    if (reducedMotion()) { el.style.setProperty('--p', String(pct)); return }
    const t = gsap.fromTo(el, { '--p': 0 }, { '--p': pct, duration: 1.6, delay: 0.15, ease: 'io' })
    return () => { t.kill() }
  }, [s, current])

  return (
    <div className="res" ref={root}>
      <header className="res__head">
        <div className="res__ends">
          <p><b>{s.from.city}</b><span className="num">{s.from.code}</span></p>
          <svg viewBox="0 0 60 12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M0 6h57M52 1l5 5-5 5" /></svg>
          <p><b>{s.to.city}</b><span className="num">{s.to.code}</span></p>
        </div>
        <p className={`res__status res__status--${s.status === 'Delayed' ? 'late' : s.status === 'Delivered' ? 'ok' : 'go'}`}>{s.status}</p>
        <div className="res__eta">
          <span>{s.status === 'Delivered' ? 'Delivered on' : 'Estimated delivery'}</span>
          <b className="num">{long(s.eta)}</b>
          {s.eta !== s.planned && <span className="res__was num">Planned for {short(s.planned)}</span>}
        </div>
      </header>
      <RouteMap s={s} />
      <div className="res__side">
        <p className="res__note">{s.note}</p>
        <dl>
          <div><dt>Shipment</dt><dd className="num">{s.id}</dd></div>
          <div><dt>Carried by</dt><dd>{s.vehicle}</dd></div>
          <div><dt>Cargo</dt><dd>{s.cargo}</dd></div>
          <div><dt>Gross weight</dt><dd className="num">{s.weight}</dd></div>
        </dl>
      </div>
      <div className="miles" style={{ '--k': s.milestones.length } as React.CSSProperties}>
        <span className="miles__rail" aria-hidden="true"><i /></span>
        <ol>
        {s.milestones.map((m, i) => {
          const state = i < current || s.status === 'Delivered' ? 'is-done' : i === current ? 'is-now' : ''
          return (
            <li key={i} className={`${state} ${state === 'is-now' && s.status === 'Delayed' ? 'is-late' : ''}`}>
              <time className="num">{short(m.day)}, {m.hour}</time>
              <b>{m.title}</b>
              <span>{m.place}{m.note && <em>{m.note}</em>}</span>
              <span className="sr-only">{state === 'is-done' ? 'Completed' : state === 'is-now' ? 'Current step' : 'Planned'}</span>
            </li>
          )
        })}
        </ol>
      </div>
    </div>
  )
}

/** Карта: контур суши подгружается отдельно, линия маршрута прорисовывается до текущей точки */
function RouteMap({ s }: { s: Shipment }) {
  const [land, setLand] = useState('')
  const box = useRef<HTMLDivElement>(null)
  const done = useRef<SVGPathElement>(null)
  const dot = useRef<HTMLSpanElement>(null)
  const [size, setSize] = useState({ w: 800, ratio: 1.9 })
  const ratio = size.ratio
  useEffect(() => {
    let ok = true
    const stop = nearby(box.current!, () => { void import('../data/land').then((m) => ok && setLand(m.land)) })
    return () => { ok = false; stop() }
  }, [])
  useEffect(() => {
    if (!box.current) return
    const ro = new ResizeObserver(([e]) => { const r = e!.contentRect; if (r.height) setSize({ w: r.width, ratio: r.width / r.height }) })
    ro.observe(box.current)
    return () => ro.disconnect()
  }, [])
  const pts = useMemo(() => s.route.map(project), [s])
  const f = useMemo(() => frame(pts, ratio), [pts, ratio])
  /* толщина линий задаётся в пикселях экрана, а рисуется в единицах карты */
  const px = f.w / size.w
  const d = useMemo(() => smoothPath(pts), [pts])
  const pos = (p: [number, number]) => ({ left: `${((p[0] - f.x) / f.w) * 100}%`, top: `${((p[1] - f.y) / f.h) * 100}%` })

  useEffect(() => {
    const path = done.current, el = dot.current
    if (!path || !el) return
    const len = path.getTotalLength()
    const set = (k: number) => {
      const p = path.getPointAtLength(len * k)
      path.style.strokeDasharray = `${len * k} ${len}`
      el.style.left = `${((p.x - f.x) / f.w) * 100}%`
      el.style.top = `${((p.y - f.y) / f.h) * 100}%`
    }
    if (reducedMotion()) { set(s.progress); return }
    const o = { k: 0 }
    const t = gsap.to(o, { k: s.progress, duration: 1.8, delay: 0.1, ease: 'io', onUpdate: () => set(o.k) })
    return () => { t.kill() }
  }, [s, f])

  const last = pts[pts.length - 1]!
  /* на узком экране подписи смотрят внутрь карты, чтобы не обрезаться */
  const side = (p: [number, number], other: [number, number]) => {
    const left = p[0] < other[0]
    return ratio < 1.5 ? `map__end--in ${left ? '' : 'map__end--l'}` : left ? 'map__end--l' : ''
  }
  return (
    <div className="map" ref={box} data-tone="dark" role="img" aria-label={`Route map from ${s.from.city} to ${s.to.city}, ${Math.round(s.progress * 100)} percent complete`}>
      <svg viewBox={`${f.x} ${f.y} ${f.w} ${f.h}`} preserveAspectRatio="none" aria-hidden="true">
        <path d={land} className="map__land" />
        <path d={d} className="map__plan" strokeWidth={1.5 * px} strokeDasharray={`${2 * px} ${5 * px}`} />
        <path d={d} ref={done} className="map__done" strokeWidth={3 * px} />
      </svg>
      <span className={`map__end ${side(pts[0]!, last)}`} style={pos(pts[0]!)}><b>{s.from.city}</b></span>
      <span className={`map__end ${side(last, pts[0]!)}`} style={pos(last)}><b>{s.to.city}</b></span>
      <span ref={dot} className={`map__dot ${s.status === 'Delayed' ? 'is-late' : ''}`} hidden={s.progress === 1} />
    </div>
  )
}
