import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { PORTS } from '@/data/ports'
import { itinerary, portSequence } from '@/data/itineraries'
import { cx } from '@/lib/format'
import { gsap, reducedMotion } from '@/lib/motion'
import { graticule, useRouteChart, useWorldChart, type RouteChart } from './chart-data'
import { t } from '@/lib/lang'

export interface Inset { top: number; right: number; bottom: number; left: number }

interface Props {
  slug: string | null
  /** Position along the voyage in stops: 2 is the third port, 2.5 is halfway to the fourth. */
  position?: number
  onPort?: (port: string, index: number) => void
  onArrive?: () => void
  /** Zoom in on the ship instead of showing the whole route. */
  close?: boolean
  /** Space covered by panels, in pixels. */
  inset?: Partial<Inset>
  /** Show the world with all routes until a route is chosen. */
  world?: boolean
  highlight?: string | null
  onRoute?: (slug: string) => void
  onHighlight?: (slug: string | null) => void
  className?: string
}

/** The names of the seas come from the map files in English. */
const SEAS: Record<string, string> = {
  'Tyrrhenian Sea': 'Тирренское море', 'Ionian Sea': 'Ионическое море', 'Adriatic Sea': 'Адриатическое море', 'Arabian Gulf': 'Персидский залив', 'Aegean Sea': 'Эгейское море', 'Sea of Marmara': 'Мраморное море',
  'Sea of Crete': 'Критское море', 'Atlantic Ocean': 'Атлантический океан', 'Baltic Sea': 'Балтийское море', 'Gulf of Finland': 'Финский залив', 'Gulf of Riga': 'Рижский залив', Skagerrak: 'Скагеррак', 'North Sea': 'Северное море',
  'Ligurian Sea': 'Лигурийское море', 'Caribbean Sea': 'Карибское море', 'Norwegian Sea': 'Норвежское море', 'Barents Sea': 'Баренцево море', Vestfjorden: 'Вест-фьорд', 'Tasman Sea': 'Тасманово море', 'Pacific Ocean': 'Тихий океан', 'Balearic Sea': 'Балеарское море',
}

type Side = 'right' | 'left' | 'top' | 'bottom'
/** The world is centred on the Indian Ocean, so that the Caribbean is on the left and Tahiti on the right. */
const WORLD = { x: 24900, y: 15300, w: 31200 }
const TURN = 36000

/** Chooses a free side for every port name, so that neighbouring names do not cover each other. */
function placeLabels(points: { id: string; x: number; y: number; name: string }[], width: number): Record<string, Side> {
  const boxes: [number, number, number, number][] = points.map((p) => [p.x - 9, p.y - 9, p.x + 9, p.y + 9])
  const out: Record<string, Side> = {}
  for (const p of points) {
    const w = p.name.length * t(7.6, 9) + 8
    const options: [Side, [number, number, number, number]][] = [
      ['right', [p.x + 13, p.y - 11, p.x + 13 + w, p.y + 11]], ['left', [p.x - 13 - w, p.y - 11, p.x - 13, p.y + 11]],
      ['top', [p.x - w / 2, p.y - 33, p.x + w / 2, p.y - 12]], ['bottom', [p.x - w / 2, p.y + 12, p.x + w / 2, p.y + 33]],
    ]
    const cost = (b: readonly number[]) => boxes.reduce((s, o) => s + Math.max(0, Math.min(b[2]!, o[2]) - Math.max(b[0]!, o[0])) * Math.max(0, Math.min(b[3]!, o[3]) - Math.max(b[1]!, o[1])), 0) + (b[0]! < 8 || b[2]! > width - 8 ? 5000 : 0)
    const best = options.reduce((a, b) => (cost(b[1]) < cost(a[1]) - 1 ? b : a))
    out[p.id] = best[0]
    boxes.push(best[1])
  }
  return out
}

const SIDE: Record<Side, string> = { right: 'left-1/2 ml-3 top-1/2 -translate-y-1/2', left: 'right-1/2 mr-3 top-1/2 -translate-y-1/2', top: 'bottom-1/2 mb-3 left-1/2 -translate-x-1/2', bottom: 'top-1/2 mt-3 left-1/2 -translate-x-1/2' }

