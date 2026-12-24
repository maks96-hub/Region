import { createContext, useCallback, useContext, useEffect, useMemo, useRef, type AnchorHTMLAttributes, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { gsap, reducedMotion, ScrollTrigger } from '../lib/gsap'
import { scrollToId, scrollTop } from '../lib/scroll'
import { Mark } from './Logo'

type Go = (to: string) => void
const GoContext = createContext<Go>(() => {})
export const useGo = () => useContext(GoContext)

/** Ссылка внутри сайта. Обычный <a href>, поэтому работает и без JavaScript, и открывается в новой вкладке. */
export function A({ to, onClick, ...rest }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const go = useGo()
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  return (
    <a
      href={base.startsWith('.') ? to : base + to}
      onClick={(e) => {
        onClick?.(e)
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return
        e.preventDefault()
        go(to)
      }}
      {...rest}
    />
  )
}

export function TransitionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const { pathname, hash } = useLocation()
  const box = useRef<HTMLDivElement>(null)
  const pending = useRef<{ hash: string } | null>(null)
  const first = useRef(true)

  const go = useCallback<Go>((to) => {
    const [path = '/', anchor = ''] = to.split('#')
    if ((path || '/') === pathname) {
      if (anchor) scrollToId(anchor)
      else scrollToId('main')
      return
    }
    /* форма заявки есть и на внутренних страницах: за ней не нужно уходить на главную */
    if (anchor === 'contact' && document.getElementById(anchor)) { scrollToId(anchor); return }
    if (pending.current) return
    pending.current = { hash: anchor }
    if (reducedMotion() || !box.current) { navigate(to); return }
    const b = box.current, q = gsap.utils.selector(b)
    b.classList.add('is-busy')
    gsap.timeline({ onComplete: () => navigate(to) })
      .set(q('.curtain__plane'), { clipPath: 'inset(100% 0% 0% 0%)' })
      .set(q('.curtain__in'), { autoAlpha: 0, y: 24 })
      .set(q('i'), { scaleX: 0, transformOrigin: '0 50%' })
      .to(q('.curtain__plane'), { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.65, ease: 'io' })
      .to(q('.curtain__in'), { autoAlpha: 1, y: 0, duration: 0.45 }, 0.32)
      .to(q('i'), { scaleX: 1, duration: 0.5, ease: 'io' }, 0.42)
  }, [navigate, pathname])

  /* страница сменилась: ставим прокрутку и открываем плоскость */
  useEffect(() => {
    if (first.current) {
      first.current = false
      if (hash) requestAnimationFrame(() => requestAnimationFrame(() => scrollToId(hash.slice(1), true)))
      return
    }
    const target = pending.current?.hash ?? hash.slice(1)
    const viaLink = !!pending.current
    const settle = () => {
      if (target) scrollToId(target, true)
      else if (viaLink) scrollTop()
      ScrollTrigger.refresh()
    }
    settle()
    const id = window.setTimeout(() => {
      settle()
      document.getElementById('main')?.focus({ preventScroll: true })
      pending.current = null
      const b = box.current
      if (!b?.classList.contains('is-busy')) return
      const q = gsap.utils.selector(b)
      gsap.timeline({ onComplete: () => b.classList.remove('is-busy') })
        .to(q('.curtain__in'), { autoAlpha: 0, y: -24, duration: 0.35, ease: 'power2.in' })
        .to(q('.curtain__plane'), { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.75, ease: 'io' }, 0.16)
    }, 140)
    return () => window.clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  const value = useMemo(() => go, [go])
  return (
    <GoContext.Provider value={value}>
      {children}
      <div ref={box} className="curtain" aria-hidden="true">
        <div className="curtain__plane" />
        <div className="curtain__in"><Mark /><div className="curtain__track"><i /></div></div>
      </div>
    </GoContext.Provider>
  )
}
