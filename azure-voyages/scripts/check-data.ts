/** Consistency checks for the demo data. Run: npm run check:data */
import { existsSync } from 'node:fs'
import { CABINS } from '../src/data/cabins.ts'
import { DESTINATIONS } from '../src/data/destinations.ts'
import { ITINERARIES, nights, portSequence } from '../src/data/itineraries.ts'
import { ONBOARD } from '../src/data/onboard.ts'
import { PORTS } from '../src/data/ports.ts'
import { SHIPS } from '../src/data/ships.ts'
import { buildSailings } from '../src/data/sailings.ts'

const problems: string[] = []
const bad = (m: string) => problems.push(m)

for (const start of ['2027-01-02', '2027-06-15', '2028-02-29', '2029-11-01', '2026-12-24']) {
  const all = buildSailings(Date.parse(start))
  for (const s of SHIPS) {
    const own = all.filter((x) => x.ship === s.id)
    for (let i = 1; i < own.length; i++) if (own[i]!.departs < own[i - 1]!.returns) bad(`${start}: ${s.name} overlaps ${own[i - 1]!.id} / ${own[i]!.id}`)
  }
  for (const it of ITINERARIES) if (!all.some((x) => x.itinerary === it.slug)) bad(`${start}: no sailing for ${it.slug}`)
  if (start === '2026-12-24') {
    console.log(`${all.length} sailings, ${all[0]!.departs} to ${all.at(-1)!.departs}`)
    for (const it of ITINERARIES) { const o = all.filter((x) => x.itinerary === it.slug); console.log(String(nights(it)).padStart(3), it.slug.padEnd(30), String(o.length).padStart(3), 'from €' + Math.min(...o.map((x) => x.from))) }
    const w = all.flatMap((x) => x.offers); console.log('waitlist', w.filter((o) => o.availability === 'waitlist').length, 'few', w.filter((o) => o.availability === 'few').length, 'of', w.length)
  }
}
const used = new Set<string>()
for (const it of ITINERARIES) {
  if (!SHIPS.some((s) => s.id === it.ship)) bad(`${it.slug}: ship`)
  if (!DESTINATIONS.some((d) => d.id === it.destination)) bad(`${it.slug}: destination`)
  for (const p of portSequence(it)) { if (!PORTS[p]) bad(`${it.slug}: port ${p}`); used.add(p) }
}
for (const p of Object.keys(PORTS)) if (!used.has(p)) bad(`port ${p} is not used`)
for (const s of SHIPS) if (s.cabinTypes.reduce((a, c) => a + c.count, 0) !== s.cabins) bad(`${s.name}: cabin count`)
const images = new Set([...Object.values(PORTS).map((p) => p.image), ...[...ITINERARIES, ...DESTINATIONS, ...SHIPS, ...CABINS].flatMap((x) => [x.image, ...x.gallery]), ...ONBOARD.flatMap((o) => [o.image, ...o.images])])
const missing = [...images].filter((i) => !existsSync(new URL(`../public/img/${i}-1280.webp`, import.meta.url)))
if (process.argv.includes('--images')) console.log([...images].sort().join(' '))
if (missing.length) bad(`${missing.length} images missing: ${missing.join(', ')}`)
console.log(problems.length ? problems.join('\n') : 'Data is consistent.')
process.exit(problems.length ? 1 : 0)
