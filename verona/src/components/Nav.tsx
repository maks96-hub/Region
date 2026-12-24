import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useLocation } from 'react-router-dom'
import { site } from '../config/site'
import { openStatus } from '../lib/time'
import { useReducedMotion } from '../lib/env'
import { CloseButton, Portal, useDialog } from './Dialog'
import { Photo } from './Photo'
import { useReservation } from './Reservation'
import { TransitionLink } from './Transition'
import { Wordmark } from './Wordmark'

const links = [
  { to: '/menu', label: 'Menu', photo: 'ravioli' },
  { to: '/#room', label: 'The room', photo: 'room-banquette' },
  { to: '/#kitchen', label: 'Kitchen', photo: 'flame' },
  { to: '/reservations', label: 'Reservations', photo: 'room-window' },
  { to: '/#contact', label: 'Find us', photo: 'room-garden' },
]

export function Nav() {
  const { pathname } = useLocation()
  const [hidden, setHidden] = useState(false)
  const [atTop, setAtTop] = useState(true)
  const [light, setLight] = useState(false)
  const [open, setOpen] = useState(false)
  const { openReservation } = useReservation()
  const status = openStatus()

  useEffect(() => {
    let last = window.scrollY
    let raf = 0
    const run = () => {
      raf = 0
      const y = window.scrollY
      const hero = document.querySelector<HTMLElement>('[data-hero]')
      setAtTop(y < (hero ? hero.offsetHeight - window.innerHeight * 0.9 : 40))
      if (Math.abs(y - last) > 6) {
        setHidden(y > last && y > 120)
        last = y
      }
      let tone = false
      document.querySelectorAll('[data-tone="light"]').forEach((el) => {
        const r = el.getBoundingClientRect()
        if (r.top < 40 && r.bottom > 40) tone = true
      })
      setLight(tone)
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(run) }
    run()
    window.addEventListener('scroll', on, { passive: true })
    return () => { window.removeEventListener('scroll', on); cancelAnimationFrame(raf) }
  }, [pathname])

  const home = pathname === '/'
  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-[90] transition-[transform,background-color,color] duration-700 ease-out-soft ${hidden && !open ? '-translate-y-full' : ''} ${atTop ? 'bg-transparent' : light ? 'bg-paper' : 'bg-ink'} ${light && !atTop ? 'text-ink' : 'text-cream'}`}
      >
        <div className="wrap flex h-[var(--nav-h)] items-center justify-between">
          <div className="grid items-center">
            <TransitionLink to="/" aria-label="VÉRONA, home" className={`col-start-1 row-start-1 flex h-12 items-center transition-opacity duration-500 ${home && atTop ? 'pointer-events-none opacity-0' : ''}`} tabIndex={home && atTop ? -1 : undefined}>
              <Wordmark className="h-[31px] w-auto -translate-y-[3px]" />
            </TransitionLink>
            <p className={`num t-small col-start-1 row-start-1 transition-opacity duration-500 ${home && atTop ? '' : 'pointer-events-none opacity-0'}`} aria-hidden={!(home && atTop)}>
              <span className={`mr-2.5 inline-block size-[7px] rounded-full align-[1px] ${status.open ? 'bg-[#93b06a]' : 'bg-brass'}`} />
              {status.text}
            </p>
          </div>
          <nav aria-label="Main" className="hidden items-center gap-9 lg:flex">
            {links.filter((l) => l.to !== '/reservations').map((l) => (
              <TransitionLink key={l.to} to={l.to} className="link">{l.label}</TransitionLink>
            ))}
            <button type="button" onClick={() => openReservation()} className="link link-on">Reserve a table</button>
          </nav>
          <button type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-haspopup="dialog" className="-mr-3 flex h-12 items-center gap-3 px-3 lg:hidden">
            Menu
            <svg viewBox="0 0 26 10" className="w-[26px]" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><path d="M0 1h26M8 9h18" /></svg>
          </button>
        </div>
      </header>
      <Portal>
        <AnimatePresence>{open && <Overlay close={() => setOpen(false)} />}</AnimatePresence>
      </Portal>
    </>
  )
}

function Overlay({ close }: { close: () => void }) {
  const ref = useDialog(true, close)
  const { openReservation } = useReservation()
  const [active, setActive] = useState(0)
  const reduced = useReducedMotion()
  const box = useRef<HTMLDivElement>(null)
  const ease = [0.76, 0, 0.24, 1] as const
  return (
    <motion.div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      tabIndex={-1}
      className="fixed inset-0 z-[100] overflow-y-auto bg-umber outline-none"
      initial={{ clipPath: 'inset(0% 0% 100% 0%)' }}
      animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
      exit={{ clipPath: 'inset(0% 0% 100% 0%)' }}
      transition={{ duration: reduced ? 0 : 0.8, ease }}
    >
      <div ref={box} className="wrap grid min-h-full grid-rows-[var(--nav-h)_1fr_auto]">
        <div className="flex items-center justify-between">
          <Wordmark className="h-[31px] w-auto -translate-y-[3px]" />
          <CloseButton onClick={close} label="Close the menu" className="-mr-3" />
        </div>
        <div className="grid content-center gap-10 py-8 md:grid-cols-[1fr_38%] md:items-center">
          <ul>
            {links.map((l, i) => (
              <li key={l.to} className="overflow-hidden">
                <motion.div initial={{ y: reduced ? 0 : '105%' }} animate={{ y: 0 }} transition={{ duration: 0.9, delay: reduced ? 0 : 0.35 + i * 0.06, ease: [0.19, 1, 0.22, 1] }}>
                  <TransitionLink to={l.to} onClick={() => close()} onPointerEnter={() => setActive(i)} onFocus={() => setActive(i)} className="t-h1 block py-1.5">
                    {l.label}
                  </TransitionLink>
                </motion.div>
              </li>
            ))}
          </ul>
          <div className="relative hidden aspect-[4/5] md:block">
            {links.map((l, i) => (
              <div key={l.to} className={`absolute inset-0 transition-opacity duration-700 ${active === i ? '' : 'opacity-0'}`}>
                <Photo name={l.photo} alt="" ratio="fill" className="size-full" sizes="38vw" />
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-6 pb-8">
          <div className="num t-small text-sand">
            <p>{site.street}, {site.postcode} {site.city}</p>
            <a href={site.phoneHref} className="link">{site.phone}</a>
          </div>
          <button type="button" className="btn btn-solid" onClick={() => { close(); openReservation() }}>
            <span className="btn-t"><span>Reserve a table</span><span aria-hidden="true">Reserve a table</span></span>
          </button>
        </div>
      </div>
    </motion.div>
  )
}
