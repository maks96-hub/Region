import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useRef, useState, type PointerEvent as RPE } from 'react'
import { StageLayer } from '../components/StageLayer'
import { ButtonLink, Split } from '../components/ui'
import { hubs, type Hub, type Mode } from '../data/hubs'
import { lanes } from '../data/lanes'
import { gsap, reducedMotion, ScrollTrigger } from '../lib/gsap'
import { NETWORK_VIEW, stage } from '../stage/state'

const ease = [0.22, 1, 0.36, 1] as const
const modeNames: Record<Mode, string> = { ocean: 'Ocean', air: 'Air', rail: 'Rail', road: 'Road' }

/** Первый экран и глобальная сеть делят одну 3D-сцену: при прокрутке камера поднимается от моря к глобусу */
export function HeroNetwork() {
  const root = useRef<HTMLDivElement>(null)
  const hero = useRef<HTMLElement>(null)
  const [open, setOpen] = useState(false)
  const settled = useCallback((live: boolean) => { setOpen(true); setFlat(!live) }, [])
  const [flat, setFlat] = useState(false)

  /* текст появляется сразу и не ждёт 3D */
  useEffect(() => {
    stage.textUntil = performance.now() + 900
    const t = window.setTimeout(() => setOpen(true), 180)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!open || !hero.current) return
    hero.current.classList.add('is-open')
    const calm = reducedMotion()
    /* эти анимации ведёт сам браузер, отдельно от кода страницы: они не дёргаются, пока собирается 3D */
    const show = (selector: string, from: Keyframe, to: Keyframe, duration: number, delay: number, step: number) =>
      [...hero.current!.querySelectorAll(selector)].map((el, i) => el.animate([from, to], { duration, delay: delay + i * step, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' }))
    const shown = [
      /* если в телефоне включено «Уменьшить движение», текст не выезжает, а мягко проявляется */
      ...show('.hero__line > span', calm ? { opacity: 0 } : { transform: 'translateY(108%)' }, calm ? { opacity: 1 } : { transform: 'none' }, 1350, 100, 120),
      ...show('.hero__fade', { opacity: 0, transform: calm ? 'none' : 'translateY(22px)' }, { opacity: 1, transform: 'none' }, 1000, 750, 100),
    ]
    return () => { for (const a of shown) a.cancel() }
  }, [open])

  useEffect(() => {
    const el = root.current
    if (!el) return
    const calm = reducedMotion()
    const lift = ScrollTrigger.create({
      trigger: hero.current, start: 'top top', end: () => { const p = el.querySelector<HTMLElement>('.network')!; return `+=${(p.offsetTop + parseFloat(getComputedStyle(p).paddingTop)) * 0.92}` }, invalidateOnRefresh: true,
      onUpdate: (s) => {
        const was = stage.lift
        stage.lift = s.progress
        if (was < 0.5 && stage.lift >= 0.5) { stage.target.lon = NETWORK_VIEW.lon; stage.target.lat = NETWORK_VIEW.lat }
      },
    })
    const tl = calm ? null : gsap.timeline({ scrollTrigger: { trigger: hero.current, start: 'top top', end: 'bottom 35%', scrub: true } })
      .to('.hero__copy', { yPercent: -18, autoAlpha: 0, ease: 'power1.in' }, 0)
      .to('.hero__shade', { autoAlpha: 0, ease: 'none' }, 0)
    const move = (e: PointerEvent) => {
      if (calm || e.pointerType !== 'mouse') return
      stage.pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      stage.pointer.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => { lift.kill(); tl?.scrollTrigger?.kill(); tl?.kill(); window.removeEventListener('pointermove', move); stage.lift = 0; stage.activeHub = null }
  }, [])

  return (
    <div ref={root} className={`voyage ${flat ? 'is-flat' : ''}`} data-tone="dark">
      <StageLayer onSettled={settled} />
      <section ref={hero} className="hero" aria-label="Introduction">
        <div className="hero__shade" aria-hidden="true" />
        <div className="wrap hero__copy">
          <h1 className="t-hero">
            <span className="hero__line"><span>The world moves.</span></span>{' '}
            <span className="hero__line"><span>We move it{'\u00a0'}forward.</span></span>
          </h1>
          <p className="t-lead hero__fade">Connecting global markets through intelligent freight transportation, seamless logistics, and precision-engineered supply chains.</p>
          <div className="hero__actions hero__fade">
            <ButtonLink to="/#solutions">Explore Our Services</ButtonLink>
            <ButtonLink to="/#contact" variant="ghost">Request a Shipment Quote</ButtonLink>
          </div>
        </div>
      </section>
      <Network flat={flat} />
    </div>
  )
}

function Network({ flat }: { flat: boolean }) {
  const [active, setActive] = useState<Hub | null>(null)
  const pinned = useRef(false)
  const area = useRef<HTMLDivElement>(null)
  const line = useRef<SVGPolylineElement>(null)
  const panel = useRef<HTMLDivElement>(null)

  const choose = (h: Hub | null, focus: boolean) => {
    setActive(h)
    stage.activeHub = h?.id ?? null
    stage.touchedAt = performance.now()
    if (h && focus) { stage.target.lon = h.lon; stage.target.lat = Math.max(-20, Math.min(38, h.lat - 8)) }
  }

  /* линия от точки на глобусе к панели */
  useEffect(() => {
    if (!active) return
    const draw = () => {
      const m = document.getElementById(`hub-${active.id}`), p = panel.current, l = line.current, a = area.current
      if (!m || !p || !l || !a) return
      const A = a.getBoundingClientRect(), M = m.getBoundingClientRect(), P = p.getBoundingClientRect()
      const x1 = M.left - A.left, y1 = M.top - A.top, x2 = P.left - A.left, y2 = P.top - A.top + 1
      l.setAttribute('points', m.style.visibility === 'hidden' ? '' : `${x1},${y1} ${Math.max(x1 + 12, x2 - 60)},${y2} ${x2},${y2}`)
    }
    gsap.ticker.add(draw)
    return () => gsap.ticker.remove(draw)
  }, [active])

  /* вращение глобуса мышью или пальцем; вертикальная прокрутка на телефоне остаётся странице */
  const drag = useRef({ id: -1, x: 0, y: 0, moved: 0 })
  const down = (e: RPE) => { drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }; stage.dragging = true; e.currentTarget.setPointerCapture(e.pointerId) }
  const move = (e: RPE) => {
    const d = drag.current
    if (d.id !== e.pointerId) return
    const k = 130 / Math.min(window.innerHeight, window.innerWidth * 1.4)
    stage.target.lon -= (e.clientX - d.x) * k
    if (e.pointerType === 'mouse') stage.target.lat = Math.max(-50, Math.min(65, stage.target.lat + (e.clientY - d.y) * k))
    d.moved += Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y)
    d.x = e.clientX; d.y = e.clientY
    stage.touchedAt = performance.now()
  }
  const up = (e: RPE) => {
    if (drag.current.id !== e.pointerId) return
    if (drag.current.moved < 6) { pinned.current = false; choose(null, false) }
    drag.current.id = -1
    stage.dragging = false
  }

  return (
    <section id="network" className="network" aria-labelledby="network-title">
      <div className="network__pin" ref={area} data-anchor="0">
        {!flat && <div className="network__drag" data-cursor="Drag to rotate" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />}
        <div className="network__markers">
          {hubs.map((h) => (
            <button
              key={h.id} id={`hub-${h.id}`} className={`marker ${active?.id === h.id ? 'is-active' : ''} marker--${h.id}`} aria-pressed={active?.id === h.id}
              onPointerEnter={(e) => e.pointerType === 'mouse' && !stage.dragging && choose(h, false)}
              onPointerLeave={(e) => e.pointerType === 'mouse' && !pinned.current && choose(null, false)}
              onClick={() => { pinned.current = true; choose(h, true) }}
              tabIndex={-1}
            >
              <i /><span>{h.city}</span>
            </button>
          ))}
        </div>
        <svg className="network__leader" aria-hidden="true"><polyline ref={line} points="" /></svg>

        <div className="wrap network__grid">
          <div className="network__copy">
            <Split as="h2" id="network-title" className="t-h2">The network behind every booking</Split>
            <p className="t-body">Eight main hubs plan the lanes that 85 smaller sites feed into. {flat ? 'Choose a hub to see what it handles.' : 'Point at a hub to see what it handles, or turn the globe to follow a route.'}</p>
            <ul className="network__list" aria-label="Main hubs">
              {hubs.map((h) => (
                <li key={h.id}>
                  <button aria-pressed={active?.id === h.id} className={active?.id === h.id ? 'is-active' : ''} onClick={() => { const same = pinned.current && active?.id === h.id; pinned.current = !same; choose(same ? null : h, !same) }}>
                    <span>{h.city}</span><Clock zone={h.timeZone} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="network__side" ref={panel} aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              {active ? (
                <motion.div key={active.id} className="hub" initial={{ clipPath: 'inset(0% 0% 100% 0%)' }} animate={{ clipPath: 'inset(0% 0% 0% 0%)' }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={{ duration: 0.5, ease }}>
                  <h3 className="t-h3">{active.city}</h3>
                  <p className="hub__where">{active.country}, {active.region}</p>
                  <p className="t-small">{active.role}</p>
                  <ul className="hub__modes" aria-label="Transportation capabilities">
                    {(['ocean', 'air', 'rail', 'road'] as Mode[]).map((m) => <li key={m} className={active.modes.includes(m) ? 'is-on' : ''}>{modeNames[m]}{!active.modes.includes(m) && <span className="sr-only"> not available</span>}</li>)}
                  </ul>
                  <dl>{active.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="num">{v}</dd></div>)}<div><dt>Lanes on this globe</dt><dd className="num">{lanes.filter((l) => l.hubs.includes(active.id)).length}</dd></div></dl>
                </motion.div>
              ) : (
                <motion.dl key="legend" className="legend" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={{ duration: 0.4 }}>
                  {(['ocean', 'air', 'rail'] as Mode[]).map((m) => (
                    <div key={m}><dt className={`legend__line legend__line--${m}`}>{m === 'ocean' ? 'Sea lanes' : m === 'air' ? 'Air routes' : 'Rail corridor'}</dt><dd className="num">{lanes.filter((l) => l.mode === m).length}</dd></div>
                  ))}
                </motion.dl>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}

function Clock({ zone }: { zone: string }) {
  const [now, setNow] = useState('')
  useEffect(() => {
    const f = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: zone })
    const tick = () => setNow(f.format(new Date()))
    tick()
    const t = window.setInterval(tick, 15000)
    return () => window.clearInterval(t)
  }, [zone])
  return <time className="num">{now || '--:--'}</time>
}
