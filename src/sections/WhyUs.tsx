import { useRef } from 'react'
import { Counter, Split } from '../components/ui'
import { commitments, stats } from '../data/site'
import { gsap } from '../lib/gsap'
import { useScene } from '../lib/hooks'

export function WhyUs() {
  const ref = useRef<HTMLElement>(null)
  useScene(ref, (root) => {
    root.querySelectorAll('.why__row').forEach((row) => {
      gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 84%' } })
        .fromTo(row, { '--draw': 0 }, { '--draw': 1, duration: 1.3, ease: 'io' })
        .fromTo(row.children, { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.08 }, 0.25)
    })
    gsap.fromTo('.why__arc path', { strokeDashoffset: 1 }, { strokeDashoffset: 0, stagger: 0.12, ease: 'none', scrollTrigger: { trigger: '.why__stats', start: 'top 85%', end: 'bottom 60%', scrub: 0.6 } })
  })
  return (
    <section ref={ref} className="why" data-tone="light" aria-labelledby="why-h">
      <div className="wrap">
        <Split as="h2" id="why-h" className="t-h1 why__h">What you can hold us to</Split>
        <div className="why__stats">
          {/* дуги: расстояния между узлами сети, постепенно прорисовываются */}
          <svg className="why__arc" viewBox="0 0 1200 420" preserveAspectRatio="none" aria-hidden="true" fill="none">
            {[0, 1, 2, 3, 4].map((i) => <path key={i} pathLength={1} d={`M${i * 60} 420C${240 + i * 40} ${40 + i * 62} ${760 - i * 20} ${-20 + i * 70} 1200 ${120 + i * 70}`} />)}
          </svg>
          <dl>
            {stats.map((s) => (
              <div key={s.label} className="stat">
                <dd>{'value' in s ? <Counter value={s.value} suffix={s.suffix} /> : <span className="num">{s.text}</span>}</dd>
                <dt>{s.label}</dt>
              </div>
            ))}
          </dl>
        </div>
        <div className="why__list">
          {commitments.map((c) => <article key={c.title} className="why__row"><h3 className="t-h3">{c.title}</h3><p className="t-body">{c.text}</p></article>)}
        </div>
      </div>
    </section>
  )
}
