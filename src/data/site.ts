export const nav = [
  { label: 'About Us', to: '/#about' },
  { label: 'Solutions', to: '/#solutions', menu: true },
  { label: 'Global Network', to: '/#network' },
  { label: 'Sustainability', to: '/sustainability' },
  { label: 'Contact', to: '/#contact' },
]

/** Контакты вымышленные: домен .example нельзя зарегистрировать */
export const contact = {
  email: 'freight@nexora.example',
  phone: '+00 555 0142 000',
  office: ['Nexora House', 'Wilhelmina Pier, Rotterdam'],
}

export const social = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/' },
  { label: 'YouTube', href: 'https://www.youtube.com/' },
  { label: 'X', href: 'https://x.com/' },
]

export const commitments = [
  { title: 'Global transportation coverage', text: 'We reach 120 countries through our own offices and through agents we have audited in person. You sign one contract and receive one invoice.' },
  { title: 'Integrated multimodal logistics', text: 'Ocean, air, road and rail are planned at the same desk. If a vessel slips, the planner who sees it can also book the train.' },
  { title: 'Advanced shipment visibility', text: 'Position, milestones and documents update as events are scanned. When an arrival date moves, the reason comes with it.' },
  { title: 'Dedicated logistics specialists', text: 'A named operator runs your account from booking to proof of delivery. After hours, the duty desk works from the same file.' },
  { title: 'Optimized supply chains', text: 'Every quarter we review your lanes together: what ran late, what was overpaid and what could travel on a slower, cheaper mode.' },
  { title: 'Reliable customs coordination', text: 'Licensed brokers check commodity codes and papers before departure, while a mistake is still cheap to fix.' },
]

export const stats = [
  { value: 120, suffix: '+', label: 'Countries connected' },
  { value: 85, suffix: '+', label: 'Global logistics hubs' },
  { text: '24/7', label: 'Shipment visibility' },
  { value: 15000, suffix: '+', label: 'Annual shipments' },
] as const

export const history = [
  ['1994', 'Two people in Rotterdam start arranging barge space for flower-bulb exporters.'],
  ['2003', 'Singapore opens. For the first time, one team handles both ends of a voyage.'],
  ['2012', 'The first scheduled block train leaves Xi’an with 41 of our containers.'],
  ['2021', 'Planning for all four modes moves to a single operations desk.'],
]

export const scenes = [
  { photo: 'terminal-aerial', focus: '50%', alt: 'Container terminal in Singapore seen from the air', day: 1, place: 'Singapore', short: 'Terminal', text: 'An order is split in two. Eleven containers will go by sea, two urgent pallets by air.' },
  { photo: 'apron-front', focus: '50%', alt: 'Four-engine aircraft taxiing towards the camera', day: 2, place: 'Frankfurt', short: 'Aircraft', text: 'The pallets land at 05:40 and clear customs before the ship has left the strait.' },
  { photo: 'port-tugs', focus: '74%', alt: 'Tugs guiding a loaded container ship into port', day: 27, place: 'Rotterdam', short: 'Vessel', text: 'Tugs bring the vessel alongside. Our terminal team already holds the release.' },
  { photo: 'train-freight', focus: '82%', alt: 'Freight train on the main line', day: 28, place: 'Rhine corridor', short: 'Train', text: 'The inland leg goes by rail, overnight and off the motorway.' },
  { photo: 'truck-mountains', focus: '76%', alt: 'Truck on a mountain road', day: 29, place: 'Over the pass', short: 'Truck', text: 'Two containers continue by road, because the last factory has no siding.' },
  { photo: 'warehouse-racks', focus: '70%', alt: 'High pallet racks under strip lights', day: 30, place: 'Distribution centre', short: 'Warehouse', text: 'Everything is booked into stock, and the buyer receives one invoice for the whole order.' },
] as const
