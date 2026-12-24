import type { Mode } from './hubs'

export interface Milestone { title: string; place: string; day: number; hour: string; note?: string }
export interface Shipment {
  id: string
  mode: Mode
  vehicle: string
  cargo: string
  weight: string
  from: { city: string; code: string }
  to: { city: string; code: string }
  status: 'In transit' | 'Customs clearance' | 'Delayed' | 'Delivered'
  /** Доля пройденного пути, 0..1 */
  progress: number
  /** Плановая дата и текущая оценка: смещение в днях от сегодняшнего дня */
  planned: number
  eta: number
  note: string
  route: [lon: number, lat: number][]
  milestones: Milestone[]
}

/** Учебные данные. Даты считаются от сегодняшнего дня, поэтому пример никогда не устаревает. */
export const shipments: Shipment[] = [
  {
    id: 'NXR-482-7190', mode: 'ocean', vehicle: 'Nexora Meridian, voyage 418W', cargo: 'Industrial pumps, 3 × 40′ HC', weight: '61,420 kg',
    from: { city: 'Shanghai', code: 'CNSHA' }, to: { city: 'Rotterdam', code: 'NLRTM' }, status: 'In transit', progress: 0.62, planned: 13, eta: 13,
    note: 'Vessel is on schedule in the Red Sea. Import papers are complete.',
    route: [[121.9, 30.9], [122.8, 28.5], [119.4, 24.2], [114.4, 21.9], [110.8, 13], [106, 6], [104.2, 1.3], [99.6, 4.6], [95.2, 6], [80.6, 5.5], [66, 9.5], [52, 12.8], [43.4, 12.5], [38.2, 20], [33.9, 27.2], [32.4, 30.6], [25, 33.6], [15.2, 35.9], [10.4, 37.8], [2, 37.2], [-5.6, 35.95], [-9.9, 36.8], [-9.9, 43.4], [-5.8, 48.8], [1.3, 50.9], [3.9, 52]],
    milestones: [
      { title: 'Collected from shipper', place: 'Suzhou, China', day: -25, hour: '09:15' }, { title: 'Gate-in at terminal', place: 'Shanghai Yangshan', day: -23, hour: '21:40' },
      { title: 'Vessel departed', place: 'Shanghai', day: -21, hour: '04:10' }, { title: 'Passed Singapore Strait', place: 'Singapore', day: -13, hour: '17:25' },
      { title: 'In the Red Sea', place: 'Position update', day: 0, hour: '06:00', note: 'Current position' }, { title: 'Arrival and discharge', place: 'Rotterdam Maasvlakte', day: 11, hour: '14:00' }, { title: 'Delivery', place: 'Eindhoven, Netherlands', day: 13, hour: '10:00' },
    ],
  },
  {
    id: 'NXR-905-3316', mode: 'air', vehicle: 'Flight NX 0381', cargo: 'Medical sensors, 4 pallets', weight: '1,186 kg',
    from: { city: 'Hong Kong', code: 'HKG' }, to: { city: 'London', code: 'LHR' }, status: 'Customs clearance', progress: 0.9, planned: 1, eta: 1,
    note: 'Entry lodged before landing. Release is expected this afternoon.',
    route: [[113.9, 22.3], [96, 36], [74, 47], [48, 54.5], [22, 55.5], [-0.45, 51.47]],
    milestones: [
      { title: 'Collected from shipper', place: 'Shenzhen, China', day: -2, hour: '16:20' }, { title: 'Screened and palletised', place: 'Hong Kong', day: -2, hour: '23:05' }, { title: 'Departed', place: 'Hong Kong', day: -1, hour: '02:45' },
      { title: 'Landed', place: 'London', day: -1, hour: '07:55' }, { title: 'Customs clearance', place: 'London', day: 0, hour: '09:30', note: 'In progress' }, { title: 'Delivery', place: 'Reading, United Kingdom', day: 1, hour: '09:00' },
    ],
  },
  {
    id: 'NXR-217-6604', mode: 'rail', vehicle: 'Block train XD 1172', cargo: 'Automotive harnesses, 2 × 40′ HC', weight: '27,900 kg',
    from: { city: 'Xi’an', code: 'CNSIA' }, to: { city: 'Duisburg', code: 'DEDUI' }, status: 'Delayed', progress: 0.47, planned: 11, eta: 13,
    note: 'Strong wind has closed the Caspian ferry. The next crossing is tomorrow, so the arrival date moves by two days.',
    route: [[108.95, 34.3], [103.8, 36.1], [87.6, 43.8], [80.4, 44.2], [69.6, 42.3], [65.5, 44.8], [51.2, 43.6], [49.9, 40.4], [44.8, 41.7], [40, 39.9], [32.9, 39.9], [29, 41], [23.3, 42.7], [19, 47.5], [11, 49.4], [6.8, 51.4]],
    milestones: [
      { title: 'Gate-in at rail terminal', place: 'Xi’an, China', day: -12, hour: '13:30' }, { title: 'Train departed', place: 'Xi’an', day: -11, hour: '22:15' }, { title: 'Border crossed', place: 'Khorgos, Kazakhstan', day: -7, hour: '08:50' },
      { title: 'Waiting for ferry', place: 'Aktau, Kazakhstan', day: 0, hour: '05:20', note: 'Weather delay' }, { title: 'Ferry to Baku', place: 'Caspian Sea', day: 1, hour: '12:00' }, { title: 'Arrival at terminal', place: 'Duisburg, Germany', day: 13, hour: '06:30' },
    ],
  },
  {
    id: 'NXR-330-8451', mode: 'road', vehicle: 'Trailer NL-48-RVB', cargo: 'Retail fixtures, 33 pallets', weight: '14,300 kg',
    from: { city: 'Frankfurt', code: 'DEFRA' }, to: { city: 'Madrid', code: 'ESMAD' }, status: 'Delivered', progress: 1, planned: -1, eta: -1,
    note: 'Signed for by the receiver. The delivery note is in your account.',
    route: [[8.57, 50.03], [6.2, 49.1], [4.9, 46.3], [2.1, 45.7], [-0.6, 44.8], [-1.8, 43.3], [-3.7, 42.3], [-3.7, 40.4]],
    milestones: [
      { title: 'Loaded', place: 'Frankfurt, Germany', day: -4, hour: '14:10' }, { title: 'Border crossed', place: 'Saarbrücken', day: -4, hour: '17:55' }, { title: 'Overnight stop', place: 'Lyon, France', day: -3, hour: '21:30' },
      { title: 'Border crossed', place: 'Irún, Spain', day: -2, hour: '15:05' }, { title: 'Delivered', place: 'Madrid, Spain', day: -1, hour: '08:40', note: 'Signed for' },
    ],
  },
]
