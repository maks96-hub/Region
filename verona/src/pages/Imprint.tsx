import { site } from '../config/site'
import { useTitle } from '../lib/title'

export default function Imprint() {
  useTitle('Imprint and credits — VÉRONA')
  return (
    <div className="wrap min-h-[86svh] bg-ink pb-32 pt-[calc(var(--nav-h)+clamp(40px,7vw,110px))]">
      <h1 className="t-h1 max-w-[14ch]">Imprint and credits</h1>
      <div className="mt-[clamp(40px,5vw,80px)] grid gap-x-[6vw] gap-y-12 md:grid-cols-2 lg:ml-[22%]">
        <section>
          <h2 className="t-h3">This is a concept</h2>
          <p className="mt-4 text-sand">VÉRONA is a fictional restaurant made to show what a restaurant website can be. The address, phone number, people, dishes and prices are invented. You cannot book a table or eat here, and any likeness to a real business is accidental.</p>
        </section>
        <section>
          <h2 className="t-h3">Contact details used here</h2>
          <p className="num mt-4 text-sand">{site.street}, {site.postcode} {site.city}<br />{site.phone}, from the range Germany reserves for fiction<br />{site.email}, a domain that can never receive mail</p>
        </section>
        <section>
          <h2 className="t-h3">Photography and film</h2>
          <p className="mt-4 text-sand">Photographs by contributors to <a className="link link-on text-cream" href="https://unsplash.com/license" target="_blank" rel="noreferrer">Unsplash</a>, used under the Unsplash License. The evening film is cut from footage by contributors to <a className="link link-on text-cream" href="https://www.pexels.com/license/" target="_blank" rel="noreferrer">Pexels</a>, used under the Pexels License. The people in them are not connected to this project. The 3D plate on the front page was modelled for this site.</p>
        </section>
        <section>
          <h2 className="t-h3">Privacy</h2>
          <p className="mt-4 text-sand">No cookies, no analytics. What you type into the reservation form stays in your browser unless a reservation system is connected. The live map is loaded from OpenStreetMap only after you press the button.</p>
        </section>
      </div>
    </div>
  )
}
