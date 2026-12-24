/** Отношение сторон каждого кадра: нужно, чтобы страница не прыгала во время загрузки */
export const photos = {
  'ocean-aerial': 1.504, 'port-tugs': 1.499, 'terminal-aerial': 1.499, 'ship-side': 0.8, 'aircraft-dusk': 1.5, 'apron-front': 1.499, 'apron-sunset': 1.499,
  'truck-desert': 1.926, 'truck-mountains': 1.508, 'truck-dusk': 0.667, 'trailers-aerial': 1.501, 'train-freight': 1.696, 'gantry-blue': 1.499,
  'warehouse-racks': 1.503, 'warehouse-highbay': 1.5, 'warehouse-aisle': 0.75, 'container-wall': 1.383, 'van-loading': 0.667, 'ops-office': 1.499, 'wind-hills': 1.5,
} as const
export type PhotoName = keyof typeof photos
