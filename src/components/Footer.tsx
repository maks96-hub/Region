import { services } from '../data/services'
import { contact, nav, social } from '../data/site'
import { Logo } from './Logo'
import { A } from './Router'

export function Footer() {
  return (
    <footer className="footer" data-tone="dark">
      <div className="wrap">
        <div className="footer__top">
          <div>
            <A to="/" aria-label="Nexora Global Logistics, home"><Logo /></A>
            <p className="footer__about t-body">Freight forwarding and supply chain management for companies that ship across borders every week.</p>
          </div>
          <nav aria-labelledby="f-company">
            <h2 id="f-company">Company</h2>
            <ul>{nav.map((n) => <li key={n.label}><A to={n.to}>{n.label}</A></li>)}<li><A to="/#track">Track a shipment</A></li></ul>
          </nav>
          <nav aria-labelledby="f-services">
            <h2 id="f-services">Transportation</h2>
            <ul>{services.map((s) => <li key={s.slug}><A to={`/solutions/${s.slug}`}>{s.name}</A></li>)}</ul>
          </nav>
          <div className="footer__contact">
            <h2>Contact</h2>
            <p className="footer__plain">{contact.office.map((l) => <span key={l}>{l}<br /></span>)}</p>
            <p className="footer__plain">{contact.phone}<br />{contact.email}</p>
            <h2 style={{ marginTop: 24 }}>Follow</h2>
            <ul>{social.map((s) => <li key={s.label}><a href={s.href} target="_blank" rel="noreferrer">{s.label}</a></li>)}</ul>
          </div>
        </div>
      </div>
      <span className="footer__word" aria-hidden="true">NEXORA</span>
      <div className="wrap">
        <div className="footer__base">
          <p>© {new Date().getFullYear()} Nexora Global Logistics. A fictional company created as a portfolio project.</p>
          <p><A to="/legal">Legal, privacy and image credits</A></p>
        </div>
      </div>
    </footer>
  )
}
