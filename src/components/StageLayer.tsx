import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { asset } from '../lib/asset'
import { gsap, reducedMotion } from '../lib/gsap'
import { stage } from '../stage/state'
import { loadImages, type Images, type Quality } from '../stage/images'
import { Safe } from './Safe'

const Stage = lazy(() => import('../stage/Stage'))
const whenIdle = (f: () => void) => { typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(f, { timeout: 500 }) : window.setTimeout(f, 150) }

function webgl() {
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch { return false }
}

export function StageLayer({ onSettled }: { onSettled: (live: boolean) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [mode, setMode] = useState<{ quality: Quality; images: Promise<Images> } | null>(null)
  const [active, setActive] = useState(true)
  const [ready, setReady] = useState(false)
  const done = useRef(onSettled)
  done.current = onSettled

  useEffect(() => {
    stage.reducedMotion = reducedMotion()
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    if (!webgl() || conn?.saveData) { done.current(false); return }
    const small = window.matchMedia('(max-width: 900px), (pointer: coarse)').matches
    const quality = small || (navigator.hardwareConcurrency ?? 8) < 4 ? 'low' : 'high'
    /* сначала страница показывает текст и начинает отвечать на касания, потом берётся за 3D */
    let gone = false
    whenIdle(() => {
      if (gone) return
      const images = loadImages(quality)
      images.catch(() => {/* сеть подвела: на экране остаётся статичный кадр */})
      setMode({ quality, images })
    })
    return () => { gone = true }
  }, [])

  /* сцена рисуется, только пока её видно */
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setActive(!!e?.isIntersecting), { rootMargin: '80px' })
    io.observe(el)
    const vis = () => setActive(!document.hidden && el.getBoundingClientRect().bottom > -80)
    document.addEventListener('visibilitychange', vis)
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', vis) }
  }, [])

  const onReady = useCallback(() => {
    // первый кадр уже нарисован: плавно меняем картинку на живую сцену
    window.setTimeout(() => {
      setReady(true)
      done.current(true)
      if (stage.reducedMotion) stage.intro = 1
      else gsap.fromTo(stage, { intro: 0 }, { intro: 1, duration: 3, ease: 'power2.out', delay: 0.15 })
      window.dispatchEvent(new Event('stage:kick'))
    }, 40)
  }, [])

  const onFail = useCallback(() => { setReady(false); done.current(false) }, [])

  return (
    <div ref={ref} className={`stage ${ready ? 'is-ready' : ''}`} aria-hidden="true">
      <picture className="stage__poster">
        <source media="(max-width: 760px)" srcSet={asset('hero/poster-mobile.webp')} />
        <img src={asset('hero/poster.webp')} alt="" width={1920} height={1200} fetchPriority="high" />
      </picture>
      {mode && (
        <Safe onFail={onFail}>
          <Suspense fallback={null}><div className="stage__canvas"><Stage {...mode} active={active} onReady={onReady} onFail={onFail} /></div></Suspense>
        </Safe>
      )}
    </div>
  )
}
