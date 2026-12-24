export type DestinationId =
  | 'mediterranean'
  | 'caribbean'
  | 'norwegian-fjords'
  | 'greek-islands'
  | 'french-riviera'
  | 'arabian-gulf'
  | 'northern-europe'
  | 'south-pacific'

export type CabinId = 'interior' | 'ocean-view' | 'balcony' | 'premium' | 'royal'
export type ShipId = 'aurelia' | 'thalassa' | 'halcyon' | 'solenne' | 'borealis'

export interface Port {
  id: string
  name: string
  country: string
  /** Longitude, latitude of the berth or anchorage. */
  at: [number, number]
  /** Points between the open sea and the berth, for rivers and canals. */
  via?: [number, number][]
  image: string
  /** Two sentences at most: where the ship berths and what is close by. */
  info: string
  /** One thing worth doing with a day ashore. */
  tip: string
  tender?: boolean
}

export interface Stop {
  /** Port id, or null for a day at sea. */
  port: string | null
  arrive?: string
  depart?: string
  note?: string
  /** Forced track into this port, used for canals. */
  via?: [number, number][]
}

export interface Itinerary {
  slug: string
  name: string
  destination: DestinationId
  ship: ShipId
  /** One entry per day; the last entry is the day you leave the ship. */
  days: Stop[]
  summary: string
  detail: string
  image: string
  gallery: string[]
  /** Interior or lowest cabin, per person in a shared cabin, low season, in euros. */
  basePrice: number
  goodToKnow: string[]
}

export interface Destination {
  id: DestinationId
  name: string
  image: string
  gallery: string[]
  /** One line for cards. */
  line: string
  intro: string
  season: string
  weather: string
  facts: { label: string; value: string }[]
  notes: { title: string; text: string }[]
}

export interface Ship {
  id: ShipId
  name: string
  image: string
  gallery: string[]
  model: string
  modelLength: number
  line: string
  intro: string
  built: number
  length: number
  beam: number
  tonnage: number
  decks: number
  guests: number
  crew: number
  cabins: number
  speed: number
  restaurants: { name: string; text: string }[]
  entertainment: { name: string; text: string }[]
  cabinTypes: { id: CabinId; count: number }[]
  regions: string
  hotspots: { id: string; label: string; text: string; at: [number, number, number]; view: [number, number, number] }[]
}

export interface Cabin {
  id: CabinId
  name: string
  image: string
  gallery: string[]
  line: string
  intro: string
  area: string
  balcony: string | null
  guests: string
  beds: string
  amenities: string[]
  included: string[]
  /** Multiplier on the itinerary base price. */
  factor: number
  suits: string
}
