import { animate } from 'animejs'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { Cut } from '../components/Cut'
import { Icon } from '../components/Icon'
import { TempSlider } from '../components/TempSlider'
import { WeatherPicker } from '../components/WeatherPicker'
import { bySlug, fits, img, items, looks } from '../data/catalog'
import { plural, rub } from '../lib/format'
import { hasWebGL, openItem, reduced, useInView } from '../lib/motion'
import { useStore } from '../lib/store'
import { clamp, deg, lookIndex, tempAt, thickness } from '../lib/temp'
import type { RingInput } from '../three/HeroScene'

const HeroScene = lazy(() => import('../three/HeroScene'))

export function Hero() {
  const temp = useStore((s) => s.temp)
  const setTemp = useStore((s) => s.setTemp)
  const setOnly = useStore((s) => s.setOnly)
  const setCat = useStore((s) => s.setCat)
  const [ref, view] = useInView<HTMLElement>()
  const calm = useMemo(reduced, [])
  const webgl = useMemo(hasWebGL, [])
  const [shown, setShown] = useState(false)
  const input = useRef<RingInput>({ temp, vel: 0, px: 0, py: 0, top: 84, bottom: 560 })
  const foot = useRef<HTMLDivElement>(null)
  const mark = useRef<HTMLParagraphElement>(null)
  const dial = useRef<HTMLDivElement>(null)
  const ready = useRef(false)
  const tween = useRef<{ pause: () => void } | null>(null)
  const touched = useRef(false)
  const drag = useRef<{ x: number; index: number; moved: boolean } | null>(null)

  input.current.temp = temp

  const glide = useCallback(
    (to: number, duration = 900) => {
      tween.current?.pause()
      if (calm) return setTemp(to)
      const o = { t: useStore.getState().temp }
      tween.current = animate(o, { t: to, duration, ease: 'outExpo', onUpdate: () => setTemp(o.t) })
    },
    [calm, setTemp],
  )

  // Первый показ: погода «падает» от оттепели к морозу, и буквы на глазах набирают вес
  const onReady = useCallback(() => {
    ready.current = true
    setShown(true)
    if (calm || touched.current || scrollY > 80) return
    const o = { t: 4 }
    setTemp(4)
    tween.current = animate(o, { t: -9, duration: 2300, delay: 150, ease: 'inOutQuart', onUpdate: () => !touched.current && setTemp(o.t) })
  }, [calm, setTemp])

  // Сколько места по высоте остаётся для фото между меню и нижним блоком
  useEffect(() => {
    const measure = () => {
      const h = ref.current!.getBoundingClientRect().top
      const el = innerWidth < 1080 ? foot.current! : dial.current!
      input.current.bottom = el.getBoundingClientRect().top - h
      // фото закрывают нижнюю половину названия
      const m = mark.current!
      input.current.top = m.offsetTop + m.offsetHeight * (innerWidth > 700 && innerHeight < 860 ? 0.34 : 0.42)
    }
    const ro = new ResizeObserver(measure)
    for (const el of [ref.current, foot.current, dial.current, mark.current]) if (el) ro.observe(el)
    return () => ro.disconnect()
  }, [ref])

  useEffect(() => {
    if (!webgl) setShown(true)
    return () => tween.current?.pause()
  }, [webgl])

  const near = Math.round(lookIndex(temp))
  const look = bySlug(looks[near].slug)!
  const suits = items.filter((i) => fits(i, Math.round(temp))).length
  const { wght, wdth } = thickness(temp)
  // название магазина тоже «одевается»: в мороз буквы толстые, в жару тонкие
  const word = { fontVariationSettings: `"wght" ${wght}, "wdth" ${Math.round(116 + (wdth - 70) * 0.3)}` }
  const name = [...'Roogiy'].map((c, i) => <span key={i} style={{ '--i': i } as CSSProperties}>{c}</span>)

  const stop = () => {
    touched.current = true
    tween.current?.pause()
  }
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button) return
    stop()
    drag.current = { x: e.clientX, index: lookIndex(useStore.getState().temp), moved: false }
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    input.current.px = ((e.clientX - box.left) / box.width) * 2 - 1
    input.current.py = ((e.clientY - box.top) / box.height) * 2 - 1
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    if (Math.abs(dx) > 6 && !d.moved) {
      d.moved = true
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    if (d.moved) setTemp(tempAt(d.index - dx / clamp(box.width * 0.24, 130, 300)))
  }
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    drag.current = null
    if (!d) return
    const n = Math.round(lookIndex(useStore.getState().temp))
    if (d.moved) return glide(looks[n].t, 700)
    if (e.type !== 'pointerup') return
    // нажали, а не потянули: по центру - открыть вещь, по краям - соседнее фото
    const box = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - box.left) / box.width
    const half = box.width < 700 ? 0.32 : 0.14
    if (Math.abs(x - 0.5) < half) openItem(looks[n].slug)
    else glide(looks[clamp(n + (x > 0.5 ? 1 : -1), 0, looks.length - 1)].t)
  }

  return (
    <section ref={ref} className={`hero${shown ? ' is-shown' : ''}`} id="top">
      <Cut set="hero" />
      <p className="hero__mark" ref={mark} aria-hidden style={word}>{name}</p>
      <div className="hero__stage" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {webgl ? (
          <Suspense fallback={null}>
            <HeroScene input={input} active={view.now} calm={calm} ready={ready} onReady={onReady} />
          </Suspense>
        ) : (
          <img className="hero__still" src={img(look.slug)} alt={look.alt} width={1200} height={1500} />
        )}
      </div>

      <p className="hero__mark hero__mark--line" aria-hidden style={word}>{name}</p>

      <div className="hero__foot wrap" ref={foot}>
        <div className="hero__say">
          <h1>Одежда по&nbsp;погоде</h1>
          <p>Поставьте градусы за окном и увидите, что надеть.</p>
        </div>
        <div className="hero__dial" ref={dial} onPointerDown={stop} onKeyDown={stop}>
          <TempSlider id="hero-temp" />
          <WeatherPicker />
        </div>
        <div className="hero__act">
          <button className="hero__look" type="button" onClick={() => openItem(look.slug)}>
            <span>{look.name}</span>
            <span>{rub(look.price)}</span>
            <Icon name="chevron" size={16} />
          </button>
          <a className="btn btn--main" href="#catalog" onClick={() => { setCat(null); setOnly(true) }}>
            Показать {suits} {plural(suits, 'вещь', 'вещи', 'вещей')} для&nbsp;{deg(temp)}
          </a>
        </div>
      </div>
    </section>
  )
}
