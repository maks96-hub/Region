import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Cursor } from './components/Cursor'
import { Footer } from './components/Footer'
import { Nav } from './components/Nav'
import { ReservationProvider } from './components/Reservation'
import { TransitionProvider } from './components/Transition'
import { SmoothScroll } from './lib/smooth'
import Home from './pages/Home'

const Menu = lazy(() => import('./pages/Menu'))
const Reservations = lazy(() => import('./pages/Reservations'))
const Imprint = lazy(() => import('./pages/Imprint'))
const NotFound = lazy(() => import('./pages/NotFound'))

export default function App() {
  return (
    <SmoothScroll>
      <TransitionProvider>
        <ReservationProvider>
          <a href="#main" className="skip">Skip to content</a>
          <Nav />
          <main id="main" tabIndex={-1} className="outline-none">
            <Suspense fallback={<div className="min-h-screen bg-ink" />}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/menu" element={<Menu />} />
                <Route path="/reservations" element={<Reservations />} />
                <Route path="/imprint" element={<Imprint />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </main>
          <Footer />
          <Cursor />
        </ReservationProvider>
      </TransitionProvider>
    </SmoothScroll>
  )
}
