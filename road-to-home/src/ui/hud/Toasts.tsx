import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { Toast } from '../../core/types';
import { useGame } from '../../core/store';
import { GiftIcon } from '../GiftIcon';

const TONE = { good: 'text-go', bad: 'text-[#ff7461]', info: 'text-signal', rare: 'text-rare' } as const;

/** Уведомление о подарке. Чем дороже подарок, тем больше табличка и тем громче она появляется */
function Card({ t, leaving, onGone, sides }: { t: Toast; leaving: boolean; onGone: () => void; sides: boolean }) {
  const root = useRef<HTMLDivElement>(null), num = useRef<HTMLSpanElement>(null), first = useRef(true), big = t.tier === 'epic' || t.tier === 'legendary', mid = t.tier === 'large', right = !sides || t.tone === 'bad';
  useLayoutEffect(() => {
    const el = root.current!; const c = gsap.context(() => {
      if (big) { gsap.timeline().from(el, { scaleX: 0, duration: 0.45, ease: 'expo.out' }).from('.t-icon', { scale: 0, rotate: -160, duration: 0.7, ease: 'back.out(1.9)' }, 0.15).from('.t-text > *', { yPercent: 110, opacity: 0, duration: 0.5, ease: 'expo.out', stagger: 0.09 }, 0.3).fromTo('.t-icon', { rotate: -5 }, { rotate: 5, duration: 0.8, yoyo: true, repeat: -1, ease: 'sine.inOut' }, 1); }
      else gsap.timeline().from(el, { x: right ? '6rem' : '-6rem', opacity: 0, duration: 0.42, ease: 'back.out(1.5)' }).from('.t-icon', { scale: 0.2, rotate: -40, duration: 0.5, ease: 'back.out(2.4)' }, 0.08);
    }, el); return () => c.revert();
  }, [big, right]);
  useEffect(() => { if (first.current) { first.current = false; return; } gsap.fromTo(num.current, { scale: 1.5 }, { scale: 1, duration: 0.35, ease: 'back.out(2)' }); }, [t.count]);
  useEffect(() => { if (!leaving) return; const a = gsap.to(root.current, big ? { scaleY: 0, opacity: 0, duration: 0.28, ease: 'power3.in', onComplete: onGone } : { x: right ? '7rem' : '-7rem', opacity: 0, duration: 0.26, ease: 'power2.in', onComplete: onGone }); return () => { a.kill(); }; }, [leaving]); // eslint-disable-line react-hooks/exhaustive-deps
  const count = t.count > 1 && <span ref={num} className="cond inline-block font-black text-signal">×{t.count}</span>, test = t.test && <span className="ml-[.4rem] rounded-[.2rem] bg-signal px-[.3rem] pt-[.1rem] align-middle text-[.62rem] leading-none font-extrabold text-ink">ТЕСТ</span>;
  // в узком кадре длинная надпись остаётся в одну строку: чем она длиннее, тем мельче
  const fit = (base: number) => (sides ? { fontSize: `${Math.min(base, 46 / t.headline.length)}rem`, whiteSpace: 'nowrap' as const } : undefined);
  if (big) return (
    <div ref={root} className="w-full origin-center overflow-hidden rounded-[.6rem] bg-ink/92"><div className="hazard h-[.42rem]" />
      <div className={`flex items-center gap-[1rem] px-[1.1rem] ${sides ? 'py-[.45rem]' : 'py-[.8rem]'}`}><GiftIcon icon={t.icon} className={`t-icon ${sides ? '!h-[4.4rem] !w-[4.4rem]' : '!h-[6.2rem] !w-[6.2rem]'}`} />
        <div className="t-text min-w-0 flex-1 overflow-hidden"><div className={`truncate leading-tight font-bold ${sides ? 'text-[1.1rem]' : 'text-[1.35rem]'}`}>{t.user}{sides && <span className="font-normal text-dim"> {t.gift} {count}</span>}{test}</div><div style={fit(3.5)} className={`cond text-[4.5rem] leading-[.86] font-black tracking-[-.01em] ${TONE[t.tone]}`}>{t.headline}</div>{(!sides || t.sub) && <div className="truncate text-[1.02rem] leading-snug text-dim">{sides ? t.sub : <>{t.gift} {count}{t.sub && ` · ${t.sub}`}</>}</div>}</div></div><div className="hazard h-[.42rem]" /></div>);
  return (
    <div ref={root} className={`panel flex w-fit max-w-full items-center gap-[.7rem] ${mid ? 'px-[.95rem] py-[.7rem]' : 'px-[.7rem] py-[.45rem]'} ${right ? 'ml-auto' : ''}`}>
      <GiftIcon icon={t.icon} className={`t-icon ${mid ? '!h-[4rem] !w-[4rem]' : t.tier === 'medium' ? '!h-[3.1rem] !w-[3.1rem]' : '!h-[2.5rem] !w-[2.5rem]'}`} />
      <div className="min-w-0"><div className="truncate text-[.98rem] leading-tight"><b className="font-extrabold">{t.user}</b> <span className="text-dim">{t.gift}</span> {count}{test}</div><div style={fit(mid ? 3.1 : t.tier === 'medium' ? 2.3 : 1.8)} className={`cond leading-[.92] font-black ${mid ? 'text-[3.1rem]' : t.tier === 'medium' ? 'text-[2.3rem]' : 'text-[1.8rem]'} ${TONE[t.tone]}`}>{t.headline}</div>{t.sub && <div className="truncate text-[.82rem] leading-tight text-dim">{t.sub}</div>}</div>
    </div>);
}

/** В вертикальном кадре (sides) уведомления стоят под машиной, над нижними панелями: сверху разыгрываются сцены подарков.
 * Видно одно, новое сменяет прежнее на том же месте. В горизонтальном — справа, потому что почти все сцены начинаются слева, позади машины.
 * Держит ушедшие уведомления на экране, пока не закончится их анимация выхода */
export function Toasts({ max, sides = false }: { max: number; sides?: boolean }) {
  const toasts = useGame((s) => s.toasts), [list, setList] = useState<Array<{ t: Toast; leaving: boolean }>>([]);
  useEffect(() => setList((old) => { const now = toasts.slice(0, max), kept = old.map((o) => { const f = now.find((x) => x.id === o.t.id); return f ? { t: f, leaving: false } : { ...o, leaving: true }; }); return [...now.filter((x) => !old.some((o) => o.t.id === x.id)).map((t) => ({ t, leaving: false })), ...kept]; }), [toasts, max]);
  return <div className={sides ? 'grid w-full grid-cols-1 items-end [&>*]:[grid-area:1/1]' : 'flex w-full flex-col gap-[.45rem]'}>{list.map((x) => <Card key={x.t.id} t={x.t} leaving={x.leaving} sides={sides} onGone={() => setList((l) => l.filter((q) => q.t.id !== x.t.id))} />)}</div>;
}