export function Chart({ slug, position = 0, onPort, onArrive, close = false, inset, world = false, highlight, onRoute, onHighlight, className }: Props) {
  const route = useRouteChart(slug)
  const globe = useWorldChart(world)
  const box = useRef<HTMLDivElement>(null)
  const svg = useRef<SVGSVGElement>(null)
  const ship = useRef<SVGGElement>(null)
  const legsRef = useRef<SVGGElement>(null)
  const pins = useRef(new Map<string, HTMLElement>())
  const cam = useRef({ x: WORLD.x, y: WORLD.y, w: WORLD.w, ready: false })
  const at = useRef({ t: 0 })
  const lastSlug = useRef<string | null>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [sides, setSides] = useState<Record<string, Side>>({})
  const arrive = useRef(onArrive)
  arrive.current = onArrive
  const pad = { top: 40, right: 40, bottom: 40, left: 40, ...inset }
  const padKey = `${pad.top},${pad.right},${pad.bottom},${pad.left}`

  const sequence = useMemo(() => { const it = slug ? itinerary(slug) : undefined; return it ? portSequence(it) : [] }, [slug])
  const unique = useMemo(() => [...new Set(sequence)], [sequence])
  const lines = useMemo(() => (route ? graticule(route.view) : ''), [route])

  useLayoutEffect(() => {
    const el = box.current!
    const o = new ResizeObserver(([e]) => setSize({ w: Math.round(e!.contentRect.width), h: Math.round(e!.contentRect.height) }))
    o.observe(el)
    return () => o.disconnect()
  }, [])

  /** Writes the camera to the SVG and moves the HTML labels with it. */
  const paint = () => {
    const { w, h } = size
    if (!w || !h || !svg.current) return
    const c = cam.current, u = c.w / w, x0 = c.x - c.w / 2, y0 = c.y - (h * u) / 2
    svg.current.setAttribute('viewBox', `${x0.toFixed(2)} ${y0.toFixed(2)} ${c.w.toFixed(2)} ${(h * u).toFixed(2)}`)
    // Line widths are given in screen pixels (data-k) and converted for the current zoom.
    for (const el of svg.current.querySelectorAll<SVGElement>('[data-k]')) el.setAttribute('stroke-width', String(Number(el.dataset.k) * u))
    for (const el of svg.current.querySelectorAll<SVGElement>('[data-dash]')) el.setAttribute('stroke-dasharray', el.dataset.dash!.split(',').map((n) => Number(n) * u).join(' '))
    for (const el of pins.current.values()) { const [px, py] = el.dataset.at!.split(',').map(Number) as [number, number]; el.style.transform = `translate(${((px - x0) / u).toFixed(1)}px, ${((py - y0) / u).toFixed(1)}px)` }
    sail()
  }

  /** Puts the ship and the travelled part of the line at the current position. */
  const sail = () => {
    const legs = legsRef.current ? [...legsRef.current.children] as SVGPathElement[] : []
    if (!legs.length || !ship.current || !size.w) return
    const u = cam.current.w / size.w, t = Math.min(Math.max(at.current.t, 0), legs.length)
    const i = Math.min(Math.floor(t), legs.length - 1), f = t - i
    legs.forEach((p, k) => { const L = Number(p.dataset.length ?? (p.dataset.length = String(p.getTotalLength()))); p.style.strokeDasharray = `${L} ${L}`; p.style.strokeDashoffset = String(k < i ? 0 : k > i ? L : L * (1 - f)) })
    const L = Number(legs[i]!.dataset.length), s = f * L, p = legs[i]!.getPointAtLength(s), e = Math.min(L * 0.02, 12)
    const a = legs[i]!.getPointAtLength(Math.max(0, s - e)), b = legs[i]!.getPointAtLength(Math.min(L, s + e))
    ship.current.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${(Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI}) scale(${u})`)
  }

  const whole = (r: RouteChart) => {
    const [x, y, w, h] = r.view, aw = Math.max(120, size.w - pad.left - pad.right), ah = Math.max(120, size.h - pad.top - pad.bottom)
    const u = Math.max(Math.max(w, 60) / aw, Math.max(h, 60) / ah)
    return { u, x: x + w / 2 + ((pad.right - pad.left) / 2) * u, y: y + h / 2 + ((pad.bottom - pad.top) / 2) * u, w: size.w * u }
  }
  const pointAt = (t: number) => {
    const legs = legsRef.current ? [...legsRef.current.children] as SVGPathElement[] : []
    if (!legs.length) return null
    const i = Math.min(Math.floor(t), legs.length - 1)
    return legs[i]!.getPointAtLength((t - i) * legs[i]!.getTotalLength())
  }

  // Camera: whole route, close-up of the ship, or the world.
  useEffect(() => {
    if (!size.w) return
    const c = cam.current
    let goal: { x: number; y: number; w: number }
    if (slug && route) {
      const f = whole(route)
      goal = f
      if (close) { const p = pointAt(position); const z = 0.46; if (p) goal = { x: p.x + ((pad.right - pad.left) / 2) * f.u * z, y: p.y + ((pad.bottom - pad.top) / 2) * f.u * z, w: f.w * z } }
      const u = f.u
      setSides(placeLabels(unique.map((id) => ({ id, name: PORTS[id]!.name, x: route.ports[id]![0] / u - (f.x - f.w / 2) / u, y: route.ports[id]![1] / u })), size.w))
    } else if (world && !slug) {
      const u = WORLD.w / Math.max(120, size.w - pad.left - pad.right)
      goal = { x: WORLD.x + ((pad.right - pad.left) / 2) * u, y: WORLD.y + ((pad.bottom - pad.top) / 2) * u, w: size.w * u }
    } else return
    const fresh = lastSlug.current !== slug
    lastSlug.current = slug
    if (!c.ready || reducedMotion()) { Object.assign(c, goal, { ready: true }); paint(); return }
    // Take the short way around the globe.
    if (Math.abs(goal.x - c.x) > TURN / 2) c.x += goal.x > c.x ? TURN : -TURN
    // Interpolating the logarithm of the width keeps the zoom speed even.
    const from = { x: c.x, y: c.y, l: Math.log(c.w) }, to = { x: goal.x, y: goal.y, l: Math.log(goal.w) }, k = { v: 0 }
    svg.current?.classList.add('is-moving')
    const still = () => svg.current?.classList.remove('is-moving')
    const tw = gsap.to(k, { v: 1, onComplete: still, duration: fresh ? 2.1 : 1.6, ease: 'power3.inOut', onUpdate: () => {
      const w = Math.exp(from.l + (to.l - from.l) * k.v)
      const r = Math.abs(to.l - from.l) < 0.02 ? k.v : (w - Math.exp(from.l)) / (Math.exp(to.l) - Math.exp(from.l))
      Object.assign(c, { w, x: from.x + (to.x - from.x) * r, y: from.y + (to.y - from.y) * r }); paint()
    } })
    return () => { tw.kill(); still() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, route, size.w, size.h, close, close ? position : 0, world, padKey])

  useEffect(() => { at.current.t = 0 }, [slug])
  useEffect(() => {
    if (!route) return
    const gap = Math.abs(position - at.current.t)
    if (gap < 0.001 || reducedMotion()) { at.current.t = position; sail(); arrive.current?.(); return }
    const tw = gsap.to(at.current, { t: position, duration: gap > 1.01 ? 1.7 : 1.1 + gap * 1.5, ease: gap > 1.01 ? 'power2.out' : 'power2.inOut', onUpdate: sail, onComplete: () => arrive.current?.() })
    return () => { tw.kill() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route, position])
  useEffect(paint)

  const pin = (key: string) => (el: HTMLElement | null) => { if (el) pins.current.set(key, el); else pins.current.delete(key) }
  const here = Number.isInteger(position) ? sequence[position] : undefined
  return (
    <div ref={box} className={cx('on-dark relative overflow-hidden bg-navy text-warm', className)}>
      <svg ref={svg} className="absolute inset-0 h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
        {globe && (
          <g className="transition-opacity duration-700" style={{ opacity: slug && route ? 0 : 1 }}>
            <path id="world-land" d={globe.land} fill="var(--color-deep)" stroke="#5b8f9b" data-k="0.6" />
            <use href="#world-land" x={TURN} /><use href="#world-land" x={-TURN} />
            {globe.routes.map((r) => {
              const on = highlight === r.slug
              return (
                <g key={r.slug} transform={r.view[0] < 6000 ? `translate(${TURN} 0)` : undefined} fill="none" strokeLinejoin="round" strokeLinecap="round" style={{ pointerEvents: slug ? 'none' : undefined }} onPointerEnter={() => onHighlight?.(r.slug)} onPointerLeave={() => onHighlight?.(null)} onClick={() => onRoute?.(r.slug)} data-cursor={t('Open', 'Открыть')}>
                  <path d={r.d} stroke="var(--color-champagne)" data-k={on ? 2.6 : 1.3} opacity={highlight && !on ? 0.35 : 1} style={{ transition: 'opacity .3s' }} />
                  <path d={r.d} stroke="transparent" data-k="16" />
                </g>
              )
            })}
          </g>
        )}
        {route && (
          <g key={slug} style={{ animation: 'chart-in .9s .15s both' }}>
            <path d={lines} fill="none" stroke="#7fbfc0" strokeOpacity="0.1" data-k="1" />
            <path d={route.land} className="coast" fill="none" stroke="#7fbfc0" strokeOpacity="0.045" data-k="26" strokeLinejoin="round" />
            <path d={route.land} className="coast" fill="none" stroke="#7fbfc0" strokeOpacity="0.07" data-k="12" strokeLinejoin="round" />
            <path d={route.land} fill="var(--color-deep)" fillRule="evenodd" stroke="#6da5ad" data-k="0.8" strokeLinejoin="round" />
            <g fill="none" stroke="var(--color-champagne)" strokeOpacity="0.55" data-k="1.2" data-dash="1.5,6" strokeLinecap="round">{route.legs.map((l, i) => <path key={i} d={l.d} />)}</g>
            <g ref={legsRef} fill="none" stroke="var(--color-champagne)" data-k="2.4" strokeLinejoin="round">{route.legs.map((l, i) => <path key={i} d={l.d} style={{ strokeDashoffset: 1e6 }} />)}</g>
            <g ref={ship}>
              <path d="M-13 -3.5C-22 -7 -32 -10 -44 -12M-13 3.5C-22 7 -32 10 -44 12" fill="none" stroke="#fbf9f4" strokeOpacity="0.35" strokeWidth="1" />
              <path d="M16 0C10.5 -4.6 4 -5.2 -13 -4.700V4.700C4 5.2 10.5 4.6 16 0Z" fill="#fbf9f4" stroke="#071423" strokeWidth="1" />
              <path d="M7 -2.200H-9V2.200H7C8.5 1.2 8.5 -1.2 7 -2.200Z" fill="#c6a56b" />
            </g>
          </g>
        )}
      </svg>
      {route && (
        <div key={`${slug}-pins`} className="pointer-events-none absolute inset-0" style={{ animation: 'chart-in .8s .5s both' }}>
          {route.seas.map(([name, x, y], i) => <span key={i} ref={pin(`sea-${i}`)} data-at={`${x},${y}`} className="absolute top-0 left-0 hidden sm:block"><span className="absolute -translate-1/2 font-display text-[0.95rem] tracking-[0.16em] whitespace-nowrap text-lagoon/65">{t(name, SEAS[name] ?? name)}</span></span>)}
          {unique.map((id) => {
            const [x, y] = route.ports[id]!, on = here === id, side = sides[id] ?? 'right'
            const mark = <>
              <span className={cx('absolute -translate-1/2 rounded-full border transition-all duration-500', on ? 'h-4 w-4 border-warm bg-champagne' : 'h-2.5 w-2.5 border-navy bg-warm group-hover:h-3.5 group-hover:w-3.5')} />
              {on && <span className="absolute -mt-2.5 -ml-2.5 h-5 w-5 rounded-full border border-champagne" style={{ animation: 'ping-slow 2.4s var(--ease-out) infinite' }} />}
              <span className={cx('absolute whitespace-nowrap rounded-[2px] px-1 text-[0.875rem] leading-tight font-[540] transition-colors duration-300 [text-shadow:0_0_6px_#0b1e33,0_0_3px_#0b1e33]', SIDE[side], on ? 'text-champagne' : 'text-warm group-hover:text-champagne')}>{PORTS[id]!.name.replace(/ \(.*/, '')}</span>
            </>
            return (
              <div key={id} ref={pin(id)} data-at={`${x},${y}`} className="absolute top-0 left-0">
                {onPort ? <button type="button" onClick={() => onPort(id, sequence.indexOf(id))} aria-pressed={on} aria-label={t(`Show ${PORTS[id]!.name}`, `Показать: ${PORTS[id]!.name}`)} className="group pointer-events-auto absolute -ml-[22px] -mt-[22px] h-11 w-11"><span className="absolute top-1/2 left-1/2">{mark}</span></button> : <span className="absolute">{mark}</span>}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
