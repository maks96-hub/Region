import { useEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import { BIOMES } from '../../config/biomes';
import { GOAL, ROUTE } from '../../config/route';
import { live } from '../../core/store';

/** Вся дорога на одной ленте: каждый отрезок покрашен в цвет своей локации */
export function RouteStrip() {
  const mark = useRef<HTMLDivElement>(null), veil = useRef<HTMLDivElement>(null);
  const paint = useMemo(() => { const st = ROUTE.filter((s) => s.from < GOAL).map((s) => `${BIOMES[s.biome].map} ${(s.from / GOAL) * 100}% ${(Math.min(s.to, GOAL) / GOAL) * 100}%`); return `linear-gradient(90deg, ${st.join(', ')})`; }, []);
  useEffect(() => { let last = -1; const f = () => { const k = live.distance / GOAL; if (Math.abs(k - last) < 1e-6) return; last = k; if (mark.current) mark.current.style.transform = `translate3d(${k * 100}%,0,0)`; if (veil.current) veil.current.style.transform = `scaleX(${1 - k})`; }; gsap.ticker.add(f); return () => gsap.ticker.remove(f); }, []);
  return (
    <div className="flex items-center gap-[.55rem] pl-[.5rem]">
      <div className="route flex-1"><div className="paint" style={{ background: paint }} /><div className="ahead"><div ref={veil} /></div><div className="mark" ref={mark}>
        <svg viewBox="0 0 40 22"><path d="M3 15c0-4 2-6 6-6l5-6h12l7 6c4 0 5 2 5 6v2H3Z" fill="#ffc21a" stroke="#11181d" strokeWidth="2" strokeLinejoin="round" /><path d="m13 9 3-4h4v4Zm9 0V5h3l4 4Z" fill="#11181d" /><circle cx="11" cy="17" r="4" fill="#11181d" /><circle cx="30" cy="17" r="4" fill="#11181d" /><circle cx="11" cy="17" r="1.5" fill="#fff" /><circle cx="30" cy="17" r="1.5" fill="#fff" /></svg></div></div>
      <svg className="w-[1.75rem] flex-none" viewBox="0 0 32 32" aria-label="Дом"><path d="M16 3 2 15h4v13h20V15h4Z" fill="#ffc21a" stroke="#11181d" strokeWidth="2" strokeLinejoin="round" /><rect x="13" y="18" width="6" height="10" fill="#11181d" /></svg>
    </div>
  );
}
