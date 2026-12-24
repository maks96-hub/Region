import { useRef } from 'react'
import { hoursTable, site } from '../config/site'
import { gsap, useGSAP } from '../lib/gsap'
import { prefersReduced } from '../lib/env'
import { Button } from './Button'
import { DistrictMap, mapLink } from './Map'
import { useReservation } from './Reservation'
import { TransitionLink } from './Transition'
import { Wordmark } from './Wordmark'

export function Footer() {
  const ref = useRef<HTMLElement>(null)
  const { openReservation } = useReservation()

  useGSAP(
    () => {
      if (prefersReduced()) return
      gsap.from('[data-mark] [data-letter]', {
        yPercent: 118, ease: 'none', stagger: 0.12,
        scrollTrigger: { trigger: '[data-mark]', start: 'top 100%', end: 'bottom 92%', scrub: 0.6 },
      })
    },
    { scope: ref },
  )

  return (
    <footer ref={ref} id="contact" className="relative bg-umber text-cream">
      <div className="wrap grid gap-x-[6vw] gap-y-14 pt-[clamp(72px,9vw,150px)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="flex flex-col justify-between gap-12">
          <div>
            <h2 className="t-h2">Between the <span className="whitespace-nowrap">U-Bahn</span> and the river</h2>
            <address className="num t-lead mt-8">
              {site.street}<br />{site.postcode} {site.city}, {site.district}
            </address>
            <p className="mt-3 max-w-[40ch] text-sand">Two minutes on foot from Lehel station, U4 and U5. The nearest car park is on Hildegardstraße.</p>
            <a href={mapLink} target="_blank" rel="noreferrer" className="link link-on tap mt-4">Get directions</a>
          </div>
          <Button tone="solid" className="self-start" onClick={() => openReservation()}>Reserve a table</Button>
        </div>
        <DistrictMap className="aspect-[4/3] lg:aspect-[16/11]" />
      </div>

      <div className="wrap num mt-[clamp(56px,7vw,110px)] grid gap-x-[6vw] gap-y-12 md:grid-cols-[minmax(0,5fr)_minmax(0,5fr)_minmax(0,2fr)] lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)_minmax(0,3fr)]">
        <div>
          <h3 className="font-display text-2xl">Hours</h3>
          <dl className="mt-5 max-w-[30rem]">
            {hoursTable.map((h) => (
              <div key={h.days} className="flex flex-wrap justify-between gap-x-6 border-t border-cream/15 py-3">
                <dt className="text-sand">{h.days}</dt>
                <dd>{h.time}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h3 className="font-display text-2xl">Contact</h3>
          <p className="mt-6 flex flex-col items-start gap-3.5 lg:gap-2">
            <a className="link tap" href={site.phoneHref}>{site.phone}</a>
            <a className="link tap [overflow-wrap:anywhere]" href={`mailto:${site.email}`}>{site.email}</a>
          </p>
          <p className="mt-3 max-w-[34ch] text-sand">The phone is answered Tuesday to Saturday from 14:00.</p>
        </div>
        <div>
          <h3 className="font-display text-2xl">Follow</h3>
          <p className="mt-6 flex flex-col items-start gap-3.5 lg:gap-2">
            {[site.instagram, site.tiktok].map((s) => (
              <a key={s.label} className="link tap" href={s.url} target="_blank" rel="noreferrer">{s.label}</a>
            ))}
          </p>
        </div>
      </div>

      <div data-mark className="wrap mt-[clamp(56px,8vw,130px)] overflow-hidden">
        <Wordmark title="VÉRONA" className="block w-full overflow-hidden text-cream" />
      </div>

      <div className="wrap t-small mt-10 flex flex-wrap justify-between gap-x-10 gap-y-3 pb-8 text-sand">
        <p>© {new Date().getFullYear()} VÉRONA. Concept website, the restaurant is fictional.</p>
        <p className="flex flex-wrap gap-x-7 gap-y-4">
          <TransitionLink to="/menu" className="link tap">Menu</TransitionLink>
          <TransitionLink to="/reservations" className="link tap">Reservations</TransitionLink>
          <TransitionLink to="/imprint" className="link tap">Imprint and credits</TransitionLink>
        </p>
      </div>
    </footer>
  )
}
