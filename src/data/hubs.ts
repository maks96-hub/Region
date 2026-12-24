export type Mode = 'ocean' | 'air' | 'road' | 'rail'

export interface Hub {
  id: string
  city: string
  country: string
  region: string
  lon: number
  lat: number
  timeZone: string
  modes: Mode[]
  /** Чем занимается узел: одна фраза без рекламы */
  role: string
  facts: [label: string, value: string][]
}

/** Главные узлы сети: на них можно навести курсор */
export const hubs: Hub[] = [
  {
    id: 'rotterdam', city: 'Rotterdam', country: 'Netherlands', region: 'Northern Europe', lon: 4.3, lat: 51.92, timeZone: 'Europe/Amsterdam',
    modes: ['ocean', 'rail', 'road'],
    role: 'Main European gateway. Deep-sea arrivals are split here between barge, rail and road within a day of discharge.',
    facts: [['Rail departures', '38 a week'], ['Bonded storage', '64,000 m²']],
  },
  {
    id: 'london', city: 'London', country: 'United Kingdom', region: 'Northern Europe', lon: -0.45, lat: 51.47, timeZone: 'Europe/London',
    modes: ['air', 'road'],
    role: 'Air cargo and customs desk for UK trade, with a cross-Channel trailer service to the Benelux hubs.',
    facts: [['Customs cut-off', '21:30 daily'], ['Trailer crossings', '46 a week']],
  },
  {
    id: 'frankfurt', city: 'Frankfurt', country: 'Germany', region: 'Central Europe', lon: 8.57, lat: 50.03, timeZone: 'Europe/Berlin',
    modes: ['air', 'rail', 'road'],
    role: 'Continental air hub. Night consolidation feeds road services to 19 European countries by morning.',
    facts: [['Freighter slots', '22 a week'], ['Temperature range', '−20 to +25 °C']],
  },
  {
    id: 'new-york', city: 'New York', country: 'United States', region: 'North America', lon: -74.0, lat: 40.67, timeZone: 'America/New_York',
    modes: ['ocean', 'air', 'road'],
    role: 'Entry point for the US East Coast, with drayage and transloading ten minutes from the terminal gate.',
    facts: [['Ocean sailings', '9 a week'], ['Cross-dock doors', '112']],
  },
  {
    id: 'dubai', city: 'Dubai', country: 'United Arab Emirates', region: 'Middle East', lon: 55.06, lat: 25.01, timeZone: 'Asia/Dubai',
    modes: ['ocean', 'air', 'road'],
    role: 'Sea-air transfer point between Asia, East Africa and Europe. Cargo changes mode in under eight hours.',
    facts: [['Sea-air transfer', 'under 8 h'], ['Free-zone storage', '41,000 m²']],
  },
  {
    id: 'singapore', city: 'Singapore', country: 'Singapore', region: 'Southeast Asia', lon: 103.75, lat: 1.27, timeZone: 'Asia/Singapore',
    modes: ['ocean', 'air', 'road'],
    role: 'Transhipment centre for Southeast Asia and Oceania, and our regional control tower for ocean schedules.',
    facts: [['Feeder ports', '31 connected'], ['Ocean sailings', '27 a week']],
  },
  {
    id: 'hong-kong', city: 'Hong Kong', country: 'Hong Kong SAR', region: 'East Asia', lon: 114.1, lat: 22.32, timeZone: 'Asia/Hong_Kong',
    modes: ['ocean', 'air', 'road'],
    role: 'Air export hub for Greater Bay Area electronics, with screened road feeders from Shenzhen and Dongguan.',
    facts: [['Freighter slots', '34 a week'], ['Road feeders', '60 a day']],
  },
  {
    id: 'shanghai', city: 'Shanghai', country: 'China', region: 'East Asia', lon: 121.85, lat: 31.0, timeZone: 'Asia/Shanghai',
    modes: ['ocean', 'air', 'rail', 'road'],
    role: 'Largest origin in the network. Factory pick-up, consolidation and export clearance under one team.',
    facts: [['Ocean sailings', '41 a week'], ['Rail to Europe', '22–26 days']],
  },
]

/** Остальные точки сети: просто огни на карте */
export const minorHubs: [lon: number, lat: number][] = [
  [-118.2, 33.75], [-95.0, 29.7], [-79.5, 9.0], [-46.3, -23.95], [-87.8, 41.9], [-123.1, 49.25], [-99.1, 19.4], [-58.4, -34.6], [-81.1, 32.1],
  [139.75, 35.6], [129.05, 35.1], [120.3, 22.6], [106.75, 10.75], [100.9, 13.1], [72.9, 18.95], [80.3, 13.1], [79.85, 6.95], [106.85, -6.1],
  [151.2, -33.95], [144.9, -37.85], [31.0, -29.9], [39.65, -4.05], [3.4, 6.45], [-5.9, 35.9], [32.3, 31.25], [29.0, 41.0], [9.9, 53.55], [4.4, 51.3],
  [2.15, 41.35], [8.9, 44.4], [18.65, 54.35], [37.6, 55.75], [76.9, 43.25], [108.95, 34.3], [39.2, 21.45], [51.55, 25.0], [174.8, -36.85], [-34.9, -8.05],
]
