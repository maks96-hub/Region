import { onScroll, createTimer } from 'animejs'
import { useEffect, useRef, useState } from 'react'
import { Cut } from '../components/Cut'
import { bySlug, img, layers } from '../data/catalog'
import { reduced } from '../lib/motion'
import { clamp, deg, lerp } from '../lib/temp'

const ease = (x: number) => 1 - (1 - clamp(x, 0, 1)) ** 3

/** Три слоя в 3D: пока листаете, листы ложатся друг на друга, а градусы падают */
export function Layers() {
  const root = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const num = useRef<HTMLParagraphElement>(null)
  const [step, setStep] = useState(0)

  useEffect(() => {
    const el = root.current
    const st = stage.current
    if (!el || !st) return
    const draw = (p: number) => {
      const s = p * 3.2
      layers.forEach((_, i) => {
        const e = i === 0 ? 1 : ease((s - i * 0.95 + 0.25) / 0.8)
        const sheet = st.children[i] as HTMLElement
        sheet.style.setProperty('--in', e.toFixed(4))
      })
      const q = clamp((s - 0.7) / 1.6, 0, 1) * 2
      const a = Math.min(Math.floor(q), 1)
      const t = lerp(layers[a].t, layers[a + 1].t, q - a)
      if (num.current) num.current.textContent = `до\u00a0${deg(t)}`
      st.style.setProperty('--turn', p.toFixed(4))
      setStep(clamp(Math.floor((s + 0.35) / 0.95), 0, 2))
    }
    if (reduced()) {
      draw(1)
      return
    }
    const timer = createTimer({
      duration: 1000,
      onUpdate: (self) => draw(self.progress),
      autoplay: onScroll({ target: el, enter: 'top top', leave: 'bottom bottom', sync: 0.35 }),
    })
    draw(0)
    return () => {
      timer.revert()
    }
  }, [])

  return (
    <section className="layers" id="layers" ref={root}>
      <div className="layers__pin">
        <Cut set="layers" />
        <div className="wrap layers__in">
          <div className="layers__text">
            <h2>Три слоя вместо одной толстой куртки</h2>
            <ol>
              {layers.map((l, i) => (
                <li key={l.slug} data-on={i <= step} aria-current={i === step ? 'step' : undefined}>
                  <h3>{l.title}</h3>
                  <p>{l.text}</p>
                </li>
              ))}
            </ol>
          </div>
          <div className="layers__view" aria-hidden>
            <div className="layers__stage" ref={stage}>
              {layers.map((l, i) => (
                <div className="sheet" key={l.slug} style={{ '--i': i } as React.CSSProperties}>
                  <img src={img(l.slug)} alt="" width={1200} height={1500} loading="lazy" decoding="async" />
                </div>
              ))}
            </div>
            <p className="layers__deg" ref={num} />
          </div>
        </div>
        <span className="sr">{layers.map((l) => `${bySlug(l.slug)?.name}: до ${deg(l.t)}`).join('; ')}</span>
      </div>
    </section>
  )
}
