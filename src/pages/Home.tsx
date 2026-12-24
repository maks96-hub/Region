import { About } from '../sections/About'
import { Contact } from '../sections/Contact'
import { HeroNetwork } from '../sections/HeroNetwork'
import { Services } from '../sections/Services'
import { Showcase } from '../sections/Showcase'
import { Tracking } from '../sections/Tracking'
import { WhyUs } from '../sections/WhyUs'

export function Home() {
  return (
    <>
      <HeroNetwork />
      <Services />
      <Showcase />
      <WhyUs />
      <Tracking />
      <About />
      <Contact />
    </>
  )
}
