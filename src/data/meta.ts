import { services } from './services'

export interface Meta { title: string; description: string; image: string }
const brand = 'Nexora Global Logistics'

/** Заголовок и описание каждой страницы: их видят поисковики и соцсети */
export function metaFor(path: string): Meta {
  if (path === '/') return { title: `${brand} | International freight forwarding`, description: 'Ocean, air, road and rail freight, warehousing and customs clearance in 120+ countries, planned at one desk and tracked around the clock.', image: 'share.jpg' }
  if (path === '/sustainability') return { title: `Sustainability | ${brand}`, description: 'How the choice of transport mode changes freight emissions, and what Nexora does about it lane by lane.', image: 'photos/wind-hills-1280.webp' }
  if (path === '/legal') return { title: `Legal, privacy and credits | ${brand}`, description: 'Legal notice, privacy information and image credits for the Nexora Global Logistics portfolio project.', image: 'share.jpg' }
  const s = services.find((x) => path === `/solutions/${x.slug}`)
  if (s) return { title: `${s.name} | ${brand}`, description: s.summary, image: `photos/${s.photo}-1280.webp` }
  return { title: `Page not found | ${brand}`, description: 'This page does not exist.', image: 'share.jpg' }
}

export const paths = ['/', ...services.map((s) => `/solutions/${s.slug}`), '/sustainability', '/legal']
