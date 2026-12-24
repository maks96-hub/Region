import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { live } from '../../core/store';

const DIGITS = 7;
/** Механический счётчик: барабаны докручиваются с переносом разряда, как в старой приборной панели */
export function Odometer() {
  const refs = useRef<Array<HTMLDivElement | null>>([]);
  useEffect(() => {
    let shown = -1; const draw = () => {
      if (Math.abs(live.distance - shown) < 0.004) return; shown = live.distance; let carry = shown % 1, n = Math.floor(shown);
      for (let i = DIGITS - 1; i >= 0; i--) { const d = n % 10; n = Math.floor(n / 10); const pos = d + carry; const el = refs.current[i]; if (el) el.style.transform = `translate3d(0,${-pos * 2.1}rem,0)`; carry = d === 9 ? carry : 0; }
    };
    gsap.ticker.add(draw); return () => gsap.ticker.remove(draw);
  }, []);
  return (
    <div className="odo" role="img" aria-label="Пройдено метров">
      {Array.from({ length: DIGITS }, (_, i) => (
        <div key={i} className="contents">{(i === 1 || i === 4) && <i />}<div className={`drum ${i === DIGITS - 1 ? 'last' : ''}`}><div ref={(e) => { refs.current[i] = e; }}>{Array.from({ length: 11 }, (_, d) => <span key={d} style={{ top: `${d * 2.1}rem` }}>{d % 10}</span>)}</div></div></div>
      ))}
    </div>
  );
}
