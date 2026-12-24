import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { asset } from '../lib/asset'
import { gsap } from '../lib/gsap'
import { stage } from '../stage/state'
import { loadImages, type Images, type Quality } from '../stage/images'
import { Safe } from './Safe'

const load = () => import('../stage/Stage')
const Stage = lazy(load)
const whenIdle = (f: () => void) => { typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(f, { timeout: 500 }) : window.setTimeout(f, 150) }

/** Есть ли у браузера настоящая видеокарта. Без неё 3D рисует процессор, это всегда рывки, поэтому там остаётся статичный кадр */
function webgl() {
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true })
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch { return false }
}

/**
 * Стартовая картинка: точно первый кадр 3D-сцены, снятый для каждой формы экрана.
 * Поэтому, когда сцена готова, картинка сменяется ею без скачка.
 * Число в имени файла = ширина / высота × 100; первое число здесь = до какой формы экрана его берём.
 */
const starts: [number, string][] = [[51, '046'], [65, '056'], [86, '075'], [115, '100'], [148, '137'], [169, '160'], [194, '180'], [228, '210']]

export function StageLayer({ onSettled }: { onSettled: (live: boolean) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [mode, setMode] = useState<{ quality: Quality; images: Promise<Images> } | null>(null)
  const [active, setActive] = useState(true)
  const [ready, setReady] = useState(false)
  const [run, setRun] = useState(0)
  const [still, setStill] = useState(false)
  const done = useRef(onSettled)
  done.current = onSettled

  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    if (conn?.saveData) { done.current(false); return }
    const small = window.matchMedia('(max-width: 900px), (pointer: coarse)').matches
    const quality = small || (navigator.hardwareConcurrency ?? 8) < 4 ? 'low' : 'high'
    /* файлы качаем сразу, а собирать 3D начинаем, когда страница уже показала текст и отвечает на касания */
    if (!('WebGL2RenderingContext' in window)) { setStill(true); done.current(false); return }
    const images = loadImages(quality)
    images.catch(() => {/* сеть подвела: сцена сама перейдёт на картинку */})
    load().catch(() => {/* то же самое */})
    let gone = false
    whenIdle(() => {
      if (gone) return
      if (!webgl()) { setStill(true); done.current(false); return }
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
      gsap.fromTo(stage, { intro: 0 }, { intro: 1, duration: 3, ease: 'power2.out', delay: 0.3 })
    }, 40)
  }, [])

  const onFail = useCallback(() => { setReady(false); setMode(null); setStill(true); done.current(false) }, [])

  /* телефон может забрать видеопамять, пока вкладка свёрнута: показываем картинку и собираем сцену заново */
  const onLost = useCallback(() => { setReady(false); setRun((n) => n + 1) }, [])
  useEffect(() => { if (run > 2) onFail() }, [run, onFail])

  return (
    <div ref={ref} className={`stage ${ready ? 'is-ready' : ''}`} aria-hidden="true">
      <div className="stage__scene">
        <picture className="stage__poster">
          {starts.map(([to, name]) => <source key={name} media={`(max-aspect-ratio: ${to}/100)`} srcSet={asset(`hero/start-${name}.webp`)} />)}
          <img src={asset('hero/start-250.webp')} alt="" width={2500} height={1000} fetchPriority="high" />
        </picture>
        {/* 3D на этом устройстве не будет: поверх первого кадра проявляется законченный, с маршрутами */}
        {still && (
          <picture className="stage__still">
            <source media="(max-aspect-ratio: 65/100)" srcSet={asset('hero/poster-mobile.webp')} />
            <source media="(max-aspect-ratio: 115/100)" srcSet={asset('hero/poster-tablet.webp')} />
            <img src={asset('hero/poster.webp')} alt="" width={1920} height={1200} onLoad={(e) => e.currentTarget.classList.add('is-in')} />
          </picture>
        )}
        {mode && (
          <Safe onFail={onFail}>
            <Suspense fallback={null}><div className="stage__canvas"><Stage key={run} {...mode} active={active} onReady={onReady} onFail={onFail} onLost={onLost} /></div></Suspense>
          </Safe>
        )}
      </div>
    </div>
  )
}
