import { useId, useRef, useState } from 'react'
import { ButtonLink, Photo, Split } from '../components/ui'
import { gsap } from '../lib/gsap'
import { useScene } from '../lib/hooks'
import { Contact } from '../sections/Contact'

/** Средние по ЕС выбросы на тонно-километр относительно грузовика. Источник указан на странице. */
const index = [
  { mode: 'Heavy truck', value: 100 },
  { mode: 'Inland barge', value: 24 },
  { mode: 'Freight train', value: 18 },
  { mode: 'Container ship', value: 5 },
]

const actions = [
  ['Quote the footprint next to the price', 'Every quotation shows the emissions of each routing, calculated to ISO 14083. The slower option is often cheaper too, and customers choose it more often when they can see both.'],
  ['Move the long middle section off the road', 'On corridors above 300 km with a rail terminal at each end, rail is our default. Trucks cover the first and last kilometres.'],
  ['Fill what already moves', 'Load planning combines part shipments across customers. A trailer that leaves full replaces one that would have left half empty.'],
  ['Report what we have not solved', 'Air freight remains the largest share of our footprint for the smallest share of tonnage. We publish that figure every year.'],
]

export function Sustainability() {
  const id = useId()
  const [share, setShare] = useState(60)
  const cut = Math.round((share * (100 - 18)) / 100)
  const chart = useRef<HTMLElement>(null)
  useScene(chart, (root) => {
    gsap.fromTo(root.querySelectorAll('.bar i'), { scaleX: 0 }, { scaleX: 1, duration: 1.4, stagger: 0.12, ease: 'io', scrollTrigger: { trigger: root.querySelector('.bars'), start: 'top 80%' } })
  })
  return (
    <article>
      <header className="page-hero" data-tone="dark">
        <Photo name="wind-hills" alt="Wind turbines above green hills" from="none" drift={10} eager className="page-hero__photo" />
        <div className="wrap page-hero__in">
          <Split as="h1" className="t-display" delay={0.25} start="top bottom">Freight with a smaller footprint</Split>
          <p className="t-lead">The biggest decision is made before anything moves: which mode carries the long part of the journey.</p>
        </div>
      </header>
      <section ref={chart} className="green" data-tone="light" aria-labelledby="green-h">
        <div className="wrap grid">
          <div className="green__text">
            <Split as="h2" id="green-h" className="t-h2">A train emits about a fifth of what a truck does</Split>
            <p className="t-body">Greenhouse gas emissions for moving one tonne over one kilometre, with a heavy truck set to 100. Air cargo is missing from the chart because it sits far above everything else here.</p>
            <p className="t-small">Source: CE Delft and Fraunhofer ISI for the European Environment Agency, 2021. EU averages.</p>
          </div>
          <dl className="bars">
            {index.map((r) => <div key={r.mode} className={`bar ${r.value === 100 ? 'bar--ref' : ''}`}><dt>{r.mode}</dt><dd><span style={{ width: `${r.value}%` }}><i /></span><b className="num">{r.value}</b></dd></div>)}
          </dl>
        </div>
        <div className="wrap">
          <div className="shift">
            <div>
              <label htmlFor={id} className="t-h3">Move <output className="num" htmlFor={id}>{share}%</output> of a truck lane to rail</label>
              <input id={id} type="range" min={0} max={100} step={5} value={share} onChange={(e) => setShare(Number(e.target.value))} style={{ '--v': `${share}%` } as React.CSSProperties} aria-valuetext={`${share} percent of distance by rail`} />
              <div className="shift__track" aria-hidden="true"><i style={{ width: `${100 - share}%` }}>{share < 85 && 'Truck'}</i><i style={{ width: `${share}%` }}>{share > 15 && 'Rail'}</i></div>
            </div>
            <p className="shift__out" aria-live="polite"><b className="num">−{cut}%</b><span>emissions on that lane, for the same tonnes and distance</span></p>
          </div>
        </div>
      </section>
      <section className="steps" data-tone="dark" aria-labelledby="act-h">
        <div className="wrap">
          <Split as="h2" id="act-h" className="t-h2">What we do about it</Split>
          <div className="acts">{actions.map(([t, x]) => <div key={t}><h3 className="t-h3">{t}</h3><p className="t-body">{x}</p></div>)}</div>
          <ButtonLink to="/solutions/rail" variant="ghost">See rail freight</ButtonLink>
        </div>
      </section>
      <Contact />
    </article>
  )
}
