import { useLayoutEffect, useSyncExternalStore } from 'react'

/** Tone of the area behind the header at the top of a page: dark photographs need light text. */
export type Tone = 'dark' | 'light'
let tone: Tone = 'dark'
const listeners = new Set<() => void>()

export function usePageTone(next: Tone) {
  useLayoutEffect(() => { tone = next; listeners.forEach((l) => l()) }, [next])
}
export const useTone = () => useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb) }, () => tone)
