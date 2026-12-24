import { cx } from '@/lib/format'

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="20" cy="20" r="18" />
      <path d="M8.8 15.200c3.7-3.2 7.4-3.2 11.2 0s7.5 3.2 11.2 0M7 21c4.3-3.3 8.7-3.3 13 0s8.7 3.3 13 0M8.8 26.800c3.7-3.2 7.4-3.2 11.2 0s7.5 3.2 11.2 0" />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-3', className)}>
      <Mark className="h-8 w-8 shrink-0" />
      <span className="font-display text-[1.3rem] leading-none tracking-[0.13em] uppercase whitespace-nowrap">Azure Voyages</span>
    </span>
  )
}
