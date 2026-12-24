import { describe, expect, it } from 'vitest';
import { Motion } from '../src/engine/Motion';
import { GOAL } from '../src/config/route';

const run = (m: Motion, sec: number, cruise = 25, dt = 1 / 60) => { for (let i = 0; i < sec / dt; i++) m.step(dt, cruise); };
/** Прогон до отработки подарков; возвращает путь, который машина проехала бы сама */
const settle = (m: Motion, cruise: number, max = 60) => { let natural = 0; const dt = 1 / 60; for (let i = 0; i < max / dt; i++) { const p0 = m.target; m.step(dt, cruise); natural += m.target - p0; if (m.pending === 0 && m.phase === 'drive') break; } return natural; };

describe('движение', () => {
  it('само едет к дому', () => { const m = new Motion(0); run(m, 60); expect(m.distance).toBeGreaterThan(1400); expect(m.distance).toBeLessThan(1501); });
  for (const push of [50, 100, 300, 1400, 2000, 50_000]) it(`+${push} м прибавляет ровно столько`, () => { const m = new Motion(300_000); run(m, 5); const d = m.distance; m.add(push); const own = settle(m, 25); expect(m.distance - d - own).toBeCloseTo(push, 3); });
  for (const pull of [-100, -1400, -5000]) it(`${pull} м отнимает ровно столько`, () => { const m = new Motion(300_000); run(m, 5); const d = m.distance; m.add(pull); let min = d; const dt = 1 / 60; let own = 0; for (let i = 0; i < 3600 && (m.pending !== 0 || m.phase !== 'drive'); i++) { const t = m.target; m.step(dt, 25); own += m.target - t; min = Math.min(min, m.v); } expect(min).toBeLessThan(0); expect(m.distance - d - own).toBeCloseTo(pull, 3); });
  it('роза физически разворачивает скорость назад', () => { const m = new Motion(5000); run(m, 4); m.add(-100); run(m, 1.2); expect(m.v).toBeLessThan(-10); });
  it('не уходит ниже нуля', () => { const m = new Motion(40); expect(m.add(-100)).toBe(-40); run(m, 8, 0); expect(m.distance).toBeCloseTo(0, 1); expect(m.pending).toBeCloseTo(0, 1); });
  it('не перелетает дом и финиширует точно на миллионе', () => { const m = new Motion(GOAL - 30_000); expect(m.add(50_000)).toBe(30_000); run(m, 90); expect(m.finished).toBe(true); expect(m.distance).toBe(GOAL); });
  it('после финиша подарки не двигают машину', () => { const m = new Motion(GOAL - 1); run(m, 5); expect(m.finished).toBe(true); expect(m.add(-500)).toBe(0); });
  it('большой подарок идёт через прыжок, а новые подарки его продлевают', () => { const m = new Motion(100_000), ph: string[] = []; m.onPhase = (p) => ph.push(p); m.add(10_000); run(m, 1.6); expect(m.phase).toBe('warp'); m.add(10_000); run(m, 9); expect(ph).toContain('exit'); expect(m.distance).toBeGreaterThan(120_000); expect(m.distance).toBeLessThan(120_700); });
  it('не выходит из прыжка, пока мир не построен', () => { const m = new Motion(100_000); m.add(10_000); for (let i = 0; i < 900; i++) m.step(1 / 60, 25, true); expect(m.phase).toBe('warp'); run(m, 0.1); expect(m.phase).toBe('exit'); });
  it('перед завалом останавливается и копит метры', () => { const m = new Motion(1000); run(m, 3); m.barrier = m.distance + 150; m.add(3000); run(m, 25); expect(m.distance).toBeLessThanOrEqual(m.barrier + 0.5); expect(m.distance).toBeGreaterThan(m.barrier - 6); expect(m.pending).toBeGreaterThan(2800); m.barrier = null; const d = m.distance; run(m, 14); expect(m.distance - d).toBeGreaterThan(2900); });
  it('сумма сходится при хаотичном потоке подарков и рваном FPS', () => { const m = new Motion(500_000); let given = 0, own = 0, seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 20_000; i++) { if (rnd() < 0.02) given += m.add(Math.round((rnd() - 0.42) * (rnd() < 0.1 ? 20_000 : 900))); const t = m.target; m.step(0.004 + rnd() * 0.05, 25); own += m.target - t; } for (let i = 0; i < 6000 && (m.pending || m.phase !== 'drive'); i++) { const t = m.target; m.step(1 / 60, 25); own += m.target - t; } expect(m.distance).toBeCloseTo(500_000 + given + own, 2); expect(own).toBeGreaterThan(0); });
});
