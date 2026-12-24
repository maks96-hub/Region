import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { Banner } from '../../core/types';
import { useGame } from '../../core/store';

const SKIN = (b: Banner) => (b.kind === 'location' ? (b.tone === 'rare' ? 'violet' : '') : b.kind === 'achievement' || b.kind === 'milestone' ? 'yellow' : b.kind === 'vehicle' ? 'blue' : b.tone === 'bad' ? 'red' : b.tone === 'rare' ? 'violet' : b.tone === 'good' ? '' : 'blue');
const KICK: Record<Banner['kind'], string> = { location: 'Въезжаем', achievement: 'Достижение', vehicle: 'За рулём', event: 'На дороге', milestone: 'Рубеж' };

/** Знак опускается сверху, как табло на шоссе, и уезжает обратно */
export function BannerSign({ wide }: { wide?: boolean }) {
  const next = useGame((s) => s.banner), [b, setB] = useState<Banner | null>(null), ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (next) { setB(next); return; } if (!ref.current?.isConnected) return; const a = gsap.to(ref.current, { yPercent: -60, opacity: 0, duration: 0.3, ease: 'power2.in', onComplete: () => setB(null) }); return () => { a.kill(); }; }, [next]);
  useEffect(() => { if (!b || !ref.current) return; const a = gsap.fromTo(ref.current, { yPercent: -90, opacity: 0, rotateX: 55 }, { yPercent: 0, opacity: 1, rotateX: 0, duration: 0.65, ease: 'back.out(1.35)', transformPerspective: 700, transformOrigin: '50% 0%' }); return () => { a.kill(); }; }, [b?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!b) return null; const kick = b.kind === 'event' && /^[+−]/.test(b.title) ? 'Итог' : KICK[b.kind];
  // на телефоне табло ровно закрывает ряд указателей
  if (wide) return <div ref={ref} className={`sign ${SKIN(b)} !px-[1rem] !pt-[.62rem] !pb-[.55rem] text-center`}><div className="cond text-[2.2rem] leading-[.95] font-extrabold text-balance">{b.title}</div><div className="mt-[.14rem] text-[.92rem] leading-tight font-medium text-balance">{b.kind === 'achievement' ? `Достижение: ${b.sub.charAt(0).toLowerCase()}${b.sub.slice(1)}` : b.sub || kick}</div></div>;
  return <div ref={ref} className={`sign ${SKIN(b)} mx-auto w-fit max-w-full !px-[1.5rem] !pt-[.7rem] !pb-[.62rem] text-center`}><div className="text-[.82rem] leading-none font-semibold opacity-85">{kick}</div><div className="cond mt-[.12rem] text-[2.45rem] leading-[.95] font-extrabold text-balance">{b.title}</div><div className="mt-[.16rem] text-[.95rem] leading-tight font-medium text-balance">{b.sub}</div></div>;
}
