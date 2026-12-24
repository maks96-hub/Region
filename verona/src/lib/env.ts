import { useSyncExternalStore } from 'react'

const mq = (q: string) => (typeof window === 'undefined' ? null : window.matchMedia(q))

export const prefersReduced = () => mq('(prefers-reduced-motion: reduce)')?.matches ?? false
export const isFinePointer = () => mq('(hover: hover) and (pointer: fine)')?.matches ?? false

export function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)')
export const useDesktop = () => useMedia('(min-width: 1024px)')
