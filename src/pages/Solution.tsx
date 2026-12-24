import { A } from '../components/Router'
import { Arrow, ButtonLink, Photo, Split } from '../components/ui'
import { findService, services } from '../data/services'
import { Contact } from '../sections/Contact'
import { NotFound } from './NotFound'
import { useParams } from 'react-router'

export function Solution() {
  const { slug } = useParams()
  const s = findService(slug)
  if (!s) return <NotFound />
  const next = services[(services.indexOf(s) + 1) % services.length]!
  return (
    <article key={s.slug}>
      <header className="page-hero" data-tone="dark">
        <Photo name={s.photo} alt={s.photoAlt} from="none" drift={10} eager className="page-hero__photo" />
        <div className="wrap page-hero__in">
          <Split as="h1" className="t-display" delay={0.25} start="top bottom">{s.name}</Split>
          <p className="t-lead">{s.summary}</p>
        </div>
      </header>

      <section className="intro" data-tone="light" aria-labelledby="intro-h">
        <div className="wrap grid">
          <Split as="h2" id="intro-h" className="t-h2 intro__h">{s.heading}</Split>
          <div className="intro__text">{s.intro.map((p, i) => <p key={p} className={i ? 't-body' : 't-lead'}>{p}</p>)}<ButtonLink to="/#contact">Request a Shipment Quote</ButtonLink></div>
        </div>
        <div className="wrap"><dl className="specs">{s.specs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>
      </section>

      <section className="fit" data-tone="light" aria-labelledby="fit-h">
        <div className="wrap grid">
          <div className="fit__photo"><Photo name={s.secondPhoto} alt={s.secondAlt} from="left" sizes="(max-width: 900px) 100vw, 46vw" /></div>
          <div className="fit__text">
            <Split as="h2" id="fit-h" className="t-h2">When it is the right choice</Split>
            <ul>{s.fits.map((f) => <li key={f} className="t-h3">{f}</li>)}</ul>
            <div className="fit__no"><h3>When it is not</h3><p className="t-body">{s.avoid}</p></div>
          </div>
        </div>
      </section>

      <section className="steps" data-tone="dark" aria-labelledby="steps-h">
        <div className="wrap">
          <Split as="h2" id="steps-h" className="t-h2">How it runs, step by step</Split>
          <ol>{s.steps.map(([t, x]) => <li key={t}><h3 className="t-h3">{t}</h3><p className="t-body">{x}</p></li>)}</ol>
          {s.lanes && (
            <table className="lanes">
              <caption className="t-h3">Typical transit times</caption>
              <thead><tr><th scope="col">From</th><th scope="col">To</th><th scope="col">Transit</th></tr></thead>
              <tbody>{s.lanes.map(([a, b, t]) => <tr key={a + b}><td>{a}</td><td>{b}</td><td className="num">{t}</td></tr>)}</tbody>
            </table>
          )}
        </div>
      </section>

      <Contact />

      <A to={`/solutions/${next.slug}`} className="next" data-tone="dark" data-cursor="Next service">
        <Photo name={next.photo} alt="" from="none" drift={8} />
        <span className="wrap next__in"><span className="t-lead">Next service</span><span className="t-display">{next.name}<Arrow /></span></span>
      </A>
    </article>
  )
}
