import { DayAtSea } from '@/features/home/DayAtSea'
import { DestinationsCollage } from '@/features/home/DestinationsCollage'
import { FleetSlider } from '@/features/home/FleetSlider'
import { Hero } from '@/features/home/Hero'
import { NextDepartures } from '@/features/home/NextDepartures'
import { OnboardStrip } from '@/features/home/OnboardStrip'
import { RoutePreview } from '@/features/home/RoutePreview'
import { ShipFilm } from '@/features/home/ShipFilm'
import { Statement } from '@/features/home/Statement'
import { SuitesList } from '@/features/home/SuitesList'
import { usePageMeta } from '@/hooks/usePageMeta'
import { usePageTone } from '@/lib/tone'
import { t } from '@/lib/lang'

export default function Home() {
  usePageTone('dark')
  usePageMeta(t('Azure Voyages | Ocean cruises on five ships', 'Azure Voyages | Морские круизы на пяти кораблях'), t('Cruises of 4 to 13 nights in the Mediterranean, Caribbean, Norway, the Gulf and the South Pacific. See routes, ships, cabins, departure dates and prices.', 'Круизы от 4 до 13 ночей по Средиземному и Карибскому морю, Норвегии, Персидскому заливу и Южным морям. Маршруты, корабли, каюты, даты и цены.'))
  return (
    <>
      <Hero />
      <Statement />
      <ShipFilm />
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
