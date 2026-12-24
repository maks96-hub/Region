import type { PhotoName } from './photos'

export interface Service {
  slug: string
  index?: string
  name: string
  /** Короткое описание из брифа */
  summary: string
  /** Развёрнутый абзац для главной */
  detail: string
  photo: PhotoName
  photoAlt: string
  secondPhoto: PhotoName
  secondAlt: string
  heading: string
  intro: string[]
  specs: [label: string, value: string][]
  fits: string[]
  avoid: string
  steps: [title: string, text: string][]
  lanes?: [from: string, to: string, time: string][]
}

export const services: Service[] = [
  {
    slug: 'ocean', index: '01', name: 'Ocean Freight',
    summary: 'International container shipping, FCL and LCL solutions, and global maritime transportation.',
    detail: 'Space is contracted with several carriers on every main lane, so a cancelled sailing means a different ship and not a lost month.',
    photo: 'ocean-aerial', photoAlt: 'Loaded container ship seen from directly above, crossing deep blue water',
    secondPhoto: 'ship-side', secondAlt: 'Container ship under way with containers stacked to the bridge',
    heading: 'Full and shared containers, booked across several carriers',
    intro: [
      'Most of the world’s cargo still moves by sea, and most of the trouble happens before the ship leaves. We start with the cut-off dates and work back to your factory gate: equipment release, packing, export papers, gate-in.',
      'Shared containers are consolidated in our own warehouses in Shanghai, Singapore and Rotterdam. Your cargo is never handed to a third party for loading.',
    ],
    specs: [['Equipment', '20′, 40′, 40′ high cube, reefer, open top, flat rack'], ['Smallest booking', 'LCL from 1 m³'], ['Reefer range', '−30 to +30 °C'], ['Documents', 'Sea waybill, original or electronic bill of lading']],
    fits: ['Cargo above 2 m³ with a planned delivery date', 'Heavy or bulky goods where weight rules out air', 'Steady monthly volumes that deserve a contract rate'],
    avoid: 'If the goods are needed inside three weeks, ask us about rail or a sea-air routing through Dubai.',
    steps: [['Booking', 'Carrier, sailing and equipment confirmed within one working day.'], ['Origin', 'Pick-up, packing, weighing and export clearance.'], ['At sea', 'Vessel position and ETA checked daily, changes explained.'], ['Arrival', 'Import clearance before discharge, then delivery to your dock.']],
    lanes: [['Shanghai', 'Rotterdam', '30–36 days'], ['Singapore', 'New York', '28–33 days'], ['Hong Kong', 'Los Angeles', '15–19 days'], ['Santos', 'Rotterdam', '17–21 days']],
  },
  {
    slug: 'air', index: '02', name: 'Air Freight',
    summary: 'Time-sensitive international cargo transportation with optimized delivery routes.',
    detail: 'A direct flight when the deadline is fixed, a two-leg routing when the budget is. We price both and tell you what the difference buys.',
    photo: 'aircraft-dusk', photoAlt: 'Aircraft on final approach at dusk, landing lights on above the runway',
    secondPhoto: 'apron-sunset', secondAlt: 'Aircraft being serviced on the apron at sunset',
    heading: 'Direct flights and two-leg routings, priced side by side',
    intro: [
      'An urgent shipment has one question attached to it: which flight, and what happens if it misses. Every air booking comes with a named flight, a latest acceptance time and the next departure we would fall back to.',
      'Cargo is screened and built onto pallets by our own teams in Frankfurt, Hong Kong and London, which removes a handover and usually half a day.',
    ],
    specs: [['Door to door', '2–5 days on main lanes'], ['Smallest booking', '45 kg chargeable weight'], ['Temperature control', '−20, +2 to +8, +15 to +25 °C'], ['Special handling', 'Dangerous goods, valuables, oversized pieces']],
    fits: ['Launch stock, spare parts and samples', 'Pharmaceuticals and other temperature-controlled goods', 'High-value cargo where stock in transit is expensive'],
    avoid: 'For dense, low-value goods the freight can cost more than the margin. We will say so in the quote.',
    steps: [['Quote', 'Two routings with cost, transit time and emissions.'], ['Acceptance', 'Pick-up, screening and pallet build-up.'], ['Uplift', 'Departure and arrival confirmed by flight number.'], ['Delivery', 'Clearance on arrival and same-day road delivery near the hub.']],
    lanes: [['Hong Kong', 'London', '2–3 days'], ['Frankfurt', 'New York', '2 days'], ['Shanghai', 'Frankfurt', '3 days'], ['Dubai', 'Nairobi', '1–2 days']],
  },
  {
    slug: 'road', index: '03', name: 'Road Freight',
    summary: 'Reliable cross-border transportation and international road distribution.',
    detail: 'Full trailers, part loads and groupage across Europe, North America and the Gulf, with the same team on both sides of the border.',
    photo: 'truck-desert', photoAlt: 'Long-haul truck and trailer on an open plain at golden hour',
    secondPhoto: 'truck-dusk', secondAlt: 'Trailer on the motorway at dusk',
    heading: 'Cross-border trailers with one team on both sides',
    intro: [
      'A truck loses time at borders, at badly planned docks and on empty kilometres. We book delivery windows before departure, send customs entries while the trailer is still rolling and pair loads so the return leg is paid for.',
      'Our carriers are vetted in person and re-checked every year for insurance, driver hours and vehicle age.',
    ],
    specs: [['Services', 'Full load, part load, groupage, dedicated fleet'], ['Vehicles', 'Curtain-sider, box, reefer, mega trailer'], ['Vehicle tracking', 'Position every 15 minutes'], ['Average fleet age', '3.8 years, Euro VI or newer']],
    fits: ['Regional distribution within one to four days', 'Collections from ports, airports and rail terminals', 'Loads that need a fixed delivery window'],
    avoid: 'Above roughly 700 km on a rail corridor, a swap body by train is often cheaper and emits far less.',
    steps: [['Planning', 'Route, vehicle and dock slots agreed in advance.'], ['Loading', 'Driver, plate and seal number sent to you.'], ['Border', 'Entries lodged before the truck arrives.'], ['Proof', 'Signed delivery note in your account within the hour.']],
    lanes: [['Rotterdam', 'Milan', '2 days'], ['Frankfurt', 'Madrid', '3 days'], ['London', 'Paris', '1–2 days'], ['Dubai', 'Riyadh', '2 days']],
  },
  {
    slug: 'rail', index: '04', name: 'Rail Freight',
    summary: 'Efficient intercontinental rail transportation connecting major industrial and commercial regions.',
    detail: 'Scheduled block trains between China and Europe through the Middle Corridor. Around ten days sooner than ocean, at a small share of the cost of air.',
    photo: 'train-freight', photoAlt: 'Freight locomotive hauling a long line of wagons under heavy clouds',
    secondPhoto: 'gantry-blue', secondAlt: 'Blue gantry crane lifting containers at an inland rail terminal',
    heading: 'Block trains between China and Europe, on a published timetable',
    intro: [
      'Rail fills the gap between a ship that is too slow and an aircraft that is too expensive. Containers leave Xi’an on fixed days, cross the Caspian by ferry and reach Duisburg without being opened.',
      'Within Europe, we move swap bodies and containers overnight between ports and inland terminals, with trucks only for the first and last kilometres.',
    ],
    specs: [['China to Europe', '22–26 days terminal to terminal'], ['Departures', '3 a week westbound, 2 eastbound'], ['Units', '40′ high cube, 45′, swap bodies, reefer'], ['Smallest booking', 'LCL from 2 m³']],
    fits: ['Electronics, automotive parts and machinery', 'Seasonal goods that missed the ship', 'Port-to-inland moves above 300 km'],
    avoid: 'Lithium batteries and some food products face restrictions in transit countries. Check with us before packing.',
    steps: [['Slot', 'Wagon space confirmed on a named departure.'], ['Terminal', 'Container gated in, sealed and pre-cleared.'], ['Transit', 'Position reported at each border and at the Caspian ports.'], ['Last leg', 'Transfer to road or barge at the European terminal.']],
    lanes: [['Xi’an', 'Duisburg', '22–26 days'], ['Rotterdam', 'Milan', '2 days'], ['Duisburg', 'Budapest', '2 days'], ['Hamburg', 'Vienna', '1–2 days']],
  },
  {
    slug: 'warehousing', name: 'Warehousing and distribution',
    summary: 'Bonded and general storage, order picking and regional distribution from 23 sites.',
    detail: 'Stock held close to the port or the customer, counted continuously and visible in the same account as your shipments.',
    photo: 'warehouse-highbay', photoAlt: 'High-bay warehouse aisle lined with pallets',
    secondPhoto: 'warehouse-aisle', secondAlt: 'Warehouse aisle under rows of ceiling lights',
    heading: 'Storage and order picking, a short drive from the port',
    intro: [
      'A warehouse should shorten your lead time, so ours stand where cargo already changes hands: beside the terminal in Rotterdam, in the free zone in Dubai, on the airport ring in Frankfurt.',
      'Automated high-bay stores handle full pallets. People and picking robots handle everything smaller, and each order is weighed before the carton is closed.',
    ],
    specs: [['Network', '23 sites, 410,000 m²'], ['Stock accuracy', 'Cycle-counted weekly'], ['Order cut-off', '18:00 for same-day dispatch'], ['Storage classes', 'Ambient, chilled, bonded, high-value']],
    fits: ['Importers who want duty deferred until sale', 'Online and retail orders shipped from one stock', 'Postponement: labelling, kitting, final assembly'],
    avoid: 'Very small stock-holdings are usually cheaper with a parcel fulfilment specialist.',
    steps: [['Set-up', 'Item data, label rules and integrations tested.'], ['Inbound', 'Unloaded, checked and booked within 24 hours.'], ['Picking', 'Orders released continuously until cut-off.'], ['Dispatch', 'Carrier chosen by promise date and cost.']],
  },
  {
    slug: 'customs', name: 'Customs clearance',
    summary: 'Import, export and transit declarations handled by licensed brokers in each country.',
    detail: 'Papers are checked before departure, while a wrong commodity code is still a correction and not a fine.',
    photo: 'container-wall', photoAlt: 'Wall of closed shipping containers in many colours',
    secondPhoto: 'terminal-aerial', secondAlt: 'Container terminal in Singapore from the air',
    heading: 'Declarations checked before the cargo leaves',
    intro: [
      'Customs delays rarely start at the border. They start with an invoice that says “spare parts”, a weight that does not match, or a certificate nobody asked for.',
      'Our brokers read the documents at booking, assign the codes and tell you what is missing. By the time the ship is at sea, the import entry is ready to file.',
    ],
    specs: [['Coverage', 'Own brokers in 31 countries'], ['Regimes', 'Import, export, transit, bonded, temporary admission'], ['Pre-arrival filing', 'Up to 5 days ahead'], ['Records', 'Audit file kept for 10 years']],
    fits: ['First shipments into a new market', 'Products with several possible tariff codes', 'Companies that want one audit trail for all countries'],
    avoid: 'We do not give legal advice on sanctions. When a case needs a lawyer, we stop and say so.',
    steps: [['Review', 'Codes, origin and licences checked at booking.'], ['Filing', 'Entry lodged before arrival.'], ['Release', 'Duties paid from your account or ours.'], ['Archive', 'Every document stored against the shipment.']],
  },
  {
    slug: 'door-to-door', name: 'Door-to-door delivery',
    summary: 'One contract from the sender’s dock to the receiver’s, across every mode in between.',
    detail: 'We collect, clear, carry and deliver under a single booking, with one operator answering for the whole route.',
    photo: 'van-loading', photoAlt: 'Driver unloading cartons from a delivery van in the evening',
    secondPhoto: 'trailers-aerial', secondAlt: 'Rows of trailers parked at a distribution centre, seen from above',
    heading: 'One booking from the factory dock to the front door',
    intro: [
      'Door to door sounds simple and usually involves seven companies. We contract all of them, so you deal with one operator and one invoice.',
      'The route is built backwards from the delivery date. If a leg runs late, the operator can change the next one without asking you to rebook.',
    ],
    specs: [['Terms', 'EXW to DDP, all Incoterms 2020'], ['Coverage', '120+ countries'], ['Delivery options', 'Tail lift, two-person, timed, inside delivery'], ['Proof', 'Signature and photo']],
    fits: ['Companies without their own logistics team', 'Trade-fair and project cargo with fixed dates', 'Direct delivery to stores or end customers'],
    avoid: 'If you already hold strong contracts for one leg, keep it and let us build around it.',
    steps: [['Brief', 'You give two addresses and a date.'], ['Plan', 'We return a route, a price and a fallback.'], ['Move', 'One operator follows every leg.'], ['Handover', 'Delivery confirmed with signature and photo.']],
  },
]

export const findService = (slug?: string) => services.find((s) => s.slug === slug)
