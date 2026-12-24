import { useSyncExternalStore } from 'react'

/**
 * Graphics modes
 *  full   planar reflections, shadows, clouds, high-detail model
 *  light  same scene with a reduced model, no reflections or shadows
 *  still  pre-rendered pictures instead of WebGL
 */
export type Graphics = 'full' | 'light' | 'still'

const KEY = 'azure-graphics'
const stored = () => { try { return localStorage.getItem(KEY) } catch { return null } }
const listeners = new Set<() => void>()

function forced(): Graphics | null {
  const v = new URLSearchParams(window.location.search).get('gfx')
  return v === 'full' || v === 'light' || v === 'still' ? v : null
}

function rendererName(): string | null {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false })
    if (!gl) return null
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return name
  } catch {
    return null
  }
}

export function detectGraphics(): Graphics {
  const name = rendererName()
  if (!name) return 'still'
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'still'
  if (/swiftshader|llvmpipe|basic render|software/i.test(name)) return 'still'
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  if (nav.connection?.saveData) return 'still'
  const small = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 900
  const weak = (nav.deviceMemory ?? 8) <= 4 || (nav.hardwareConcurrency ?? 8) <= 4
  return small || weak ? 'light' : 'full'
}

let current: Graphics | null = null

export function getGraphics(): Graphics {
  if (current) return current
  const f = forced()
  if (f) return (current = f)
  const saved = stored()
  if (saved === 'full' || saved === 'light' || saved === 'still') return (current = saved)
  return (current = detectGraphics())
}

/** True when the visitor picked a mode in the footer (or in the address): it is never lowered automatically. */
export const isGraphicsChosen = () => forced() !== null || stored() !== null

export function setGraphics(next: Graphics, remember = true) {
  current = next
  if (remember) try { localStorage.setItem(KEY, next) } catch { /* storage is blocked: the choice lasts until the page is closed */ }
  listeners.forEach((l) => l())
}

export function useGraphics(): Graphics {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    getGraphics,
    () => 'still' as Graphics,
  )
}
