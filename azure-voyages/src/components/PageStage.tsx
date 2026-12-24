import { Suspense, useEffect, useRef, useState } from 'react'
import { matchPath, Route, Routes, useLocation, useNavigationType, type Location } from 'react-router-dom'
import { getLenis, gsap, reducedMotion, ScrollTrigger, scrollToTarget } from '@/lib/motion'
import { ROUTES } from '@/routes'
import { LoadGuard } from './LoadGuard'
import { Mark } from './Logo'

const positions = new Map<string, number>()
const jump = (top: number) => { const l = getLenis(); if (l) l.scrollTo(top, { immediate: true, force: true }); window.scrollTo(0, top) }

/**
 * Shows the current page and covers the change to the next one with a rising sheet of water.
 * The sheet stays up until the next page's code has arrived.
 */
export function PageStage() {
  const location = useLocation()
  const type = useNavigationType()
  const [shown, setShown] = useState<Location>(location)
  const sheet = useRef<SVGSVGElement>(null)
  const path = useRef<SVGPathElement>(null)
  const mark = useRef<HTMLDivElement>(null)
  const covered = useRef(false)
  const leaving = useRef(false)
  const shape = useRef({ top: 100, bend: 0, bottom: 100 })

  const draw = () => {
    const { top, bend, bottom } = shape.current
    path.current?.setAttribute('d', `M0 ${top} Q25 ${top - bend} 50 ${top} T100 ${top} V${bottom} Q75 ${bottom - bend} 50 ${bottom} T0 ${bottom} Z`)
  }

  useEffect(() => {
    // While pages change the document shrinks and scrolls by itself: that is not the visitor's position.
    const save = () => { if (!leaving.current) positions.set(shown.key, window.scrollY) }
    window.addEventListener('scroll', save, { passive: true })
    return () => window.removeEventListener('scroll', save)
  }, [shown.key])

  useEffect(() => {
    if (location.pathname === shown.pathname) { if (location !== shown) setShown(location); return }
    leaving.current = true
    let cancelled = false
    const route = ROUTES.find((r) => matchPath(r.path, location.pathname))!
    const code = route.load().catch(() => null)
    const swap = () => { if (!cancelled) { covered.current = true; setShown(location) } }
    if (reducedMotion()) { void code.then(swap); return () => { cancelled = true } }
    getLenis()?.stop()
    shape.current = { top: 100, bend: 0, bottom: 100.5 }
    const tl = gsap.timeline()
    tl.set(sheet.current, { visibility: 'visible' })
      .to(shape.current, { top: -0.5, duration: 0.8, ease: 'power3.inOut', onUpdate: draw }, 0)
      .to(shape.current, { keyframes: { bend: [0, 9, 0] }, duration: 0.8, ease: 'sine.inOut' }, 0)
      .fromTo(mark.current, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power2.out' }, 0.4)
    void Promise.all([tl.then(), code]).then(swap)
    return () => { cancelled = true }
  }, [location, shown])

  // After the new page has been rendered: set the scroll position, then let the sheet run off the top.
  useEffect(() => {
    if (!covered.current) return
    covered.current = false
    leaving.current = false
    // The new page may need a few frames to reach its full height, so the position is set until it holds.
    let frame = 0, tries = 0
    const place = () => {
      const target = location.hash ? document.getElementById(location.hash.slice(1)) : null
      const top = type === 'POP' ? (positions.get(location.key) ?? 0) : target ? target.getBoundingClientRect().top + window.scrollY - 110 : 0
      getLenis()?.resize()
      jump(Math.max(0, top))
      if ((Math.abs(window.scrollY - top) > 2 || (location.hash && !target)) && tries++ < 60) frame = requestAnimationFrame(place)
    }
    place()
    document.getElementById('main')?.focus({ preventScroll: true })
    const refresh = requestAnimationFrame(() => ScrollTrigger.refresh())
    getLenis()?.start()
    if (!reducedMotion()) {
      gsap.timeline({ onComplete: () => gsap.set(sheet.current, { visibility: 'hidden' }) })
        .to(mark.current, { autoAlpha: 0, y: -24, duration: 0.3, ease: 'power2.in' }, 0)
        .to(shape.current, { bottom: -1, duration: 0.85, ease: 'power3.inOut', onUpdate: draw }, 0.08)
        .to(shape.current, { keyframes: { bend: [0, 9, 0] }, duration: 0.85, ease: 'sine.inOut' }, 0.08)
    }
    return () => { cancelAnimationFrame(refresh); cancelAnimationFrame(frame) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown.pathname])

  // Links to a section on the same page.
  useEffect(() => {
    if (!location.hash || location.pathname !== shown.pathname) return
    const id = window.setTimeout(() => { const el = document.getElementById(location.hash.slice(1)); if (el) scrollToTarget(el, -110) }, 60)
    return () => clearTimeout(id)
  }, [location.hash, location.pathname, shown.pathname])

  return (
    <>
      <main id="main" tabIndex={-1} className="outline-none" key={shown.pathname}>
        <LoadGuard>
          <Suspense fallback={<div className="min-h-svh" />}>
            <Routes location={shown}>{ROUTES.map(({ path: p, Page }) => <Route key={p} path={p} element={<Page />} />)}</Routes>
          </Suspense>
        </LoadGuard>
      </main>
      <svg ref={sheet} className="pointer-events-none invisible fixed inset-0 z-[80] h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path ref={path} fill="var(--color-navy)" /></svg>
      <div ref={mark} className="pointer-events-none invisible fixed inset-0 z-[81] grid place-items-center text-champagne" aria-hidden="true"><Mark className="h-14 w-14" /></div>
    </>
  )
}
