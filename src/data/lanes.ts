import type { Mode } from './hubs'

export interface Lane {
  id: string
  mode: Mode
  hubs: string[]
  /** Опорные точки [долгота, широта]. Морские линии идут по настоящим судоходным путям, а не через сушу. */
  points: [number, number][]
}

const suez: [number, number][] = [
  [95.2, 6], [80.6, 5.5], [66, 9.5], [52, 12.8], [43.4, 12.5], [38.2, 20], [33.9, 27.2], [32.5, 30], [32.3, 31.6],
  [25, 33.6], [15.2, 35.9], [10.4, 37.8], [2, 37.2], [-5.6, 35.95], [-9.9, 36.8], [-9.9, 43.4], [-5.8, 48.8], [1.3, 50.9], [3.9, 52.0],
]

export const lanes: Lane[] = [
  { id: 'asia-europe', mode: 'ocean', hubs: ['shanghai', 'hong-kong', 'singapore', 'rotterdam'],
    points: [[121.9, 30.9], [122.8, 28.5], [119.4, 24.2], [114.4, 21.9], [110.8, 13], [106, 6], [104.2, 1.3], [102, 2.2], [99.6, 4.6], ...suez] },
  { id: 'gulf', mode: 'ocean', hubs: ['dubai', 'singapore'],
    points: [[55.0, 25.2], [56.5, 26.5], [59.8, 24.2], [66, 17.5], [75, 7.6], [80.6, 5.5]] },
  { id: 'atlantic', mode: 'ocean', hubs: ['rotterdam', 'london', 'new-york'],
    points: [[3.9, 52.0], [1.3, 50.9], [-5.8, 49.2], [-22, 49], [-42, 45], [-60, 41.6], [-73.9, 40.5]] },
  { id: 'pacific', mode: 'ocean', hubs: ['shanghai'],
    points: [[121.9, 30.9], [130.6, 30.6], [146, 37], [165, 43.5], [-175, 46], [-152, 44.5], [-132, 38.5], [-118.3, 33.7]] },
  { id: 'us-panama', mode: 'ocean', hubs: ['new-york'],
    points: [[-73.9, 40.5], [-73.6, 32], [-74.3, 21], [-76, 14], [-79.8, 9.3], [-80, 7], [-92, 11], [-107, 19.5], [-118.3, 33.7]] },
  { id: 'south-atlantic', mode: 'ocean', hubs: ['rotterdam'],
    points: [[-46.3, -24], [-39, -19], [-34, -8], [-26, 8], [-19.5, 20], [-12, 36], [-9.9, 43.4], [-5.8, 48.8]] },
  { id: 'cape', mode: 'ocean', hubs: ['singapore'],
    points: [[104.2, 1.3], [105.4, -6.2], [85, -14], [58, -25], [31.2, -30], [19, -35.4], [8, -22], [-10, 0], [-18.6, 15], [-17, 28], [-9.9, 36.8]] },
  { id: 'oceania', mode: 'ocean', hubs: ['singapore'],
    points: [[104.2, 1.3], [108.5, -3.5], [117, -8.2], [128, -10], [142, -10.6], [147, -17], [154, -27], [151.4, -33.9]] },
  { id: 'air-fra-sha', mode: 'air', hubs: ['frankfurt', 'shanghai'], points: [[8.57, 50.03], [121.8, 31.15]] },
  { id: 'air-fra-nyc', mode: 'air', hubs: ['frankfurt', 'new-york'], points: [[8.57, 50.03], [-73.8, 40.65]] },
  { id: 'air-lon-dxb', mode: 'air', hubs: ['london', 'dubai'], points: [[-0.45, 51.47], [55.3, 25.2]] },
  { id: 'air-hkg-dxb', mode: 'air', hubs: ['hong-kong', 'dubai'], points: [[113.9, 22.3], [55.3, 25.2]] },
  { id: 'air-sin-lon', mode: 'air', hubs: ['singapore', 'london'], points: [[103.95, 1.35], [-0.45, 51.47]] },
  { id: 'air-hkg-lax', mode: 'air', hubs: ['hong-kong'], points: [[113.9, 22.3], [-118.4, 33.9]] },
  { id: 'air-fra-jnb', mode: 'air', hubs: ['frankfurt'], points: [[8.57, 50.03], [28.2, -26.1]] },
  // Срединный коридор: Китай, Казахстан, Каспий, Кавказ, Турция, Центральная Европа
  { id: 'rail-middle-corridor', mode: 'rail', hubs: ['shanghai', 'frankfurt', 'rotterdam'],
    points: [[121.4, 31.2], [113.6, 34.8], [108.95, 34.3], [103.8, 36.1], [87.6, 43.8], [80.4, 44.2], [69.6, 42.3], [65.5, 44.8], [51.2, 43.6], [49.9, 40.4], [44.8, 41.7], [40, 39.9], [32.9, 39.9], [29, 41], [23.3, 42.7], [19, 47.5], [11, 49.4], [6.8, 51.4], [4.4, 51.9]] },
]
