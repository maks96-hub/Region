import { ButtonLink, Split } from '../components/ui'

export function NotFound() {
  return (
    <section className="lost" data-tone="dark">
      <div className="wrap">
        <Split as="h1" className="t-display" start="top bottom">This page went to another port</Split>
        <p className="t-lead">The address may have changed. The home page and the tracking search both still work.</p>
        <div className="hero__actions"><ButtonLink to="/">Back to the home page</ButtonLink><ButtonLink to="/#track" variant="ghost">Track a shipment</ButtonLink></div>
      </div>
    </section>
  )
}
