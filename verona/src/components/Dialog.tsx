import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useScroll } from '../lib/smooth'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Поведение модального окна: блокировка прокрутки, Escape, ловушка фокуса и возврат фокуса. */
export function useDialog(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  const { lock, unlock } = useScroll()
  const cb = useRef(close)
  cb.current = close

  useEffect(() => {
    if (!open) return
    const before = document.activeElement as HTMLElement | null
    lock()
    const t = window.setTimeout(() => (ref.current?.querySelector<HTMLElement>('[data-autofocus]') ?? ref.current)?.focus({ preventScroll: true }), 60)
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        cb.current()
      }
      if (e.key !== 'Tab' || !ref.current) return
      const items = [...ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null)
      if (!items.length) return
      const a = items[0]
      const z = items[items.length - 1]
      if (e.shiftKey && (document.activeElement === a || document.activeElement === ref.current)) { e.preventDefault(); z.focus() }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() }
    }
    document.addEventListener('keydown', key)
    return () => {
      window.clearTimeout(t)
      document.removeEventListener('keydown', key)
      unlock()
      before?.focus?.({ preventScroll: true })
    }
  }, [open, lock, unlock])

  return ref
}

export const Portal = ({ children }: { children: ReactNode }) => createPortal(children, document.body)

export function CloseButton({ onClick, className = '', label = 'Close' }: { onClick: () => void; className?: string; label?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className={`group grid size-12 place-items-center ${className}`}>
      <svg viewBox="0 0 24 24" className="size-6 transition-transform duration-500 ease-out-soft group-hover:rotate-90" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
        <path d="M3 3l18 18M21 3L3 21" />
      </svg>
    </button>
  )
}
export function Arrow({ dir = 'right', className = 'size-5' }: { dir?: 'left' | 'right' | 'down' | 'out'; className?: string }) {
  const r = { right: 0, left: 180, down: 90, out: -45 }[dir]
  return (
    <svg viewBox="0 0 24 24" className={className} style={{ rotate: `${r}deg` }} fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
      <path d="M2 12h19M14.5 5.5L21 12l-6.5 6.5" />
    </svg>
  )
}
