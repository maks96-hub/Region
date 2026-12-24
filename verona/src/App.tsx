import { Suspense } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { Cursor } from './components/Cursor'
import { Footer } from './components/Footer'
import { Nav } from './components/Nav'
import { ReservationProvider } from './components/Reservation'
import { TransitionProvider } from './components/Transition'
import { Guard, lazyRetry, PageFailed, reloadOnce } from './lib/load'
import { SmoothScroll } from './lib/smooth'
import Home from './pages/Home'

const Menu = lazyRetry(() => import('./pages/Menu'))
const Reservations = lazyRetry(() => import('./pages/Reservations'))
const Imprint = lazyRetry(() => import('./pages/Imprint'))
const NotFound = lazyRetry(() => import('./pages/NotFound'))

export default function App() {
  const { pathname } = useLocation()
  return (
    <SmoothScroll>
      <TransitionProvider>
        <ReservationProvider>
          <a href="#main" className="skip">Skip to content</a>
          <Nav />
          <main id="main" tabIndex={-1} className="outline-none">
            <Guard key={pathname} fallback={<PageFailed />} onFail={reloadOnce}>
              <Suspense fallback={<div className="min-h-screen bg-ink" />}>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/menu" element={<Menu />} />
                  <Route path="/reservations" element={<Reservations />} />
                  <Route path="/imprint" element={<Imprint />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </Guard>
          </main>
          <Footer />
          <Cursor />
        </ReservationProvider>
      </TransitionProvider>
    </SmoothScroll>
  )
}
