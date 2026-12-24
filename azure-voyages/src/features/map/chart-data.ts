import { useEffect, useState } from 'react'
import { asset } from '@/lib/asset'

export interface Leg { from: string; to: string; d: string; nm: number }
export interface RouteChart { view: [number, number, number, number]; land: string; legs: Leg[]; ports: Record<string, [number, number]>; seas: [string, number, number][]; nm: number }
export interface WorldChart { land: string; routes: { slug: string; d: string; view: [number, number, number, number] }[] }

const cache = new Map<string, Promise<unknown>>()
function load<T>(name: string): Promise<T> {
  let p = cache.get(name)
  if (!p) {
    p = fetch(asset(`maps/${name}.json`)).then((r) => { if (!r.ok) throw new Error(`Map ${name}: ${r.status}`); return r.json() })
    p.catch(() => cache.delete(name))
    cache.set(name, p)
  }
  return p as Promise<T>
}

function useChart<T>(name: string | null): T | null {
  const [state, setState] = useState<{ name: string; data: T } | null>(null)
  useEffect(() => {
    if (!name) return
    let on = true
    load<T>(name).then((data) => on && setState({ name, data }), () => undefined)
    return () => { on = false }
  }, [name])
  return state && state.name === name ? state.data : null
}
export const useRouteChart = (slug: string | null) => useChart<RouteChart>(slug)
export const useWorldChart = (on: boolean) => useChart<WorldChart>(on ? 'world' : null)

/** The plane used by scripts/build-maps.ts: Mercator, 100 units per degree of longitude. */
export const mapX = (lon: number) => (lon + 180) * 100
export const mapY = (lat: number) => 18000 - (180 / Math.PI) * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 100
const unY = (y: number) => ((2 * Math.atan(Math.exp(((18000 - y) / 100) * (Math.PI / 180))) - Math.PI / 2) * 180) / Math.PI

/** Lines of latitude and longitude around a view, as one path. */
export function graticule([x, y, w, h]: readonly number[]): string {
  const size = Math.max(w!, h!, 200)
  const step = [1, 2, 5, 10, 20].find((s) => size / 100 / s < 9) ?? 30
  const x0 = x! - size * 1.5, x1 = x! + w! + size * 1.5, y0 = y! - size * 0.9, y1 = y! + h! + size * 0.9
  let d = ''
  for (let lon = Math.ceil((x0 / 100 - 180) / step) * step; mapX(lon) < x1; lon += step) d += `M${mapX(lon)} ${Math.round(y0)}V${Math.round(y1)}`
  for (let lat = Math.ceil(unY(y1) / step) * step; lat < 84 && mapY(lat) > y0; lat += step) d += `M${Math.round(x0)} ${Math.round(mapY(lat) * 10) / 10}H${Math.round(x1)}`
  return d
}
