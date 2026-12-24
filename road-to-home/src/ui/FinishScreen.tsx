import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { fmt } from '../core/math';
import { useGame } from '../core/store';
import { Avatar } from './GiftIcon';

export const span = (sec: number) => { const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60); return h ? `${h} ч ${m} мин` : m ? `${m} мин` : `${Math.round(sec)} с`; };
export function FinishScreen({ onAgain, controls }: { onAgain: () => void; controls: boolean }) {
  const f = useGame((s) => s.finish), hud = useGame((s) => s.settings.hud), ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (!f) return; const c = gsap.context(() => { gsap.timeline({ delay: 1.6 }).from('.f-board', { yPercent: -130, duration: 1, ease: 'back.out(1.1)' }).from('.f-in', { y: '1.6rem', opacity: 0, duration: 0.5, stagger: 0.14, ease: 'power3.out' }, 0.6); }, ref); return () => c.revert(); }, [f]);
  if (!f) return null; const rows: Array<[string, string]> = [['В пути', span(f.seconds)], ['Подарков', fmt(f.gifts)], ['Монет', fmt(f.coins)], ['Попутчиков', fmt(f.viewers)]];
  return (
    <div ref={ref} className="absolute inset-x-0 bottom-[7%] z-20 flex flex-col items-center justify-between px-[1.2rem] wide:right-[5%] wide:left-auto wide:w-[27rem] wide:justify-center" style={{ top: `${hud.safeTop}%` }}>
      <div className="f-board sign yellow !px-[2rem] !pt-[1.1rem] !pb-[.9rem] text-center"><div className="cond text-[5rem] leading-[.82] font-black">Мы дома!</div><div className="mt-[.4rem] text-[1.2rem] font-bold">1 000 000 метров позади</div></div>
      <div className="flex w-full flex-col items-center"><div className="f-in panel mt-[.8rem] grid w-full max-w-[25rem] grid-cols-2 gap-x-[1.4rem] gap-y-[.45rem] px-[1.2rem] py-[.8rem]">{rows.map(([a, b]) => <div key={a} className="flex items-baseline justify-between gap-[.5rem]"><span className="text-[.95rem] text-dim">{a}</span><b className="cond num text-[1.55rem] leading-none font-extrabold">{b}</b></div>)}{f.best && <div className="col-span-2 text-center text-[1rem] font-bold text-signal">Самая быстрая поездка</div>}</div>
      {f.heroes.length > 0 && <div className="f-in panel mt-[.6rem] w-full max-w-[25rem] px-[1.2rem] py-[.7rem]"><div className="mb-[.25rem] text-[.92rem] text-dim">Довезли домой</div>{f.heroes.map((v, i) => <div key={v.id} className="flex items-center gap-[.55rem] py-[.16rem] text-[1.08rem]"><b className="cond w-[1rem] text-[1.35rem] leading-none font-black text-signal">{i + 1}</b><Avatar name={v.name} src={v.avatar} /><span className="min-w-0 flex-1 truncate font-semibold">{v.name}</span><span className="cond num text-[1.4rem] leading-none font-extrabold text-go">+{fmt(v.forward)} м</span></div>)}</div>}
      {controls && <button className="f-in mt-[.9rem] cursor-pointer rounded-[.6rem] bg-signal px-[1.8rem] pt-[.7rem] pb-[.55rem] text-[1.25rem] leading-none font-black text-ink shadow-[0_.25rem_0_#a87a00] active:translate-y-[.2rem] active:shadow-none" onClick={onAgain}>Новая поездка</button>}</div>
    </div>);
}
