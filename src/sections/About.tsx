import { useRef } from 'react'
import { Photo, Split } from '../components/ui'
import { history } from '../data/site'
import { gsap } from '../lib/gsap'
import { useScene } from '../lib/hooks'

export function About() {
  const ref = useRef<HTMLElement>(null)
  useScene(ref, (root) => {
    gsap.fromTo(root.querySelectorAll('.about__time li'), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, stagger: 0.12, scrollTrigger: { trigger: '.about__time', start: 'top 85%' } })
  })
  return (
    <section ref={ref} id="about" className="about" data-tone="dark" aria-labelledby="about-h">
      <div className="wrap">
        <Split as="h2" id="about-h" className="t-h1 about__h">Moving More Than Cargo. Connecting Opportunities.</Split>
        <div className="grid about__body">
          <div className="about__photo"><Photo name="ops-office" alt="Operations floor with planners working at a long shared table" sizes="(max-width: 900px) 100vw, 56vw" from="left" drift={8} /></div>
          <div className="about__text">
            <p className="t-lead">Nexora began with a telephone and a notebook. In 1994 two people in Rotterdam arranged barge space for flower-bulb exporters: find the space, chase the papers, tell the customer the truth about the date.</p>
            <p className="t-body">The network now reaches more than 120 countries, yet the daily questions are the same. A factory in Shenzhen needs to know when to load. A retailer in Chicago needs to know when to staff the dock. We build the plan around those two moments and work on everything between them.</p>
            <p className="t-body">Good logistics changes what a company can attempt. A regional maker can sell on another continent. A hospital can keep less stock because the next delivery is certain. That is the part of the job we like best, and it depends on getting the ordinary parts right every day.</p>
          </div>
        </div>
        <ol className="about__time">{history.map(([y, t]) => <li key={y}><b className="num">{y}</b><p>{t}</p></li>)}</ol>
      </div>
    </section>
  )
}
