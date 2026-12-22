import { useEffect, useRef } from 'react'
import { startSky } from '../lib/sky'

/** Живой фон под всей страницей. Блок включает его атрибутом data-scene */
export function Sky() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => startSky(ref.current!), [])
  return <canvas className="sky" ref={ref} aria-hidden />
}
