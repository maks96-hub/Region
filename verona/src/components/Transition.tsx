import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from 'react'
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { gsap, ScrollTrigger } from '../lib/gsap'
import { useScroll } from '../lib/smooth'
import { prefersReduced } from '../lib/env'
import { Wordmark } from './Wordmark'

type Go = (to: string) => void
const Ctx = createContext<Go>(() => {})
export const useGo = () => useContext(Ctx)

/** Переход между страницами: тёмная шторка поднимается, меняется страница, шторка уходит вверх. */
export function TransitionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const loc = useLocation()
  const navType = useNavigationType()
  const { scrollTo, lock, unlock } = useScroll()
  const curtain = useRef<HTMLDivElement>(null)
  const busy = useRef(false)
  const pending = useRef<string | null>(null)
  const first = useRef(true)
  /** Где остановились на каждой странице: «Назад» возвращает на то же место. */
  const places = useRef(new Map<string, number>())
  const here = useRef(loc.key)
  useEffect(() => {
    const save = () => { places.current.set(here.current, window.scrollY) }
    window.addEventListener('scroll', save, { passive: true })
    return () => window.removeEventListener('scroll', save)
  }, [])

  const go = useCallback<Go>(
    (to) => {
      const url = new URL(to, window.location.origin)
      if (busy.current) return
      if (url.pathname === window.location.pathname) {
        if (url.search !== window.location.search) navigate(to)
        if (url.hash) scrollTo(url.hash)
        else scrollTo(0)
        return
      }
      if (prefersReduced()) {
        pending.current = url.hash || 'top'
        navigate(to)
        return
      }
      busy.current = true
      lock()
      const el = curtain.current!
      gsap
        .timeline()
        .set(el, { display: 'grid', clipPath: 'inset(100% 0% 0% 0%)' })
        .set(el.querySelectorAll('[data-letter]'), { y: 140 })
        .to(el, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.75, ease: 'power4.inOut' })
        .to(el.querySelectorAll('[data-letter]'), { y: 0, duration: 0.6, ease: 'power4.out', stagger: 0.03 }, '-=0.3')
        .add(() => {
          pending.current = url.hash || 'top'
          navigate(to)
        })
    },
    [navigate, scrollTo, lock],
  )

  useLayoutEffect(() => { here.current = loc.key }, [loc.key])
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (navType === 'POP' && !pending.current) {
      const y = places.current.get(loc.key) ?? 0
      const id = window.setTimeout(() => {
        ScrollTrigger.refresh()
        scrollTo(y, { immediate: true })
      }, 60)
      return () => window.clearTimeout(id)
    }
    const target = pending.current
    if (!target) return
    pending.current = null
    window.scrollTo(0, 0)
    // даём новой странице отрисоваться под шторкой
    const id = window.setTimeout(() => {
      ScrollTrigger.refresh()
      unlock()
      scrollTo(target === 'top' ? 0 : target, { immediate: true })
      busy.current = false
      const el = curtain.current!
      if (getComputedStyle(el).display === 'none') return
      gsap.to(el.querySelectorAll('[data-letter]'), { y: -140, duration: 0.5, ease: 'power3.in', stagger: 0.02 })
      gsap.to(el, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.85, delay: 0.25, ease: 'power4.inOut', onComplete: () => void gsap.set(el, { display: 'none' }) })
    }, 180)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loc.pathname, navType, scrollTo, unlock])

  // прямой заход по ссылке с якорем
  useEffect(() => {
    if (window.location.hash) {
      const h = window.location.hash
      const id = window.setTimeout(() => document.querySelector(h) && scrollTo(h, { immediate: true }), 400)
      return () => window.clearTimeout(id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <Ctx.Provider value={go}>
      {children}
      <div ref={curtain} aria-hidden="true" className="fixed inset-0 z-[120] hidden place-items-center bg-umber text-brass">
        <Wordmark className="w-[min(46vw,300px)] overflow-hidden" />
      </div>
    </Ctx.Provider>
  )
}

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { to: string; innerRef?: (n: HTMLAnchorElement | null) => void }

export function TransitionLink({ to, onClick, innerRef, children, ...rest }: LinkProps) {
  const go = useGo()
  const loc = useLocation()
  const click = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e)
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    e.preventDefault()
    go(to)
  }
  const current = !to.includes('#') && loc.pathname === to
  return (
    <a href={to} onClick={click} ref={innerRef} aria-current={current ? 'page' : undefined} {...rest}>
      {children}
    </a>
  )
}
