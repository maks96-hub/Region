import { MotionConfig } from 'motion/react'
import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { TransitionProvider } from './components/Router'
import { CursorLabel } from './components/ui'
import { metaFor } from './data/meta'
import { startScroll } from './lib/scroll'
import { Home } from './pages/Home'
import { Legal } from './pages/Legal'
import { NotFound } from './pages/NotFound'
import { Solution } from './pages/Solution'
import { Sustainability } from './pages/Sustainability'

export function App() {
  const { pathname } = useLocation()
  useEffect(() => startScroll(), [])
  useEffect(() => {
    const m = metaFor(pathname)
    document.title = m.title
    document.querySelector('meta[name="description"]')?.setAttribute('content', m.description)
  }, [pathname])
  return (
    <MotionConfig reducedMotion="user">
      <TransitionProvider>
        <a href="#main" className="skip">Skip to content</a>
        <Header />
        <main id="main" tabIndex={-1} style={{ outline: 'none' }}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/solutions/:slug" element={<Solution />} />
            <Route path="/sustainability" element={<Sustainability />} />
            <Route path="/legal" element={<Legal />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <Footer />
        <CursorLabel />
      </TransitionProvider>
    </MotionConfig>
  )
}
