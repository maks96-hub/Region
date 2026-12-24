import { DayAtSea } from '@/features/home/DayAtSea'
import { DestinationsCollage } from '@/features/home/DestinationsCollage'
import { FleetSlider } from '@/features/home/FleetSlider'
import { Hero } from '@/features/home/Hero'
import { NextDepartures } from '@/features/home/NextDepartures'
import { OnboardStrip } from '@/features/home/OnboardStrip'
import { RoutePreview } from '@/features/home/RoutePreview'
import { ShipJourney } from '@/features/home/ShipJourney'
import { Statement } from '@/features/home/Statement'
import { SuitesList } from '@/features/home/SuitesList'
import { usePageMeta } from '@/hooks/usePageMeta'
import { usePageTone } from '@/lib/tone'

export default function Home() {
  usePageTone('dark')
  usePageMeta('Azure Voyages | Ocean cruises on five ships', 'Cruises of 4 to 13 nights in the Mediterranean, Caribbean, Norway, the Gulf and the South Pacific. See routes, ships, cabins, departure dates and prices.')
  return (
    <>
      <Hero />
      <Statement />
      <ShipJourney />
      <DestinationsCollage />
      <DayAtSea />
      <OnboardStrip />
      <SuitesList />
      <FleetSlider />
      <RoutePreview />
      <NextDepartures />
    </>
  )
}
