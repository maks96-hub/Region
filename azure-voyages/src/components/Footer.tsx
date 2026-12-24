import { Link } from 'react-router-dom'
import { CONTACT } from '@/data/info'
import { DESTINATIONS } from '@/data/destinations'
import { SHIPS } from '@/data/ships'
import { gsap } from '@/lib/motion'
import { MOTION, useGsap } from '@/hooks/useGsap'
import { GraphicsChoice } from './GraphicsChoice'

const Column = ({ title, links }: { title: string; links: [string, string][] }) => (
  <div>
    <h2 className="mb-4 font-sans text-[0.9375rem] font-semibold text-warm">{title}</h2>
    <ul className="space-y-0.5 text-[0.9375rem] text-silver">{links.map(([label, to]) => <li key={to}><Link to={to} className="inline-block py-1 transition-colors duration-300 hover:text-champagne">{label}</Link></li>)}</ul>
  </div>
)

export function Footer() {
  const ref = useGsap<HTMLElement>((el, media) => {
    media.add(MOTION, () => { gsap.fromTo(el.querySelectorAll('[data-letter]'), { yPercent: 105 }, { yPercent: 0, stagger: 0.04, ease: 'none', scrollTrigger: { trigger: el.querySelector('[data-word]'), start: 'top 100%', end: 'bottom 98%', scrub: 0.8 } }) })
  }, [])
  return (
    <footer ref={ref} className="on-dark bg-night text-warm">
      <div className="shell pt-20 lg:pt-28">
        <div className="grid gap-x-10 gap-y-14 lg:grid-cols-[1.35fr_2fr]">
          <div>
            <p className="t-2 max-w-[13ch]">Would you rather talk it through?</p>
            <p className="mt-5 max-w-[34ch] text-silver">Our team knows the ships and most of the ports. {CONTACT.hours}.</p>
            <p className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3"><a href={CONTACT.phoneHref} className="t-3 num inline-link">{CONTACT.phone}</a><Link to="/contact" className="link">Contact us</Link></p>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
            <Column title="Destinations" links={DESTINATIONS.map((d) => [d.name, `/destinations/${d.id}`])} />
            <Column title="Ships" links={[...SHIPS.map((s): [string, string] => [s.name, `/fleet/${s.id}`]), ['All suites', '/suites'], ['Life on board', '/life-on-board']]} />
            <Column title="Help" links={[['Questions', '/faq'], ['Booking conditions', '/booking-conditions'], ['Contact', '/contact'], ['Route map', '/route-map'], ['Photo credits', '/credits']]} />
          </nav>
        </div>
        <div className="hair mt-16 flex flex-wrap items-end justify-between gap-x-12 gap-y-6 border-t pt-7 text-[0.9375rem] text-silver">
          <p className="max-w-[62ch]">Azure Voyages is a fictional cruise line. This website is a portfolio demonstration: the ships, prices and departures are invented, and bookings are not real.</p>
          <GraphicsChoice />
        </div>
      </div>
      <div data-word aria-hidden="true" className="mt-10 flex justify-between overflow-hidden px-[2.5vw] font-display text-[13.4vw] leading-[0.86] whitespace-nowrap text-deep uppercase select-none">
        {'Azure Voyages'.split('').map((c, i) => <span key={i} data-letter className="inline-block">{c === ' ' ? '\u00a0' : c}</span>)}
      </div>
    </footer>
  )
}
