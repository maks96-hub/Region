import type { Itinerary, Stop } from './types.ts'

const sea = (note = 'At sea'): Stop => ({ port: null, note })
const at = (port: string, arrive?: string, depart?: string, note?: string): Stop => ({ port, arrive, depart, note })

/** Brunsbüttel to Kiel. The map draws this leg through the canal instead of around Skagen. */
const KIEL_CANAL: [number, number][] = [[9.5, 53.72], [9.16, 53.89], [9.3, 54.05], [9.4, 54.2], [9.67, 54.3], [9.95, 54.36], [10.15, 54.38], [10.25, 54.5]]

export const ITINERARIES: Itinerary[] = [
  {
    slug: 'western-mediterranean', name: 'Western Mediterranean from Barcelona', destination: 'mediterranean', ship: 'aurelia',
    summary: 'Seven nights from Barcelona, with stops in Marseille, Genoa, Rome, Naples and Palma.',
    detail: 'A port almost every day and one day at sea in the middle of the week. Most guests on this route are visiting the Mediterranean by ship for the first time, and it is also the easiest one to join with children: Barcelona has direct flights from most of Europe, and the crossings are short.',
    image: 'naples', gallery: ['sagrada', 'barcelona', 'palma'], basePrice: 1190,
    days: [at('barcelona', undefined, '18:00', 'Boarding from 12:30'), at('marseille', '08:00', '18:00'), at('genoa', '08:00', '18:00'), at('civitavecchia', '07:00', '19:30'), at('naples', '07:00', '18:30'), sea(), at('palma', '08:00', '18:00'), at('barcelona', '07:00', undefined, 'Leave the ship by 09:30')],
    goodToKnow: ['Civitavecchia is an hour from Rome by train. The stop is twelve hours long for that reason.', 'A third or fourth guest in the same cabin pays 60% of the fare.', 'The July and August departures usually sell their balcony suites first.'],
  },
  {
    slug: 'sicily-and-malta', name: 'Sicily, Malta and the Tyrrhenian coast', destination: 'mediterranean', ship: 'aurelia',
    summary: 'Ten nights from Barcelona to Naples, Taormina and Valletta, returning by way of Rome, the Cinque Terre and Marseille.',
    detail: 'The longer of the two Barcelona routes goes south before it turns for home. The two sea days fall on either side of Sicily and Malta, so the busy ports are never more than three in a row.',
    image: 'taormina', gallery: ['valletta', 'cinque-terre-night', 'rome'], basePrice: 1690,
    days: [at('barcelona', undefined, '18:00', 'Boarding from 12:30'), sea(), at('naples', '08:00', '19:00'), at('taormina', '09:00', '19:00'), at('valletta', '08:00', '18:00'), sea(), at('civitavecchia', '07:00', '19:00'), at('la-spezia', '08:00', '19:00'), at('marseille', '09:00', '17:00'), at('palma', '09:00', '19:00'), at('barcelona', '07:00', undefined, 'Leave the ship by 09:30')],
    goodToKnow: ['Taormina is a tender port. In strong wind the ship calls at Messina instead.', 'Two formal evenings, both on sea days.', 'Can be combined with the seven-night route without changing cabin.'],
  },
  {
    slug: 'adriatic-and-ionian', name: 'Adriatic and Ionian from Trieste', destination: 'mediterranean', ship: 'thalassa',
    summary: 'Ten nights from Trieste through the Dalmatian islands to Kotor, Corfu and Malta, with overnight stays in Valletta and Dubrovnik.',
    detail: 'Thalassa is short enough to turn directly in front of the old town of Kotor, at the end of the bay. Two overnight stays leave time for dinner ashore in Valletta and for the walls of Dubrovnik before the day visitors arrive.',
    image: 'dubrovnik', gallery: ['kotor', 'hvar', 'corfu'], basePrice: 1840,
    days: [at('trieste', undefined, '18:00', 'Boarding from 13:00'), at('hvar', '10:00', '20:00'), at('kotor', '08:00', '17:00'), at('corfu', '09:00', '19:00'), at('valletta', '15:00', undefined, 'Overnight in port'), at('valletta', undefined, '16:00'), sea(), at('dubrovnik', '09:00', undefined, 'Overnight in port'), at('dubrovnik', undefined, '15:00'), sea('At sea, northbound along the Croatian coast'), at('trieste', '07:00', undefined, 'Leave the ship by 09:30')],
    goodToKnow: ['The sail into Kotor starts at about 06:30. Coffee is served on the open deck forward.', 'Venice is two hours from Trieste by train, and we can arrange a hotel before the voyage.', 'Hvar and Kotor are tender ports.'],
  },
  {
    slug: 'cyclades-and-ephesus', name: 'Cyclades, Rhodes and Ephesus', destination: 'greek-islands', ship: 'solenne',
    summary: 'Seven nights from Athens to Mykonos, Santorini, Rhodes, Bodrum and Ephesus, with late departures.',
    detail: 'No sea days and long stays. Solenne leaves Mykonos at eleven at night and Santorini after sunset, when most other ships have already gone. Rhodes is an overnight stop.',
    image: 'santorini', gallery: ['mykonos', 'rhodes', 'santorini-terrace'], basePrice: 2380,
    days: [at('piraeus', undefined, '19:00', 'Boarding from 13:00'), at('mykonos', '08:00', '23:00'), at('santorini', '08:00', '21:30'), at('rhodes', '12:00', undefined, 'Overnight in port'), at('rhodes', undefined, '18:00'), at('bodrum', '08:00', '22:00'), at('kusadasi', '08:00', '18:00'), at('piraeus', '06:30', undefined, 'Leave the ship by 09:00')],
    goodToKnow: ['Santorini and Mykonos can be windy in July and August. The order of ports may change to suit.', 'The Ephesus visit is included in the fare on this route.', 'Solenne has no interior cabins. If you stay ashore for dinner, the last tender leaves thirty minutes before the ship.'],
  },
  {
    slug: 'athens-and-istanbul', name: 'Athens, Istanbul and the Aegean', destination: 'greek-islands', ship: 'solenne',
    summary: 'Nine nights from Athens by way of Santorini, Rhodes and Ephesus, with two days in Istanbul.',
    detail: 'The passage through the Dardanelles takes most of a morning, and the ship arrives in Istanbul from the Sea of Marmara with the old city on the port side. You have the afternoon, the evening and the whole of the next day before departure.',
    image: 'istanbul', gallery: ['santorini-terrace', 'ephesus', 'mykonos'], basePrice: 2790,
    days: [at('piraeus', undefined, '19:00', 'Boarding from 13:00'), at('santorini', '08:00', '20:00'), at('rhodes', '09:00', '19:00'), at('kusadasi', '08:00', '18:00'), sea('At sea and through the Dardanelles'), at('istanbul', '08:00', undefined, 'Overnight in port'), at('istanbul', undefined, '18:00'), sea(), at('mykonos', '08:00', '20:00'), at('piraeus', '06:30', undefined, 'Leave the ship by 09:00')],
    goodToKnow: ['Some nationalities need a visa for Türkiye. Check before you travel.', 'The two sea days have talks on Troy and on Byzantine Istanbul.', 'There are no interior cabins on this route.'],
  },
  {
    slug: 'riviera-and-corsica', name: 'Riviera, Corsica and Liguria', destination: 'french-riviera', ship: 'solenne',
    summary: 'Seven nights from Nice to Ajaccio, Rome, the Cinque Terre, Portofino, Marseille and Monaco.',
    detail: 'Every crossing is short, so the ship is usually in port by eight and rarely moves before evening. The last night is spent alongside in Port Hercule.',
    image: 'villefranche', gallery: ['ajaccio', 'monaco', 'portofino'], basePrice: 2260,
    days: [at('nice', undefined, '19:00', 'Boarding from 13:00 by tender'), at('ajaccio', '08:00', '20:00'), at('civitavecchia', '08:00', '19:00'), at('la-spezia', '08:00', '20:00'), at('portofino', '08:00', '18:00'), at('marseille', '09:00', '20:00'), at('monaco', '09:00', undefined, 'Overnight in port'), at('nice', '06:30', undefined, 'Leave the ship by 09:30')],
    goodToKnow: ['No departure in the week of the Monaco Grand Prix.', 'Portofino is a tender port. In swell the ship calls at Santa Margherita Ligure.', 'The lowest fare already has a window, because Solenne has no interior cabins.'],
  },
  {
    slug: 'four-nights-on-the-riviera', name: 'Four nights on the Riviera', destination: 'french-riviera', ship: 'solenne',
    summary: 'A long weekend from Nice to Portofino, the Cinque Terre and Monaco.',
    detail: 'Our shortest voyage. It works well as a first trip on Solenne or as an addition to a week in Provence. You sail from Villefranche in the evening and are at anchor off Portofino for breakfast.',
    image: 'portofino', gallery: ['cinque-terre-night', 'monaco', 'villefranche'], basePrice: 1280,
    days: [at('nice', undefined, '19:00', 'Boarding from 13:00 by tender'), at('portofino', '08:00', '20:00'), at('la-spezia', '08:00', '20:00'), at('monaco', '09:00', '23:00'), at('nice', '06:30', undefined, 'Leave the ship by 09:30')],
    goodToKnow: ['One suitcase is plenty. There is no formal evening.', 'This is our shortest voyage, and a good way to find out whether you like being at sea.'],
  },
  {
    slug: 'windward-and-dutch-caribbean', name: 'Barbados, Grenada and the ABC islands', destination: 'caribbean', ship: 'aurelia',
    summary: 'Ten nights from San Juan to Barbados, Grenada, Bonaire, Curaçao and the Dominican Republic.',
    detail: 'The route follows the trade winds south to the Windward Islands, then west along the Venezuelan basin. Bonaire and Curaçao lie below the hurricane belt and stay dry when the northern islands have showers.',
    image: 'grenada', gallery: ['bonaire', 'barbados', 'curacao'], basePrice: 1760,
    days: [at('san-juan', undefined, '20:00', 'Boarding from 13:00'), sea(), at('bridgetown', '08:00', '20:00'), at('st-georges', '08:00', '18:00'), sea(), at('kralendijk', '08:00', '18:00'), at('willemstad', '08:00', '18:00'), sea(), at('samana', '08:00', '18:00'), at('puerto-plata', '08:00', '15:00'), at('san-juan', '07:00', undefined, 'Leave the ship by 09:30')],
    goodToKnow: ['Humpback whales are in Samaná Bay from mid-January to late March.', 'Most nationalities need an ESTA or a visa to join the ship in Puerto Rico.', 'Two diving companies in Bonaire hold places for our guests. Bring your certificate.'],
  },
  {
    slug: 'bahamas-and-hispaniola', name: 'Bahamas and the Dominican coast', destination: 'caribbean', ship: 'aurelia',
    summary: 'Seven nights from San Juan to Puerto Plata, Nassau and Samaná, with an overnight stay in Nassau.',
    detail: 'Three ports, two days at sea and one overnight stay. This is the quietest week on Aurelia’s winter schedule and a good choice if the ship itself is the reason you are going.',
    image: 'samana', gallery: ['nassau', 'puerto-plata', 'san-juan'], basePrice: 1140,
    days: [at('san-juan', undefined, '20:00', 'Boarding from 13:00'), at('puerto-plata', '12:00', '19:00'), sea(), at('nassau', '09:00', undefined, 'Overnight in port'), at('nassau', undefined, '16:00'), sea(), at('samana', '08:00', '17:00'), at('san-juan', '07:00', undefined, 'Leave the ship by 09:30')],
    goodToKnow: ['Combines with the ten-night route from San Juan without changing cabin.', 'Most nationalities need an ESTA or a visa to join the ship in Puerto Rico.'],
  },
  {
    slug: 'grenada-and-curacao', name: 'Grenada, Bonaire and Curaçao', destination: 'caribbean', ship: 'solenne',
    summary: 'Seven nights from Bridgetown on our smallest warm-water ship, with two days at sea on the way back.',
    detail: 'Solenne carries 540 guests, so nobody waits for a tender and the beaches do not fill when the ship arrives. The return leg to Barbados runs against the trade winds and takes a day and a half.',
    image: 'curacao', gallery: ['grenada-hills', 'bonaire', 'barbados'], basePrice: 2190,
    days: [at('bridgetown', undefined, '21:00', 'Boarding from 14:00'), at('st-georges', '08:00', '22:00'), sea(), at('kralendijk', '08:00', '22:00'), at('willemstad', '08:00', '17:00'), sea(), sea(), at('bridgetown', '07:00', undefined, 'Leave the ship by 10:00')],
    goodToKnow: ['Snorkelling equipment is free to borrow for the whole voyage.', 'Expect some movement on days six and seven.', 'Outside cabins only: Solenne was built without interior ones.'],
  },
  {
    slug: 'fjords-from-hamburg', name: 'Norwegian fjords from Hamburg', destination: 'norwegian-fjords', ship: 'borealis',
    summary: 'Nine nights from Hamburg to Stavanger, Flåm, Geiranger, Ålesund and Bergen.',
    detail: 'Borealis is 152 metres long and can go to the head of the narrow fjords, where larger ships have to turn earlier. The five Norwegian ports come one after another in the middle of the voyage, with a day at sea before and after.',
    image: 'geiranger', gallery: ['bergen', 'flam', 'alesund'], basePrice: 2090,
    days: [at('hamburg', undefined, '17:00', 'Boarding from 12:00'), sea(), at('stavanger', '08:00', '17:00'), at('flam', '09:00', '18:00'), at('geiranger', '10:00', '20:00'), at('alesund', '08:00', '18:00'), at('bergen', '09:00', undefined, 'Overnight in port'), at('bergen', undefined, '18:00'), sea(), at('hamburg', '08:00', undefined, 'Leave the ship by 10:00')],
    goodToKnow: ['In May and early June the waterfalls are at their fullest.', 'Places on the Flåm railway are limited. We hold them until six weeks before departure.', 'Pack layers. It can be 8 °C in the morning and 20 °C by lunch.'],
  },
  {
    slug: 'lofoten-and-tromso', name: 'Lofoten and Tromsø in midsummer', destination: 'norwegian-fjords', ship: 'borealis',
    summary: 'Twelve nights from Hamburg across the Arctic Circle to Lofoten and Tromsø, returning through Geirangerfjord.',
    detail: 'North of the Arctic Circle the sun does not set between late May and the middle of July. The ship spends three days there, then turns south for Geiranger and Ålesund.',
    image: 'svolvaer', gallery: ['lofoten-harbour', 'leknes', 'bergen'], basePrice: 2990,
    days: [at('hamburg', undefined, '17:00', 'Boarding from 12:00'), sea(), at('bergen', '09:00', '18:00'), sea('At sea, crossing the Arctic Circle in the evening'), at('leknes', '10:00', '20:00'), at('svolvaer', '08:00', '18:00'), at('tromso', '08:00', '18:00'), sea(), at('geiranger', '13:00', '22:00'), at('alesund', '08:00', '18:00'), sea(), sea('At sea, entering the Elbe at night'), at('hamburg', '08:00', undefined, 'Leave the ship by 10:00')],
    goodToKnow: ['Cabin curtains are fully blackout. You will need them.', 'The four sea days include a course in coastal navigation with one of the officers.', 'June and July departures sell out first.'],
  },
  {
    slug: 'northern-lights', name: 'Northern lights from Tromsø', destination: 'norwegian-fjords', ship: 'borealis',
    summary: 'Seven winter nights from Tromsø to Alta, Svolvær and Leknes, in the darkest months of the year.',
    detail: 'The ship stays north of the Arctic Circle for the whole week. Nobody can promise the northern lights, but seven nights and an overnight stay inland at Alta give you a good number of chances. If you wish, the bridge will ring your cabin when they appear.',
    image: 'alta', gallery: ['tromso', 'leknes', 'lofoten-mist'], basePrice: 1890,
    days: [at('tromso', undefined, '20:00', 'Boarding from 13:00'), at('alta', '10:00', undefined, 'Overnight in port'), at('alta', undefined, '16:00'), sea(), at('svolvaer', '09:00', '19:00'), at('leknes', '08:00', '17:00'), at('tromso', '14:00', undefined, 'Overnight in port'), at('tromso', undefined, undefined, 'Leave the ship by 10:00')],
    goodToKnow: ['If no lights are recorded during the voyage, we offer 25% off a second winter sailing.', 'Thermal suits are lent free of charge for shore trips.', 'Daylight lasts from three hours in January to about eleven in early March.'],
  },
  {
    slug: 'baltic-capitals', name: 'Baltic cities from Copenhagen', destination: 'northern-europe', ship: 'halcyon',
    summary: 'Nine nights from Copenhagen to Gdańsk, Riga, Tallinn, Helsinki and Stockholm.',
    detail: 'Five cities in seven days, all of them compact enough to see on foot. Tallinn and Helsinki are only eighty kilometres apart, so the ship is alongside early on both days.',
    image: 'stockholm', gallery: ['riga', 'gdansk', 'helsinki'], basePrice: 1520,
    days: [at('copenhagen', undefined, '18:00', 'Boarding from 12:30'), at('gdansk', '13:00', '23:00'), sea(), at('riga', '08:00', '18:00'), at('tallinn', '10:00', '20:00'), at('helsinki', '07:00', '17:00'), at('stockholm', '10:00', undefined, 'Overnight in port'), at('stockholm', undefined, '15:00'), sea(), at('copenhagen', '08:00', undefined, 'Leave the ship by 10:00')],
    goodToKnow: ['Leaving Stockholm in the afternoon means four hours of archipelago in daylight.', 'Latvia, Estonia and Finland use the euro. Poland, Sweden and Denmark have their own currencies, and cards are accepted almost everywhere.', 'Gdańsk is reached from the port of Gdynia.'],
  },
  {
    slug: 'north-sea-cities', name: 'North Sea cities from Copenhagen', destination: 'northern-europe', ship: 'halcyon',
    summary: 'Eight nights from Copenhagen to Edinburgh, Bruges, Amsterdam and Hamburg.',
    detail: 'A city route with two long approaches: the North Sea Canal into Amsterdam and 110 kilometres of the Elbe up to Hamburg. The return to Copenhagen goes through the Kiel Canal, a slow half day between meadows and bridges.',
    image: 'hamburg', gallery: ['edinburgh', 'bruges', 'amsterdam'], basePrice: 1390,
    days: [at('copenhagen', undefined, '18:00', 'Boarding from 12:30'), sea(), at('edinburgh', '08:00', '20:00'), sea(), at('zeebrugge', '08:00', '18:00'), at('amsterdam', '08:00', '23:00'), at('hamburg', '17:00', undefined, 'Overnight in port'), at('hamburg', undefined, '12:00', 'Afternoon in the Kiel Canal'), { port: 'copenhagen', arrive: '11:00', note: 'Leave the ship by 13:00', via: KIEL_CANAL }],
    goodToKnow: ['The North Sea can be rough in September. Midship cabins on lower decks move least.', 'The Edinburgh stop moves to Newhaven by tender when Rosyth is full.'],
  },
  {
    slug: 'arabian-gulf', name: 'Dubai, Abu Dhabi and Doha', destination: 'arabian-gulf', ship: 'thalassa',
    summary: 'Seven winter nights from Dubai to Abu Dhabi and Doha, with overnight stays in two of the three cities.',
    detail: 'The distances are short and the ship is in port for five of the seven days. Evenings are the best time to be outside, so departures are late and two nights are spent alongside.',
    image: 'dubai', gallery: ['doha', 'abu-dhabi', 'doha-night'], basePrice: 980,
    days: [at('dubai', undefined, undefined, 'Boarding from 14:00. Overnight in port'), at('dubai', undefined, '23:00'), at('abu-dhabi', '08:00', '23:00'), sea(), at('doha', '08:00', undefined, 'Overnight in port'), at('doha', undefined, '20:00'), sea(), at('dubai', '07:00', undefined, 'Leave the ship by 10:00')],
    goodToKnow: ['Daytime temperatures are between 22 and 27 °C from December to March.', 'During Ramadan some restaurants ashore open only after sunset. Service on board does not change.', 'Alcohol is served on board throughout the voyage.'],
  },
  {
    slug: 'society-islands', name: 'Society Islands and Rangiroa', destination: 'south-pacific', ship: 'halcyon',
    summary: 'Ten nights from Papeete to Moorea, Raiatea, Bora Bora and the atoll of Rangiroa.',
    detail: 'The islands are close together and the ship does not hurry. There are three nights at anchor, including two in the lagoon at Bora Bora, and time to swim from the ship’s own platform at the stern when conditions allow.',
    image: 'bora-bora', gallery: ['moorea', 'overwater-deck', 'rangiroa'], basePrice: 2640,
    days: [at('papeete', undefined, undefined, 'Boarding from 15:00. Overnight in port'), at('moorea', '09:00', undefined, 'Overnight at anchor'), at('moorea', undefined, '18:00'), at('raiatea', '08:00', '18:00'), at('bora-bora', '08:00', undefined, 'Overnight at anchor'), at('bora-bora', undefined, undefined, 'Overnight at anchor'), at('bora-bora', undefined, '17:00'), sea(), at('rangiroa', '08:00', '18:00'), at('papeete', '14:00', undefined, 'Overnight in port'), at('papeete', undefined, undefined, 'Leave the ship by 10:00')],
    goodToKnow: ['Flights from Europe to Papeete take about 22 hours with one stop. We recommend arriving a day early.', 'Moorea, Bora Bora and Rangiroa are tender ports.', 'January and February are warm and humid, with short, heavy showers.'],
  },
  {
    slug: 'new-zealand-from-sydney', name: 'New Zealand from Sydney', destination: 'south-pacific', ship: 'halcyon',
    summary: 'Thirteen nights from Sydney to Milford Sound, Dunedin, Nelson and Auckland, with an overnight stay in Auckland.',
    detail: 'The Tasman Sea takes two days in each direction, and this is a voyage for people who like that. In between are the fiords at dawn, two South Island ports and two days in Auckland.',
    image: 'milford-sound', gallery: ['wharariki', 'dunedin', 'sydney'], basePrice: 2980,
    days: [at('sydney', undefined, '18:00', 'Boarding from 12:30'), sea(), sea(), at('milford-sound', '07:00', '10:00', 'Scenic sailing'), at('dunedin', '10:00', '20:00'), sea(), at('nelson', '08:00', '19:00'), sea(), at('auckland', '07:00', undefined, 'Overnight in port'), at('auckland', undefined, '18:00'), sea(), sea(), sea(), at('sydney', '06:30', undefined, 'Leave the ship by 09:30')],
    goodToKnow: ['Both countries need an electronic travel authority for most visitors. Apply at least a week ahead.', 'Food, wood and outdoor boots are inspected on entry to New Zealand.', 'A geologist travels with the ship as far as Dunedin.'],
  },
]

export const itinerary = (slug: string) => ITINERARIES.find((i) => i.slug === slug)
export const nights = (i: Itinerary) => i.days.length - 1

/** Ports in visiting order without consecutive repeats. */
export function portSequence(i: Itinerary): string[] {
  const out: string[] = []
  for (const d of i.days) if (d.port && out[out.length - 1] !== d.port) out.push(d.port)
  return out
}

/** Distinct ports, for search. */
export const portsOf = (i: Itinerary) => [...new Set(portSequence(i))]
export const departurePort = (i: Itinerary) => i.days[0]!.port!
