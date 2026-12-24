import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { useGame } from '../core/store';

const LINK = { off: 'TikTok не подключён. Можно проверить всё тестовыми подарками', connecting: 'Подключаемся к источнику подарков…', online: '', error: '' } as const;
export function StartScreen({ onStart, onPanel }: { onStart: () => void; onPanel: () => void }) {
  const link = useGame((s) => s.snap?.integration), ref = useRef<HTMLDivElement>(null), text = link ? (link.status === 'online' || link.status === 'error' ? link.detail : LINK[link.status]) : LINK.off;
  useLayoutEffect(() => { const c = gsap.context(() => { gsap.timeline().from('.s-board', { yPercent: -120, rotate: -3, duration: 1, ease: 'back.out(1.2)' }).from('.s-in', { y: '2rem', opacity: 0, duration: 0.5, stagger: 0.1, ease: 'power3.out' }, 0.55); }, ref); return () => c.revert(); }, []);
  return (
    <div ref={ref} className="absolute inset-0 z-20 flex flex-col items-center justify-between px-[1.2rem] pt-[5vh] pb-[5vh] wide:flex-row wide:items-start wide:justify-center wide:gap-[3rem] wide:pt-[6vh]">
      <div className="s-board sign !px-[2rem] !pt-[1.3rem] !pb-[1.1rem] text-center"><h1 className="cond text-[4.8rem] wide:text-[5.4rem] leading-[.82] font-black tracking-[-.01em]">ROAD<br />TO HOME</h1><div className="mt-[.9rem] flex items-center justify-between gap-[2rem] border-t-[.12rem] border-white pt-[.55rem] text-left"><span className="text-[1.15rem] leading-none font-semibold">Дом</span><span className="cond num text-[2rem] leading-none font-extrabold">1 000 000 м</span></div></div>
      <div className="flex flex-col items-center"><div className="s-in panel max-w-[24rem] px-[1rem] py-[.65rem] text-center leading-snug text-balance"><p className="text-[1.08rem]">Подарки зрителей двигают машину вперёд или назад. Довезите её до дома всем чатом</p><p className="mt-[.4rem] text-[.88rem] text-dim">{text}</p></div>
      <button className="s-in mt-[1.1rem] cursor-pointer rounded-[.6rem] bg-signal px-[2.6rem] pt-[.85rem] pb-[.7rem] text-[1.7rem] leading-none font-black text-ink shadow-[0_.3rem_0_#a87a00] transition-transform hover:translate-y-[.06rem] active:translate-y-[.24rem] active:shadow-none" onClick={onStart} autoFocus>Поехали</button>
      <button className="s-in panel mt-[.9rem] cursor-pointer px-[1.1rem] py-[.6rem] text-[1rem] font-semibold hover:bg-ink" onClick={onPanel}>Панель управления</button></div>
    </div>);
}
