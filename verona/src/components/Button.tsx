import { useRef, type ReactNode, type MouseEvent } from 'react'
import { gsap } from '../lib/gsap'
import { isFinePointer, prefersReduced } from '../lib/env'
import { TransitionLink } from './Transition'

type Tone = 'line' | 'solid' | 'dark' | 'darksolid'
type Props = {
  children: string
  tone?: Tone
  to?: string
  href?: string
  onClick?: (e: MouseEvent) => void
  type?: 'button' | 'submit'
  disabled?: boolean
  className?: string
  icon?: ReactNode
  external?: boolean
}
const toneClass: Record<Tone, string> = { line: '', solid: 'btn-solid', dark: 'btn-dark', darksolid: 'btn-darksolid' }

/** Кнопка с заливкой снизу, перелистыванием подписи и лёгким притяжением к курсору. */
export function Button({ children, tone = 'line', to, href, onClick, type = 'button', disabled, className = '', icon, external }: Props) {
  const ref = useRef<HTMLElement | null>(null)
  const cls = `btn ${toneClass[tone]} ${className}`

  const move = (e: MouseEvent) => {
    const el = ref.current
    if (!el || !isFinePointer() || prefersReduced()) return
    const r = el.getBoundingClientRect()
    gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.16, y: (e.clientY - r.top - r.height / 2) * 0.24, duration: 0.5, ease: 'power3.out' })
  }
  const leave = () => ref.current && gsap.to(ref.current, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.5)' })

  const inner = (
    <>
      <span className="btn-t">
        <span>{children}</span>
        <span aria-hidden="true">{children}</span>
      </span>
      {icon}
    </>
  )
  const common = { className: cls, onMouseMove: move, onMouseLeave: leave, onClick }
  if (to) return <TransitionLink to={to} {...common} innerRef={(n) => { ref.current = n }}>{inner}</TransitionLink>
  if (href)
    return (
      <a href={href} {...common} ref={(n) => { ref.current = n }} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>
        {inner}
      </a>
    )
  return <button type={type} disabled={disabled} {...common} ref={(n) => { ref.current = n }}>{inner}</button>
}
