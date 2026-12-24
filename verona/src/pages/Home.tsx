import { Booking } from '../sections/Booking'
import { Chef } from '../sections/Chef'
import { DishSection } from '../sections/Dish'
import { Film } from '../sections/Film'
import { Gallery } from '../sections/Gallery'
import { Hero } from '../sections/Hero'
import { Room } from '../sections/Room'
import { Season } from '../sections/Season'
import { Statement } from '../sections/Statement'
import { useTitle } from '../lib/title'

export default function Home() {
  useTitle('VÉRONA — Restaurant in Munich')
  return (
    <>
      <Hero />
      <Statement />
      <DishSection />
      <Gallery />
      <Room />
      <Film />
      <Chef />
      <Season />
      <Booking />
    </>
  )
}
