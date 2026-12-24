import { createElement, useEffect, useRef, type ButtonHTMLAttributes, type CSSProperties, type ElementType, type ReactNode } from 'react'
import { photos, type PhotoName } from '../data/photos'
import { asset } from '../lib/asset'
import { gsap, reducedMotion, SplitText } from '../lib/gsap'
import { useMagnetic, useScene } from '../lib/hooks'
import { later } from '../lib/later'
import { A } from './Router'

export const Arrow = () => (
  <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M1 9h15M10 3l6 6-6 6" /></svg>
)

interface BtnProps { children: ReactNode; variant?: 'primary' | 'ghost' | 'light'; small?: boolean; className?: string }
const face = (children: ReactNode) => (
  <><span className="btn__label">{children}</span><span className="btn__cell"><Arrow /><Arrow /></span></>
)
const cls = ({ variant, small, className }: Omit<BtnProps, 'children'>) =>
  ['btn', variant && variant !== 'primary' && `btn--${variant}`, small && 'btn--sm', className].filter(Boolean).join(' ')

export function ButtonLink({ to, children, ...p }: BtnProps & { to: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useMagnetic(ref)
  return <span ref={ref} style={{ display: 'inline-flex' }}><A to={to} className={cls(p)}>{face(children)}</A></span>
}

export function Button({ children, variant, small, className, ...rest }: BtnProps & ButtonHTMLAttributes<HTMLButtonElement>) {
  const ref = useRef<HTMLSpanElement>(null)
  useMagnetic(ref)
  return <span ref={ref} style={{ display: 'inline-flex' }}><button className={cls({ variant, small, className })} {...rest}>{face(children)}</button></span>
}

export function TextLink({ to, children }: { to: string; children: ReactNode }) {
  return <A to={to} className="link"><span className="link__text">{children}</span><Arrow /></A>
}

/** Заголовок, строки которого поднимаются из-под маски, когда доходят до экрана */
export function Split({ as = 'h2', className, children, id, delay = 0, start = 'top 86%' }: { as?: ElementType; className?: string; children: ReactNode; id?: string; delay?: number; start?: string }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || reducedMotion()) { el?.setAttribute('data-ready', ''); return }
    let split: SplitText | undefined
    let dead = false
    let played = false
    let cancel = () => {}
    document.fonts.ready.then(() => { if (!dead) cancel = later(el, () => {
      split = SplitText.create(el, {
        type: 'lines', mask: 'lines', linesClass: 'split-line', autoSplit: true, aria: 'none',
        onSplit(self) {
          el.setAttribute('data-ready', '')
          if (played) return
          return gsap.from(self.lines, {
            yPercent: 112, duration: 1.15, stagger: 0.09, delay, ease: 'out',
            scrollTrigger: { trigger: el, start },
            onStart: () => { played = true },
          })
        },
      })
    }) })
    return () => { dead = true; cancel(); split?.revert() }
  }, [delay, start])
  return createElement(as, { ref, className, id, 'data-split': '' }, children)
}

interface PhotoProps {
  name: PhotoName
  alt: string
  sizes?: string
  className?: string
  style?: CSSProperties
  eager?: boolean
  /** Откуда открывается маска */
  from?: 'up' | 'left' | 'right' | 'none'
  /** Сила параллакса внутри рамки, % */
  drift?: number
  position?: string
  children?: ReactNode
}

/** Отдельный слой видеокарты картинка занимает, только пока она на экране: иначе телефону не хватает памяти */
export const layer = (el: HTMLElement) => (s: { isActive: boolean }) => { el.style.willChange = s.isActive ? 'transform' : '' }

const closed = { up: 'inset(100% 0% 0% 0%)', left: 'inset(0% 100% 0% 0%)', right: 'inset(0% 0% 0% 100%)' }

export function Photo({ name, alt, sizes = '100vw', className, style, eager, from = 'up', drift = 7, position, children }: PhotoProps) {
  const ref = useRef<HTMLDivElement>(null)
  useScene(ref, (root) => {
    const img = root.querySelector('img')!
    if (from !== 'none') {
      gsap.fromTo(root, { clipPath: closed[from] }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'io', scrollTrigger: { trigger: root.parentElement, start: 'top 78%' } })
    }
    if (drift) gsap.fromTo(img, { yPercent: -drift / 2, scale: 1 + drift / 100 }, { yPercent: drift / 2, scale: 1 + drift / 100, ease: 'none', scrollTrigger: { trigger: root, start: 'top bottom', end: 'bottom top', scrub: true, onToggle: layer(img) } })
  }, [name, from, drift])
  const ratio = photos[name]
  const big = ratio < 1 ? 1600 : 2200
  return (
    <div ref={ref} className={`photo ${className ?? ''}`} style={style}>
      <div className="photo__inner">
        <img
          src={asset(`photos/${name}-1280.webp`)}
          srcSet={`${asset(`photos/${name}-720.webp`)} 720w, ${asset(`photos/${name}-1280.webp`)} 1280w, ${asset(`photos/${name}-2200.webp`)} ${big}w`}
          sizes={sizes} width={1280} height={Math.round(1280 / ratio)} alt={alt}
          loading={eager ? 'eager' : 'lazy'} decoding="async" fetchPriority={eager ? 'high' : undefined}
          style={{ objectPosition: position }}
        />
      </div>
      {children}
    </div>
  )
}

/** Число, которое один раз дорастает до значения */
export function Counter({ value, suffix = '' }: { value: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const fmt = (n: number) => Math.round(n).toLocaleString('en-US')
  useScene(ref, (el) => {
    const o = { n: 0 }
    const out = el.querySelector('i')!
    gsap.to(o, { n: value, duration: 1.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' }, onUpdate: () => { out.textContent = fmt(o.n) } })
  }, [value])
  return <span ref={ref} className="num"><span className="sr-only">{fmt(value)}{suffix}</span><span aria-hidden="true"><i style={{ fontStyle: 'normal' }}>{fmt(value)}</i>{suffix}</span></span>
}

/** Подпись у курсора над элементами с data-cursor="текст" */
export function CursorLabel() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || !window.matchMedia('(hover: hover) and (pointer: fine)').matches || reducedMotion()) return
    const x = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3' }), y = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3' })
    const move = (e: PointerEvent) => {
      x(e.clientX); y(e.clientY)
      const host = (e.target as Element | null)?.closest?.('[data-cursor]') as HTMLElement | null
      el.classList.toggle('is-on', !!host)
      if (host) el.firstElementChild!.textContent = host.dataset.cursor!
    }
    const off = () => el.classList.remove('is-on')
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('scroll', off, { passive: true })
    document.documentElement.addEventListener('pointerleave', off)
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('scroll', off); document.documentElement.removeEventListener('pointerleave', off) }
  }, [])
  return <div ref={ref} className="cursor" aria-hidden="true"><span /></div>
}
