import { Button } from '../components/Button'
import { useTitle } from '../lib/title'

export default function NotFound() {
  useTitle('Page not found — VÉRONA')
  return (
    <div className="wrap flex min-h-[92svh] flex-col justify-center bg-ink pt-[var(--nav-h)]">
      <h1 className="t-h1 max-w-[13ch]">This page is not on the menu</h1>
      <p className="t-lead mt-6 max-w-[40ch] text-sand">The address may have changed. These two have not.</p>
      <div className="mt-9 flex flex-wrap gap-3"><Button tone="solid" to="/menu">Menu</Button><Button to="/">Front page</Button></div>
    </div>
  )
}
