import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { services } from '../data/services'
import { contact, nav } from '../data/site'
import { asset } from '../lib/asset'
import { pauseScroll } from '../lib/scroll'
import { Logo } from './Logo'
import { A } from './Router'
import { Arrow, ButtonLink } from './ui'

const ease = [0.22, 1, 0.36, 1] as const

export function Header() {
  const { pathname } = useLocation()
  const [stuck, setStuck] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [tone, setTone] = useState(pathname === '/legal' ? 'light' : 'dark')
  const [mega, setMega] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [hover, setHover] = useState(0)
  const timer = useRef(0)
  const hovered = useRef(false)
  const root = useRef<HTMLElement>(null)

  /* прячемся при прокрутке вниз, возвращаемся при прокрутке вверх, цвет берём у секции под шапкой */
  useEffect(() => {
    let last = window.scrollY, raf = 0, seen = -1e4, toned: HTMLElement[] = []
    const read = () => {
      raf = 0
      const y = window.scrollY
      setStuck(y > 40)
      if (Math.abs(y - last) > 6) { setHidden(y > last && y > Math.min(500, window.innerHeight * 0.8)); last = y }
      /* список секций обновляем раз в секунду, а не при каждом сдвиге страницы */
      const now = performance.now()
      if (now - seen > 1000) { seen = now; toned = [...document.querySelectorAll<HTMLElement>('main [data-tone], footer[data-tone]')] }
      for (const el of toned) {
        const r = el.getBoundingClientRect()
        if (r.top <= 40 && r.bottom > 40) setTone(el.dataset.tone!)
      }
    }
    const on = () => { raf ||= requestAnimationFrame(read) }
    read()
    window.addEventListener('scroll', on, { passive: true })
    return () => { window.removeEventListener('scroll', on); cancelAnimationFrame(raf) }
  }, [pathname])

  useEffect(() => { setMega(false); setDrawer(false) }, [pathname])
  useEffect(() => { pauseScroll(drawer); return () => pauseScroll(false) }, [drawer])
  useEffect(() => {
    if (!mega && !drawer) return
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const opener = root.current?.querySelector<HTMLElement>(mega ? '[aria-controls="mega"]' : '.burger')
      setMega(false); setDrawer(false); opener?.focus()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [mega, drawer])

  const enter = () => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => { hovered.current = true; setMega(true) }, 90) }
  const leave = () => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => { hovered.current = false; setMega(false) }, 180) }
  const open = mega || drawer

  return (
    <>
      <header
        ref={root}
        className={`header ${stuck ? 'is-stuck' : ''} ${hidden && !open ? 'is-hidden' : ''} ${open ? 'is-open' : ''}`}
        data-on={tone}
        onPointerLeave={(e) => e.pointerType === 'mouse' && leave()}
        onBlur={(e) => { if (mega && !e.currentTarget.contains(e.relatedTarget)) setMega(false) }}
      >
        <div className="wrap header__row">
          <A to="/" className="header__logo" aria-label="Nexora Global Logistics, home"><Logo /></A>
          <nav aria-label="Main">
            <ul>
              {nav.map((n) => (
                <li key={n.label} onPointerEnter={(e) => e.pointerType === 'mouse' && (n.menu ? enter() : leave())}>
                  {n.menu ? (
                    <button className="nav-link" aria-expanded={mega} aria-controls="mega" onClick={() => { window.clearTimeout(timer.current); if (hovered.current) { hovered.current = false; setMega(true) } else setMega((v) => !v) }}>
                      <Roll>{n.label}</Roll>
                      <svg viewBox="0 0 9 6" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m1 1 3.5 3.5L8 1" /></svg>
                    </button>
                  ) : (
                    <A to={n.to} className="nav-link" aria-current={n.to === pathname ? 'page' : undefined}><Roll>{n.label}</Roll></A>
                  )}
                </li>
              ))}
            </ul>
          </nav>
          <div className="header__cta"><ButtonLink to="/#contact" small>Get a Quote</ButtonLink></div>
          <button className="burger" aria-expanded={drawer} aria-controls="drawer" aria-label={drawer ? 'Close menu' : 'Open menu'} onClick={() => setDrawer((v) => !v)}><span /><span /></button>
        </div>
        <AnimatePresence>
          {mega && (
            <motion.div
              id="mega" className="mega" data-tone="dark" onPointerEnter={() => window.clearTimeout(timer.current)}
              initial={{ clipPath: 'inset(0% 0% 100% 0%)' }} animate={{ clipPath: 'inset(0% 0% 0% 0%)' }} exit={{ clipPath: 'inset(0% 0% 100% 0%)' }} transition={{ duration: 0.5, ease }}
            >
              <div className="wrap mega__in">
                <ul>
                  {services.map((s, i) => (
                    <motion.li key={s.slug} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 + i * 0.025, duration: 0.5, ease }}>
                      <A to={`/solutions/${s.slug}`} onPointerEnter={() => setHover(i)} onFocus={() => setHover(i)} onClick={() => setMega(false)}><b>{s.name}</b><span>{s.summary}</span></A>
                    </motion.li>
                  ))}
                </ul>
                <div className="mega__photo" aria-hidden="true">
                  <AnimatePresence initial={false}>
                    <motion.div key={hover} initial={{ clipPath: 'inset(0% 0% 0% 100%)' }} animate={{ clipPath: 'inset(0% 0% 0% 0%)', zIndex: 1 }} exit={{ zIndex: 0, opacity: 0.99 }} transition={{ duration: 0.7, ease }}>
                      <img src={asset(`photos/${services[hover]!.photo}-1280.webp`)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <AnimatePresence>
        {drawer && (
          <motion.div id="drawer" className="drawer" data-tone="dark" data-lenis-prevent initial={{ clipPath: 'inset(0% 0% 100% 0%)' }} animate={{ clipPath: 'inset(0% 0% 0% 0%)' }} exit={{ clipPath: 'inset(0% 0% 100% 0%)' }} transition={{ duration: 0.6, ease }}>
            <nav aria-label="Mobile">
              <ul>
                {nav.map((n, i) => (
                  <motion.li key={n.label} initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 + i * 0.05, duration: 0.6, ease }}>
                    <A to={n.to} onClick={() => { setDrawer(false); pauseScroll(false) }}>{n.label}<Arrow /></A>
                  </motion.li>
                ))}
              </ul>
            </nav>
            <div className="drawer__foot">
              <span onClick={() => { setDrawer(false); pauseScroll(false) }}><ButtonLink to="/#contact">Get a Quote</ButtonLink></span>
              <p className="t-small">{contact.phone}<br />{contact.email}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

const Roll = ({ children }: { children: string }) => (
  <span className="nav-link__roll"><span>{children}</span><span aria-hidden="true">{children}</span></span>
)
