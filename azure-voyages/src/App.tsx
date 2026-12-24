import { Cursor } from '@/components/Cursor'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { PageStage } from '@/components/PageStage'
import { SmoothScroll } from '@/components/SmoothScroll'

export function App() {
  return (
    <>
      <SmoothScroll />
      <Header />
      <PageStage />
      <Footer />
      <Cursor />
    </>
  )
}
