import { useEffect, useRef, useState } from 'react'
import { reducedMotion } from '@/lib/motion'

type Net = Navigator & { connection?: { saveData?: boolean } }

/** Shared behaviour of the full-screen films: no film with reduced motion or data saver, and no decoding out of sight.
 * Pass false until the video element is on the page. */
export function useFilm(mounted = true) {
  const video = useRef<HTMLVideoElement>(null)
  const [portrait] = useState(() => window.innerHeight > window.innerWidth)
  const [film] = useState(() => !reducedMotion() && !(navigator as Net).connection?.saveData)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    const v = video.current
    if (!v) return
    const o = new IntersectionObserver(([e]) => { if (e!.isIntersecting && !paused) void v.play().catch(() => undefined); else v.pause() }, { threshold: 0.05 })
    o.observe(v)
    return () => o.disconnect()
  }, [paused, mounted])
  return { video, portrait, film, paused, setPaused }
}
