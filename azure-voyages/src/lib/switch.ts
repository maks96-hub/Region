/**
 * Changing the language loads the page again. These few lines carry the place on the page across,
 * and tell the new page that it starts covered by the sheet of water (see PageStage).
 */
export const SWITCH = 'av:language'
const KEY = 'av-language'
const parts = () => [...document.querySelectorAll<HTMLElement>('main section, footer')]

/** Remembers which section is at the top of the screen and how far it has been read. */
export function keepPlace() {
  let part = 0, read = 0
  const all = parts()
  all.forEach((el, i) => { const r = el.getBoundingClientRect(); if (r.top <= 1 && r.height > 0) { part = i; read = Math.min(1, -r.top / r.height) } })
  try { sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), top: window.scrollY < 4, part, read, count: all.length })) } catch { /* Private mode: the page starts at the top. */ }
}

export interface Place { top: boolean; part: number; read: number; count: number }
/** The remembered place, once, and only if the language was changed just now. */
export function takePlace(): Place | null {
  try {
    const kept = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as (Place & { at: number }) | null
    sessionStorage.removeItem(KEY)
    return kept && Date.now() - kept.at < 20000 ? kept : null
  } catch { return null }
}

/** Search results arrive a moment after the page: until then the sections cannot be compared. */
export const sameParts = (p: Place) => parts().length === p.count

export function placeTop(p: Place): number {
  if (p.top) return 0
  const el = parts()[p.part]
  if (!el) return 0
  const r = el.getBoundingClientRect()
  return Math.max(0, r.top + window.scrollY + r.height * p.read)
}
