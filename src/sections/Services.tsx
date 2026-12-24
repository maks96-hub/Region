import { useRef, useState } from 'react'
import { A } from '../components/Router'
import { Arrow, layer, Photo, Split, TextLink } from '../components/ui'
import { services, type Service } from '../data/services'
import { gsap } from '../lib/gsap'
import { useScene } from '../lib/hooks'

const [ocean, air, road, rail, ...more] = services as [Service, Service, Service, Service, ...Service[]]

const Copy = ({ s, children }: { s: Service; children?: React.ReactNode }) => (
  <div className="svc__copy">
    <p className="t-lead svc__sum">{s.summary}</p>
    <p className="t-body">{s.detail}</p>
    {children}
    <TextLink to={`/solutions/${s.slug}`}>{`More on ${s.name.toLowerCase()}`}</TextLink>
  </div>
)

/** Название услуги: при наведении буквы становятся шире, как расходящиеся борта */
const Title = ({ s }: { s: Service }) => (
  <h3 className="svc__title"><span className="svc__no num">{s.index}</span><Split as="span" className="t-display">{s.name}</Split></h3>
)

export function Services() {
  return (
    <div id="solutions">
      <section className="svc-intro" data-tone="light" aria-labelledby="svc-h">
        <div className="wrap grid">
          <Split as="h2" id="svc-h" className="t-h1 svc-intro__h">Ocean, air, road and rail, planned at one desk</Split>
          <p className="t-lead svc-intro__p">Each mode has its own cost, speed and habits. We compare them for your cargo and put the reasoning in the quote.</p>
        </div>
      </section>
      <Ocean />
      <Air />
      <Road />
      <Rail />
      <More />
    </div>
  )
}

