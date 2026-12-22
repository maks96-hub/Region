import { useEffect, useRef, type ReactNode } from 'react'

/** Окно поверх страницы. Обычный <dialog>: фокус и клавиша Esc работают сами */
export function Sheet({ open, onClose, label, className, children }: { open: boolean; onClose: () => void; label: string; className: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog
      ref={ref} className={className} aria-label={label}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onClose={() => open && onClose()}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      {children}
    </dialog>
  )
}
