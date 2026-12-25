export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Сглаживание, одинаковое при любой частоте кадров */
export const damp = (a: number, b: number, rate: number, dt: number) => lerp(a, b, 1 - Math.exp(-rate * dt));
export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T>(list: readonly T[]): T => list[(Math.random() * list.length) | 0];
export const smooth = (t: number) => { const x = clamp(t); return x * x * (3 - 2 * x); };

/** 12 400 → «12 400», 1 250 000 → «1.25M»: счёт должен читаться с телефона */
export function formatScore(n: number): string {
  if (n < 1_000_000) return Math.round(n).toLocaleString('en-US').replace(/,/g, ' ');
  return `${(n / 1_000_000).toFixed(n < 10_000_000 ? 2 : 1)}M`;
}
export const formatTime = (s: number) => { const t = Math.max(0, Math.ceil(s - 1e-6)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
