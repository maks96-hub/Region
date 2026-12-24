import type { Quality, Settings } from '../core/types';

export interface QualityProfile {
  dpr: number; shadow: number; shadowRange: number; ao: boolean; aoHalf: boolean; bloom: boolean; msaa: number; smaa: boolean;
  density: number; grass: number; lodNear: number; ahead: number; weather: number; clouds: number; traffic: number; reflect: number;
}

const P: Record<Quality, QualityProfile> = {
  low: { dpr: 0.8, shadow: 1024, shadowRange: 70, ao: false, aoHalf: true, bloom: true, msaa: 0, smaa: true, density: 0.5, grass: 0, lodNear: 0, ahead: 6, weather: 1500, clouds: 2, traffic: 3, reflect: 64 },
  medium: { dpr: 1, shadow: 2048, shadowRange: 95, ao: true, aoHalf: true, bloom: true, msaa: 0, smaa: true, density: 0.8, grass: 2600, lodNear: 1, ahead: 8, weather: 3500, clouds: 3, traffic: 5, reflect: 64 },
  high: { dpr: 1.5, shadow: 4096, shadowRange: 120, ao: true, aoHalf: false, bloom: true, msaa: 4, smaa: false, density: 1, grass: 5200, lodNear: 1, ahead: 10, weather: 7000, clouds: 5, traffic: 7, reflect: 128 },
};

export function qualityProfile(v: Settings['video']): QualityProfile {
  const p = { ...P[v.quality] };
  p.ao = p.ao && v.ao; p.bloom = p.bloom && v.bloom; p.ahead = Math.max(4, Math.round(p.ahead * v.viewDistance));
  p.weather = Math.round(p.weather * v.particles);
  return p;
}
