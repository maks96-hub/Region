import type { BiomeId } from '../core/types';
import { clamp01, fbm2, noise2, ridge2, smoothstep, TAU } from '../core/math';

/**
 * Рельеф каждого биома: высота относительно дороги в точке (s — вдоль, u — вбок).
 * Именно эти функции делают каньон каньоном, а побережье побережьем.
 */
type Relief = (s: number, u: number, au: number, road: number) => number;

export const RELIEF: Record<BiomeId, Relief> = {
  countryside: (s, u, au) => (fbm2(s / 230, u / 230, 3) - 0.42) * 44 * smoothstep(18, 170, au) + (noise2(s / 34, u / 34) - 0.5) * 2.2,
  mountains: (s, u, au) => {
    const side = smoothstep(-0.35, 0.35, Math.sin((TAU * s) / 5200) + 0.25); // какой борт — стена, а какой — обрыв
    const wall = u > 0 ? side : 1 - side;
    const up = smoothstep(7, 60, au) * 26 + ridge2(s / 260, u / 230, 4) * 230 * smoothstep(20, 330, au);
    const down = -44 * smoothstep(8, 75, au) + ridge2(s / 380 + 9, u / 330, 4) * 190 * smoothstep(150, 430, au);
    return up * wall + down * (1 - wall) + (noise2(s / 9, u / 9) - 0.5) * 2.6 * smoothstep(8, 20, au);
  },
  desert: (s, u, au) => ridge2(s / 170 + u / 420, u / 120, 2) * 24 * smoothstep(16, 95, au) - 3 * smoothstep(10, 30, au) + fbm2(s / 60, u / 60, 2) * 2,
  jungle: (s, u, au) => smoothstep(7, 15, au) * 1.8 + fbm2(s / 120, u / 120, 4) * 42 * smoothstep(16, 190, au) + (noise2(s / 11, u / 11) - 0.5) * 2.4,
  snow: (s, u, au) => smoothstep(5.6, 8, au) * 1.1 + smoothstep(10, 40, au) * 5 * noise2(s / 45, u / 45) + ridge2(s / 280, u / 240, 4) * 185 * smoothstep(34, 360, au),
  megacity: (_s, _u, au, road) => 0.2 * smoothstep(road + 0.4, road + 0.9, au),
  coast: (s, u, au, road) => {
    if (u < 0) {
      const beach = 26 + 16 * noise2(s / 260, 3);
      const target = au < beach ? road + (2.6 - road) * smoothstep(9, beach, au) : 2.6 - (au - beach) * 0.085 - Math.max(0, au - beach - 40) * 0.05;
      return Math.max(target, -14) - road + (noise2(s / 8, u / 8) - 0.5) * 1.1 * (1 - smoothstep(18, 34, au));
    }
    return fbm2(s / 210, u / 210, 4) * 88 * smoothstep(16, 260, au) + (noise2(s / 14, u / 14) - 0.5) * 2;
  },
  autumn: (s, u, au) => (fbm2(s / 190, u / 190, 4) - 0.35) * 52 * smoothstep(14, 180, au) + (noise2(s / 22, u / 22) - 0.5) * 2.4,
  industrial: (s, u, au) => (fbm2(s / 140, u / 140, 3) - 0.5) * 14 * smoothstep(60, 240, au) + (noise2(s / 18, u / 18) - 0.5) * 0.9,
  future: (s, u, au) => (fbm2(s / 170, u / 170, 2) - 0.45) * 26 * smoothstep(16, 160, au),
  canyon: (s, u, au) => {
    const start = 15 + noise2(s / 210, u > 0 ? 2 : 8) * 30, rise = clamp01((au - start) / 62);
    const raw = rise * (78 + noise2(s / 300, 5) * 62) + (fbm2(s / 40, u / 40, 3) - 0.5) * 16 * smoothstep(0, 0.2, rise);
    const step = 13, k = raw / step, f = k - Math.floor(k); // террасы осадочных пород
    return (Math.floor(k) + smoothstep(0.55, 1, f)) * step * 0.82 + raw * 0.18 + (noise2(s / 9, u / 9) - 0.5) * 1.6;
  },
  village: (s, u, au) => (fbm2(s / 240, u / 240, 3) - 0.42) * 40 * smoothstep(24, 200, au),
  home: (s, u, au) => (fbm2(s / 200, u / 200, 3) - 0.45) * 22 * smoothstep(36, 180, au),
  moon: (s, u, au) => fbm2(s / 90, u / 90, 4) * 18 * smoothstep(8, 70, au) + ridge2(s / 260, u / 240, 3) * 70 * smoothstep(90, 340, au),
  candy: (s, u, au) => (Math.sin(s / 34) * Math.cos(u / 30) * 7 + Math.sin(s / 71 + u / 55) * 9 + 6) * smoothstep(9, 80, au),
  underwater: (s, u, au) => fbm2(s / 70, u / 70, 4) * 22 * smoothstep(9, 80, au) + ridge2(s / 200, u / 170, 3) * 60 * smoothstep(60, 260, au),
};
