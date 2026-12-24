import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import { t } from '@/lib/lang'

type Loader = () => Promise<{ default: ComponentType }>
export interface AppRoute { path: string; load: Loader; Page: LazyExoticComponent<ComponentType> }

/** A page's code is asked for a second time if it does not arrive. After that LoadGuard takes over. */
const twice = (load: Loader): Loader => () => load().catch(async () => { await new Promise((done) => setTimeout(done, 700)); return load() })
const r = (path: string, code: Loader): AppRoute => { const load = twice(code); return { path, load, Page: lazy(load) } }

/** Every page is its own chunk. The page transition waits for the chunk before it uncovers. */
export const ROUTES: AppRoute[] = [
  r('/', () => import('@/pages/Home')),
  r('/destinations', () => import('@/pages/Destinations')),
  r('/destinations/:slug', () => import('@/pages/DestinationDetail')),
  r('/voyages', () => import('@/pages/Voyages')),
  r('/voyages/:slug', () => import('@/pages/VoyageDetail')),
  r('/book/:sailingId', () => import('@/pages/Book')),
  r('/fleet', () => import('@/pages/Fleet')),
  r('/fleet/:slug', () => import('@/pages/ShipDetail')),
  r('/life-on-board', () => import('@/pages/LifeOnBoard')),
  r('/suites', () => import('@/pages/Suites')),
  r('/suites/:slug', () => import('@/pages/SuiteDetail')),
  r('/route-map', () => import('@/pages/RouteMapPage')),
  r('/faq', () => import('@/pages/Faq')),
  r('/booking-conditions', () => import('@/pages/Conditions')),
  r('/contact', () => import('@/pages/Contact')),
  r('/credits', () => import('@/pages/Credits')),
  r('*', () => import('@/pages/NotFound')),
]

export const NAV = [
  { to: '/destinations', label: t('Destinations', 'Направления'), image: 'santorini' },
  { to: '/voyages', label: t('Voyages', 'Круизы'), image: 'sail-sunset' },
  { to: '/fleet', label: t('Fleet', 'Флот'), image: 'ship-aurelia-1' },
  { to: '/suites', label: t('Suites', 'Каюты'), image: 'cabin-balcony' },
  { to: '/life-on-board', label: t('On board', 'На борту'), image: 'dining-window' },
  { to: '/route-map', label: t('Route map', 'Карта'), image: 'caribbean-sail' },
]
