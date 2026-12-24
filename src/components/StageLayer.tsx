import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { asset } from '../lib/asset'
import { gsap, reducedMotion } from '../lib/gsap'
import { stage } from '../stage/state'
import type { Quality } from '../stage/Stage'

const Stage = lazy(() => import('../stage/Stage'))

/** Если видеокарта отказала, на экране остаётся статичный кадр той же сцены */
class Safe extends Component<{ children: ReactNode; onFail: () => void }, { bad: boolean }> {
  override state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  override componentDidCatch() { this.props.onFail() }
  override render() { return this.state.bad ? null : this.props.children }
}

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
  const [mode, setMode] = useState<Quality | 'off' | null>(null)
  const [active, setActive] = useState(true)
  const [ready, setReady] = useState(false)
  const done = useRef(onSettled)
  done.current = onSettled

  useEffect(() => {
    stage.reducedMotion = reducedMotion()
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    if (!webgl() || conn?.saveData) { setMode('off'); done.current(false); return }
    const small = window.matchMedia('(max-width: 900px), (pointer: coarse)').matches
    setMode(small || (navigator.hardwareConcurrency ?? 8) < 4 ? 'low' : 'high')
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
    // два кадра на компиляцию шейдеров, затем плавно меняем картинку на живую сцену
    window.setTimeout(() => {
      setReady(true)
      done.current(true)
      if (stage.reducedMotion) stage.intro = 1
      else gsap.fromTo(stage, { intro: 0 }, { intro: 1, duration: 3, ease: 'power2.out', delay: 0.15 })
      window.dispatchEvent(new Event('stage:kick'))
    }, 120)
  }, [])

  return (
    <div ref={ref} className={`stage ${ready ? 'is-ready' : ''}`} aria-hidden="true">
      <picture className="stage__poster">
        <source media="(max-width: 760px)" srcSet={asset('hero/poster-mobile.webp')} />
        <img src={asset('hero/poster.webp')} alt="" width={1920} height={1200} fetchPriority="high" />
      </picture>
      {mode && mode !== 'off' && (
        <Safe onFail={() => { setReady(false); done.current(false) }}>
          <Suspense fallback={null}><div className="stage__canvas"><Stage quality={mode} active={active} onReady={onReady} /></div></Suspense>
        </Safe>
      )}
    </div>
  )
}
