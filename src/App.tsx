import { useEffect } from 'react'
import { Cart } from './components/Cart'
import { Tape } from './components/Cut'
import { Nav } from './components/Nav'
import { ProductSheet } from './components/ProductSheet'
import { useStore } from './lib/store'
import { Catalog } from './sections/Catalog'
import { FabricLab } from './sections/FabricLab'
import { Hero } from './sections/Hero'
import { Layers } from './sections/Layers'
import { Outfit } from './sections/Outfit'
import { Footer, Service } from './sections/Service'
import { WeatherMap } from './sections/WeatherMap'

export default function App() {
  // пока открыто окно, страница под ним не прокручивается и не прыгает
  const locked = useStore((s) => !!s.item || s.cartOpen)
  useEffect(() => {
    if (!locked) return
    const html = document.documentElement
    html.style.setProperty('--bar', `${innerWidth - html.clientWidth}px`)
    html.style.overflow = 'hidden'
    return () => {
      html.style.removeProperty('--bar')
      html.style.overflow = ''
    }
  }, [locked])

  return (
    <>
      <a className="skip" href="#catalog">Сразу к каталогу</a>
      <Nav />
      <main>
        <Hero />
        <Tape />
        <Catalog />
        <WeatherMap />
        <Layers />
        <FabricLab />
        <Outfit />
        <Service />
      </main>
      <Footer />
      <ProductSheet />
      <Cart />
    </>
  )
}
