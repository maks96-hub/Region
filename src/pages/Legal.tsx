import { Split } from '../components/ui'

export function Legal() {
  return (
    <article className="legal" data-tone="light">
      <div className="wrap grid">
        <Split as="h1" className="t-h1" delay={0.2} start="top bottom">Legal, privacy and image credits</Split>
        <div className="legal__text">
          <h2 className="t-h3">About this website</h2>
          <p className="t-body">Nexora Global Logistics is a fictional company. This website is a design and development portfolio project. Figures, dates, shipments, facilities and contact details are illustrative and do not describe a real business.</p>
          <h2 className="t-h3" id="privacy">Privacy</h2>
          <p className="t-body">The quotation form and the tracking search work entirely in your browser. Nothing you type is sent or stored. The site sets no cookies and loads no analytics.</p>
          <h2 className="t-h3">Images and data</h2>
          <ul className="t-body">
            <li>Photography by Unsplash contributors, used under the Unsplash License.</li>
            <li>Earth surface, city lights and relief: NASA Visible Earth, public domain.</li>
            <li>Coastlines on the tracking map: Natural Earth, public domain.</li>
            <li>The container ship and the ocean are original 3D work, generated in code.</li>
            <li>Typeface: Mona Sans, SIL Open Font License.</li>
          </ul>
        </div>
      </div>
    </article>
  )
}
