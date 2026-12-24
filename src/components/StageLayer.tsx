import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { asset } from '../lib/asset'
import { scenes, widest } from '../stage/scenes'
import { stage } from '../stage/state'
import { loadImages, type Images, type Quality } from '../stage/images'
import { preludeBegan, sceneName, startPrelude, type Prelude } from '../stage/prelude'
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

export function StageLayer({ onSettled }: { onSettled: (live: boolean) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [mode, setMode] = useState<{ quality: Quality; images: Promise<Images> } | null>(null)
  const [active, setActive] = useState(true)
  const [ready, setReady] = useState(false)
  const [run, setRun] = useState(0)
  const canvas = useRef<HTMLCanvasElement>(null)
  const prelude = useRef<Prelude | null>(null)
  /* новый номер = первый кадр начинается заново: повернули телефон или 3D-сцена собирается ещё раз */
  const [take, setTake] = useState(0)
  const done = useRef(onSettled)
  done.current = onSettled

  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    if (conn?.saveData) { done.current(false); return }
    const small = window.matchMedia('(max-width: 900px), (pointer: coarse)').matches
    const quality = small || (navigator.hardwareConcurrency ?? 8) < 4 ? 'low' : 'high'
    /* файлы качаем сразу, а собирать 3D начинаем, когда страница уже показала текст и отвечает на касания */
    if (!('WebGL2RenderingContext' in window)) { done.current(false); return }
    const images = loadImages(quality)
    images.catch(() => {/* сеть подвела: сцена сама перейдёт на картинку */})
    load().catch(() => {/* то же самое */})
    let gone = false
    whenIdle(() => {
      if (gone) return
      if (!webgl()) { done.current(false); return }
      setMode({ quality, images })
    })
    return () => { gone = true }
  }, [])

  /* сцена рисуется, только пока её видно */
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver((all) => setActive(!!all.at(-1)?.isIntersecting), { rootMargin: '80px' })
    io.observe(el)
    const vis = () => setActive(!document.hidden && el.getBoundingClientRect().bottom > -80)
    document.addEventListener('visibilitychange', vis)
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', vis) }
  }, [])

  /* на готовой странице первый кадр уже идёт: его запустил код внутри HTML, и здесь мы только берём управление */
  useEffect(() => {
    const el = canvas.current
    if (!el || ready) return
    const live = prelude.current = startPrelude(el)
    stage.hush = (on) => live?.hold(on)
    const sync = window.setInterval(() => { stage.began = preludeBegan(el); if (stage.began) window.clearInterval(sync) }, 60)
    const turned = () => { if (live && sceneName(el) !== live.name) setTake((n) => n + 1) }
    window.addEventListener('resize', turned)
    return () => {
      window.clearInterval(sync)
      window.removeEventListener('resize', turned)
      /* 3D проявляется поверх полсекунды, и только потом первый кадр останавливается */
      window.setTimeout(() => live?.stop(), 650)
    }
  }, [take, ready])
  useEffect(() => { prelude.current?.hold(!active) }, [active, take])
  useEffect(() => () => { stage.shown = false; stage.began = 0 }, [])

  const onReady = useCallback(() => {
    // 3D уже нарисовано за первым кадром: плавно проявляем
    window.setTimeout(() => {
      stage.shown = true
      setReady(true)
      done.current(true)
    }, 40)
  }, [])

  /* 3D пропало уже после показа: возвращаем живой первый кадр. Если его ещё не сменяли, он просто продолжает идти */
  const back = useCallback(() => {
    if (stage.shown) { stage.shown = false; stage.began = 0; setTake((n) => n + 1) }
    setReady(false)
  }, [])
  const onFail = useCallback(() => { back(); setMode(null); done.current(false) }, [back])

  /* телефон может забрать видеопамять, пока вкладка свёрнута: показываем картинку и собираем сцену заново */
  const onLost = useCallback(() => { back(); setRun((n) => n + 1) }, [back])
  useEffect(() => { if (run > 2) onFail() }, [run, onFail])

  return (
    <div ref={ref} className={`stage ${ready ? 'is-ready' : ''}`} aria-hidden="true">
      <div className="stage__scene">
        {/* первый кадр: точная копия 3D-сцены со всем светом. Он виден сразу, prelude.ts тут же оживляет на нём воду и огни, а готовое 3D сменяет его без скачка */}
        <picture className="stage__poster">
          {scenes.map(([to, name]) => <source key={name} media={`(max-aspect-ratio: ${to * 10}/1000)`} srcSet={asset(`hero/scene-${name}.webp`)} />)}
          <img src={asset(`hero/scene-${widest}.webp`)} alt="" width={2500} height={1000} fetchPriority="high" />
        </picture>
        <canvas key={take} ref={canvas} className="stage__prelude" />
        {mode && (
          <Safe onFail={onFail}>
            <Suspense fallback={null}><div className="stage__canvas"><Stage key={run} {...mode} active={active} onReady={onReady} onFail={onFail} onLost={onLost} /></div></Suspense>
          </Safe>
        )}
      </div>
    </div>
  )
}
