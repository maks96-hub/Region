/** Знак: буква N из двух опор, между ними проложен маршрут. Срезы повторяют наклон маршрута. */
export function Mark({ className, trace }: { className?: string; trace?: boolean }) {
  return (
    <svg viewBox="0 0 34 30" className={className} aria-hidden="true" fill="none">
      <path d="M0 0h7.6v30H0z" fill="currentColor" className={trace ? 'mark-a' : undefined} />
      <path d="M26.4 0H34v30h-7.6z" fill="currentColor" className={trace ? 'mark-b' : undefined} />
      <path d="M9.6 0h7.9l6.9 12.6v17.4h-.2L9.6 3.4z" fill="var(--blue)" className={trace ? 'mark-c' : undefined} />
    </svg>
  )
}

export function Logo() {
  return (
    <span className="logo">
      <Mark />
      <span className="logo__name"><b>NEXORA</b><small>Global Logistics</small></span>
    </span>
  )
}
