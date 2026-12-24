import { useRef } from 'react'
import { Split } from '../components/ui'
import { photos } from '../data/photos'
import { scenes } from '../data/site'
import { asset } from '../lib/asset'
import { gsap, reducedMotion, ScrollTrigger } from '../lib/gsap'
import { useIso } from '../lib/hooks'

/** Каждый следующий кадр открывается в ту сторону, куда движется его транспорт */
const wipes = ['', 'inset(100% 0% 0% 0%)', 'inset(0% 0% 0% 100%)', 'inset(0% 100% 0% 0%)', 'inset(0% 0% 0% 100%)', 'inset(0% 50% 0% 50%)']

export function Showcase() {
  const ref = useRef<HTMLElement>(null)

  useIso(() => {
    const root = ref.current
    if (!root || reducedMotion()) return
    root.classList.add('is-live')
    const ctx = gsap.context(() => {
      const n = scenes.length
      const shots = gsap.utils.toArray<HTMLElement>('.shot'), notes = gsap.utils.toArray<HTMLElement>('.note'), dots = gsap.utils.toArray<HTMLElement>('.route li')
      const day = root.querySelector('.showcase__day i')!
      const o = { d: 1 }
      gsap.set(notes.slice(1), { autoAlpha: 0 })
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: root, start: 'top top', end: 'bottom bottom', scrub: 0.5,
          onUpdate: (s) => { const i = Math.min(n - 1, Math.floor(s.progress * (n - 0.88) + 0.42)); dots.forEach((d, k) => d.classList.toggle('is-on', k === i)) },
        },
      })
      tl.fromTo('.route__fill', { scaleX: 0 }, { scaleX: 1, duration: n - 1 }, 0)
      shots.forEach((shot, i) => {
        const img = shot.querySelector('img')
        tl.fromTo(img, { scale: i ? 1.22 : 1.12 }, { scale: 1, duration: 1.5 }, Math.max(0, i - 0.75))
        if (!i) return
        tl.fromTo(shot, { clipPath: wipes[i] }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'power2.inOut' }, i - 0.75)
        tl.to(notes[i - 1]!, { autoAlpha: 0, yPercent: -14, duration: 0.2 }, i - 0.72)
        tl.fromTo(notes[i]!, { autoAlpha: 0, yPercent: 16 }, { autoAlpha: 1, yPercent: 0, duration: 0.28 }, i - 0.36)
        tl.to(o, { d: scenes[i]!.day, duration: 0.5, onUpdate: () => { day.textContent = String(Math.round(o.d)) } }, i - 0.7)
      })
      tl.to({}, { duration: 0.12 })
      /* на экране держим только нынешний кадр и соседей: шесть снимков во весь экран не нужны видеокарте одновременно */
      const near = () => { const t = tl.time(); shots.forEach((s, i) => { s.style.visibility = t > i - 1.4 && t < i + 0.95 ? '' : 'hidden' }) }
      tl.eventCallback('onUpdate', near)
      near()
    }, root)
    return () => { ctx.revert(); root.classList.remove('is-live') }
  }, [])

  const jump = (i: number) => {
    const el = ref.current
    if (!el) return
    const st = ScrollTrigger.getAll().find((t) => t.trigger === el)
    if (st) window.scrollTo({ top: st.start + ((st.end - st.start) * i) / (scenes.length - 0.88), behavior: 'smooth' })
  }

  return (
    <section ref={ref} className="showcase" data-tone="dark" aria-labelledby="show-h" style={{ '--n': scenes.length } as React.CSSProperties}>
      <div className="showcase__pin">
        {scenes.map((s) => (
          <figure key={s.short} className="shot">
            <img src={asset(`photos/${s.photo}-1280.webp`)} srcSet={`${asset(`photos/${s.photo}-720.webp`)} 720w, ${asset(`photos/${s.photo}-1280.webp`)} 1280w, ${asset(`photos/${s.photo}-2200.webp`)} 2200w`} sizes="100vw" width={1280} height={Math.round(1280 / photos[s.photo])} alt={s.alt} style={{ objectPosition: `${s.focus} 50%` }} loading="lazy" decoding="async" />
            <figcaption className="showcase__still"><b>Day {s.day}, {s.place}</b> {s.text}</figcaption>
          </figure>
        ))}
        <div className="showcase__shade" />
        <div className="wrap showcase__ui">
          <Split as="h2" id="show-h" className="t-h2 showcase__h">One order, followed from quay to shelf</Split>
          <div className="showcase__low" aria-hidden="true">
            <p className="showcase__day num"><span>Day</span><i>1</i></p>
            <div className="showcase__notes">
              {scenes.map((s) => <div key={s.short} className="note"><b className="t-h3">{s.place}</b><p>{s.text}</p></div>)}
            </div>
          </div>
          <div className="route">
            <span className="route__rail" aria-hidden="true"><i className="route__fill" /></span>
            <ol>{scenes.map((s, i) => <li key={s.short} className={i ? '' : 'is-on'}><button onClick={() => jump(i)}>{s.short}</button></li>)}</ol>
          </div>
        </div>
      </div>
    </section>
  )
}
