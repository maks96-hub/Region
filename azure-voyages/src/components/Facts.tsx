import type { ReactNode } from 'react'
import { cx } from '@/lib/format'

/** Two-column list of labelled facts, used on every detail page. */
export function Facts({ items, className, wide }: { items: [string, ReactNode][]; className?: string; wide?: boolean }) {
  return (
    <dl className={cx('num', className)}>
      {items.map(([k, v]) => <div key={k} className={cx('hair grid gap-x-4 border-t py-3.5 last:border-b', wide ? 'sm:grid-cols-[13rem_1fr]' : 'grid-cols-[8.5rem_1fr]')}><dt className="opacity-70">{k}</dt><dd>{v}</dd></div>)}
    </dl>
  )
}