/* 01. Во всю ширину: рамка раскрывается, а судно проходит через кадр */
function Ocean() {
  const ref = useRef<HTMLElement>(null)
  useScene(ref, (root) => {
    const frame = root.querySelector('.svc-ocean__frame'), img = root.querySelector<HTMLElement>('.svc-ocean__frame img')!
    gsap.fromTo(frame, { clipPath: 'inset(9% 21% 9% 21%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: frame, start: 'top 92%', end: 'top 8%', scrub: 0.6 } })
    gsap.fromTo(img, { xPercent: 5, scale: 1.2 }, { xPercent: -5, scale: 1.12, ease: 'none', scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: 0.6, onToggle: layer(img) } })
  })
  return (
    <article ref={ref} className="svc-ocean" data-tone="dark">
      <div className="svc-ocean__frame">
        <A to="/solutions/ocean" className="svc__hit" data-cursor="Ocean freight" tabIndex={-1} aria-hidden="true" />
        <Photo name="ocean-aerial" alt={ocean.photoAlt} from="none" drift={0} />
        <div className="wrap svc-ocean__title"><Title s={ocean} /></div>
      </div>
      <div className="wrap grid svc-ocean__row">
        <Copy s={ocean} />
        <dl className="svc__facts">{ocean.lanes!.slice(0, 3).map(([a, b, t]) => <div key={a + b}><dt>{a} to {b}</dt><dd className="num">{t}</dd></div>)}</dl>
      </div>
    </article>
  )
}

/* 02. Тёмная половина: высокий снимок справа, название заходит на него */
function Air() {
  return (
    <article className="svc-air" data-tone="dark">
      <div className="svc-air__photo" data-cursor="Air freight">
        <A to="/solutions/air" className="svc__hit" tabIndex={-1} aria-hidden="true" />
        <Photo name="aircraft-dusk" alt={air.photoAlt} from="right" sizes="(max-width: 900px) 100vw, 62vw" drift={9} position="54% 50%" />
      </div>
      <div className="wrap svc-air__in">
        <Title s={air} />
        <Copy s={air} />
      </div>
    </article>
  )
}

/* 03. Горизонт: панорамный снимок и вертикальный кадр, который его перекрывает */
function Road() {
  const ref = useRef<HTMLElement>(null)
  useScene(ref, (root) => {
    gsap.fromTo(root.querySelector('.svc-road__b'), { y: 90 }, { y: -90, ease: 'none', scrollTrigger: { trigger: root, start: 'top bottom', end: 'bottom top', scrub: 0.8 } })
  })
  return (
    <article ref={ref} className="svc-road" data-tone="light">
      <div className="wrap"><Title s={road} /></div>
      <div className="svc-road__stage">
        <div className="svc-road__a" data-cursor="Road freight"><A to="/solutions/road" className="svc__hit" tabIndex={-1} aria-hidden="true" /><Photo name="truck-desert" alt={road.photoAlt} from="left" sizes="(max-width: 900px) 100vw, 78vw" drift={6} position="60% 50%" /></div>
        <div className="svc-road__b"><Photo name="trailers-aerial" alt="Rows of white trailers in a freight yard from above" from="up" sizes="(max-width: 900px) 50vw, 26vw" drift={0} position="70% 50%" /></div>
      </div>
      <div className="wrap grid svc-road__row"><Copy s={road} /></div>
    </article>
  )
}

const stops = [['Xi’an', 'Day 0'], ['Khorgos', 'Day 4'], ['Aktau', 'Day 9'], ['Baku', 'Day 12'], ['Istanbul', 'Day 18'], ['Duisburg', 'Day 24']] as const

/* 04. Расписание: линия маршрута со станциями едет вместе с прокруткой */
function Rail() {
  const ref = useRef<HTMLElement>(null)
  useScene(ref, (root) => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: root.querySelector('.line'), start: 'top 82%', end: 'top 28%', scrub: 0.6 } })
    tl.fromTo('.line__fill', { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: 1 })
    root.querySelectorAll('.line li').forEach((li, i, all) => tl.fromTo(li, { '--on': 0 }, { '--on': 1, duration: 0.08, ease: 'none' }, (i / (all.length - 1)) * 0.94))
  })
  return (
    <article ref={ref} className="svc-rail" data-tone="dark">
      <div className="wrap grid">
        <div className="svc-rail__head"><Title s={rail} /></div>
        <div className="svc-rail__photo" data-cursor="Rail freight"><A to="/solutions/rail" className="svc__hit" tabIndex={-1} aria-hidden="true" /><Photo name="gantry-blue" alt={rail.secondAlt} sizes="(max-width: 900px) 100vw, 50vw" drift={8} position="35% 50%" /></div>
        <Copy s={rail} />
      </div>
      <div className="wrap">
        <div className="line">
          <span className="line__rail" aria-hidden="true"><i className="line__fill" /></span>
          <ol aria-label="Middle Corridor timetable">
          {stops.map(([city, day]) => <li key={city}><b>{city}</b><span className="num">{day}</span></li>)}
          </ol>
        </div>
      </div>
    </article>
  )
}

/* Остальные услуги: строки со снимком, который открывается при наведении */
function More() {
  const [on, setOn] = useState(0)
  return (
    <section className="more" data-tone="light" aria-labelledby="more-h">
      <div className="wrap grid">
        <div className="more__list">
          <Split as="h2" id="more-h" className="t-h2">Before and after the main leg</Split>
          <ul>
            {more.map((s, i) => (
              <li key={s.slug} className={on === i ? 'is-on' : ''}>
                <A to={`/solutions/${s.slug}`} onPointerEnter={() => setOn(i)} onFocus={() => setOn(i)}>
                  <span><b className="t-h3">{s.name}</b><span className="t-body">{s.detail}</span></span><Arrow />
                </A>
              </li>
            ))}
          </ul>
        </div>
        <div className="more__photos" aria-hidden="true">
          {more.map((s, i) => <div key={s.slug} className={on === i ? 'is-on' : ''}><Photo name={s.photo} alt="" from="none" drift={0} sizes="(max-width: 900px) 1px, 40vw" /></div>)}
        </div>
      </div>
    </section>
  )
}
