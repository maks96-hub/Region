import { WORDMARK } from '../assets/wordmark'

export function Wordmark({ className = '', title }: { className?: string; title?: string }) {
  const { width, top, cap, letters } = WORDMARK
  return (
    <svg
      viewBox={`-0.5 ${top - 1} ${width + 1} ${cap - top + 2}`}
      className={className}
      fill="currentColor"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {letters.map((l, i) => (
        <path key={i} d={l.d} data-letter />
      ))}
    </svg>
  )
}
