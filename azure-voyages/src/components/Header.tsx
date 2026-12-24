import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { CONTACT } from '@/data/info'
import { cx } from '@/lib/format'
import { lockScroll } from '@/lib/motion'
import { useTone } from '@/lib/tone'
import { NAV } from '@/routes'
import { LanguageSwitch } from './LanguageSwitch'
import { Logo } from './Logo'
import { Picture } from './Picture'
import { t } from '@/lib/lang'

const EASE = [0.76, 0, 0.24, 1] as const

export function Header() {
  const { pathname } = useLocation()
  const tone = useTone()
  const [open, setOpen] = useState(false)
  const [state, setState] = useState<'top' | 'shown' | 'hidden'>('top')
  const last = useRef(0)

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      if (y < 40) setState('top')
      else if (Math.abs(y - last.current) > 6) setState(y > last.current && y > 260 ? 'hidden' : y > 260 ? 'shown' : 'top')
      last.current = y
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const solid = state === 'shown' && !open
  const light = open || (!solid && tone === 'dark')
  return (
    <>
      <header onFocusCapture={() => state === 'hidden' && setState('shown')} className={cx('fixed inset-x-0 top-0 z-[70] transition-[translate,background-color,color,box-shadow] duration-500 ease-out', state === 'hidden' && !open && '-translate-y-full', solid ? 'bg-warm/95 text-ink shadow-[0_1px_0_var(--color-line)] backdrop-blur-md' : light ? 'on-dark text-warm' : 'text-ink')}>
        <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus() }} className="sr focus:not-sr focus:absolute focus:top-3 focus:left-3 focus:z-10 focus:bg-night focus:px-4 focus:py-2 focus:text-warm">{t('Skip to content', 'Перейти к содержанию')}</a>
        <div className={cx('shell flex items-center justify-between gap-2 transition-[padding] sm:gap-6 duration-500', solid ? 'py-3.5' : 'py-5 lg:py-7')}>
          <Link to="/" aria-label={t('Azure Voyages, home page', 'Azure Voyages, главная страница')} className="shrink-0"><Logo className="max-sm:[&_span]:text-[1.05rem]" /></Link>
          <nav aria-label={t('Main', 'Главное меню')} className="hidden lg:block">
            <ul className="flex gap-7 xl:gap-10">
              {NAV.map((n) => (
                <li key={n.to}>
                  <NavLink to={n.to} className="group relative block py-2 text-[0.9375rem] font-[520]">
                    {({ isActive }) => <>{n.label}<span className={cx('absolute inset-x-0 bottom-1 h-px origin-left bg-current transition-transform duration-500 ease-[var(--ease-out)]', isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100')} /></>}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center gap-0.5 sm:gap-4">
            <LanguageSwitch className={cx('max-[21.9rem]:hidden', open && 'sm:hidden')} />
            <Link to="/voyages" className={cx('btn hidden min-h-11 px-5 py-2.5 sm:inline-flex', t('', 'lg:max-xl:hidden'), light ? 'btn-ghost' : 'btn-line')}>{t('Find a voyage', 'Подобрать круиз')}</Link>
            <button type="button" className="relative -mr-2 grid h-12 w-12 place-items-center lg:hidden" aria-expanded={open} aria-controls="menu" aria-label={open ? t('Close menu', 'Закрыть меню') : t('Open menu', 'Открыть меню')} onClick={() => setOpen(!open)}>
              <span className={cx('absolute h-[1.5px] w-7 bg-current transition-transform duration-500 ease-[var(--ease-inout)]', open ? 'rotate-45' : '-translate-y-[5px]')} />
              <span className={cx('absolute h-[1.5px] w-7 bg-current transition-transform duration-500 ease-[var(--ease-inout)]', open ? '-rotate-45' : 'translate-y-[5px]')} />
            </button>
          </div>
        </div>
      </header>
      <AnimatePresence>{open && <Menu onClose={() => setOpen(false)} />}</AnimatePresence>
    </>
  )
}

function Menu({ onClose }: { onClose: () => void }) {
  const [active, setActive] = useState(NAV[0]!.image)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => lockScroll(), [])
  // The page behind the menu cannot be reached with the keyboard.
  useEffect(() => {
    const behind = document.querySelectorAll('main, footer')
    behind.forEach((e) => e.setAttribute('inert', ''))
    return () => behind.forEach((e) => e.removeAttribute('inert'))
  }, [])
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', key)
    box.current?.querySelector('a')?.focus({ preventScroll: true })
    return () => window.removeEventListener('keydown', key)
  }, [onClose])
  return (
    <motion.div ref={box} id="menu" data-lenis-prevent className="on-dark fixed inset-0 z-[60] overflow-y-auto bg-night text-warm" initial={{ clipPath: 'inset(0% 0% 100% 0%)' }} animate={{ clipPath: 'inset(0% 0% 0% 0%)' }} exit={{ clipPath: 'inset(0% 0% 100% 0%)' }} transition={{ duration: 0.75, ease: EASE }}>
      <div className="absolute inset-y-0 right-0 hidden w-[44%] sm:block">
        <AnimatePresence initial={false}><motion.div key={active} className="absolute inset-0" initial={{ clipPath: 'inset(100% 0% 0% 0%)' }} animate={{ clipPath: 'inset(0% 0% 0% 0%)' }} exit={{ opacity: 0.99 }} transition={{ duration: 0.7, ease: EASE }}><Picture name={active} sizes="44vw" alt="" /></motion.div></AnimatePresence>
        <div className="absolute inset-x-0 top-0 h-44 bg-[linear-gradient(180deg,rgba(7,20,35,.72),rgba(7,20,35,0))]" />
      </div>
      <div className="shell relative flex min-h-full flex-col justify-between gap-10 pt-28 pb-10 sm:max-w-[56%] sm:mx-0">
        <ul>
          {NAV.map((n, i) => (
            <li key={n.to} className="overflow-hidden">
              <motion.div initial={{ y: '105%' }} animate={{ y: 0 }} transition={{ duration: 0.8, delay: 0.22 + i * 0.05, ease: [0.16, 1, 0.3, 1] }}>
                <Link to={n.to} onFocus={() => setActive(n.image)} onPointerEnter={() => setActive(n.image)} className="block py-1.5 font-display text-[clamp(2.4rem,10vw,4.2rem)] leading-[1.12]">{n.label}</Link>
              </motion.div>
            </li>
          ))}
        </ul>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6, duration: 0.5 }} className="space-y-5">
          <LanguageSwitch long className="-mx-1.5 gap-x-4" />
          <Link to="/voyages" className="btn btn-gold w-full xs:w-auto">{t('Find a voyage', 'Подобрать круиз')}</Link>
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-[0.9375rem] text-silver">
            <li><Link className="inline-link" to="/faq">{t('Questions', 'Вопросы')}</Link></li>
            <li><Link className="inline-link" to="/contact">{t('Contact', 'Контакты')}</Link></li>
            <li><a className="inline-link" href={CONTACT.phoneHref}>{CONTACT.phone}</a></li>
          </ul>
        </motion.div>
      </div>
    </motion.div>
  )
}
