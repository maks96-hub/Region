import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useShallow } from 'zustand/react/shallow';
import type { ActiveEffect, WeatherId } from '../../core/types';
import { fmt, signed } from '../../core/math';
import { live, useGame } from '../../core/store';
import { describe } from '../../config/gifts';
import { BIOMES } from '../../config/biomes';
import { GOAL } from '../../config/route';
import { Avatar, GiftIcon } from '../GiftIcon';

/** Скорость — на том самом круглом знаке с красной каймой */
export function SpeedSign() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => { let t = 0, last = -1; const f = () => { if (++t % 6) return; const v = Math.round(live.kmh); if (v !== last && ref.current) { last = v; ref.current.textContent = String(v); } }; gsap.ticker.add(f); return () => gsap.ticker.remove(f); }, []);
  return <div className="grid h-[3.9rem] w-[3.9rem] flex-none place-content-center rounded-full border-[.48rem] border-stop bg-paper text-center text-ink shadow-[0_.3rem_.9rem_rgb(0_0_0/.3)]"><span ref={ref} className="cond num mt-[.14rem] block text-[1.75rem] leading-[.8] font-black">0</span><span className="text-[.56rem] leading-none font-bold">км/ч</span></div>;
}
const SKY: Record<WeatherId, string> = { clear: 'ясно', cloudy: 'облачно', rain: 'дождь', storm: 'гроза', snow: 'снег', sandstorm: 'песчаная буря', fog: 'туман' };
export function LocationSign() {
  const p = useGame(useShallow((s) => ({ name: s.snap?.biomeName ?? '', next: s.snap?.nextBiomeName ?? '', at: Math.ceil((s.snap?.nextBiomeIn ?? 0) / 100) / 10, w: s.snap?.weather ?? 'clear', secret: s.snap ? !!BIOMES[s.snap.biome].secret : false, h: Math.floor(s.snap?.time ?? 0), m: Math.floor((((s.snap?.time ?? 0) % 1) * 60) / 10) * 10 }))), ref = useRef<HTMLDivElement>(null), first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } const a = gsap.fromTo(ref.current, { rotateX: 90 }, { rotateX: 0, duration: 0.55, ease: 'back.out(1.6)', transformPerspective: 600 }); return () => { a.kill(); }; }, [p.name]);
  return <div ref={ref} className={`sign min-w-0 flex-1 ${p.secret ? 'violet' : ''}`}><div className="cond truncate text-[1.62rem] leading-[1.02] font-extrabold">{p.name}</div><div className="num flex justify-between gap-[.6rem] text-[.82rem] leading-tight font-medium"><span className="truncate">{p.next && p.at > 0 ? `${p.next} — ${p.at.toLocaleString('ru-RU')} км` : 'Следующая остановка — дом'}</span><span className="flex-none opacity-85">{String(p.h).padStart(2, '0')}:{String(p.m).padStart(2, '0')}, {SKY[p.w]}</span></div></div>;
}
export function LeftSign() { const left = useGame((s) => Math.max(0, Math.round(GOAL - (s.snap?.distance ?? 0)))); return <div className="sign blue num !px-[.7rem] whitespace-nowrap"><span className="text-[.82rem] font-medium">до дома </span><span className="cond text-[1.35rem] leading-none font-extrabold">{fmt(left)} м</span></div>; }

const HUE: Record<ActiveEffect['tone'], string> = { good: 'bg-go', bad: 'bg-stop', info: 'bg-[#4aa3e6]', rare: 'bg-rare' };
export function EffectChips() {
  const p = useGame(useShallow((s) => ({ fx: s.snap?.effects, now: s.snap?.now ?? 0 }))); if (!p.fx?.length) return null;
  return <div className="flex flex-wrap items-start gap-[.35rem]">{p.fx.slice(0, 4).map((e) => <div key={e.id} className="panel relative overflow-hidden px-[.6rem] pt-[.3rem] pb-[.38rem] text-[.84rem] leading-tight font-semibold">{e.label}<span className="num ml-[.4rem] text-dim">{Math.max(0, Math.ceil(e.until - p.now))} с</span><i className={`absolute inset-x-0 bottom-0 h-[.16rem] origin-left ${HUE[e.tone]}`} style={{ transform: `scaleX(${Math.max(0, Math.min(1, (e.until - p.now) / e.total))})` }} /></div>)}</div>;
}
export function ChallengeBox() {
  const p = useGame(useShallow((s) => ({ c: s.snap?.challenge ?? null, now: s.snap?.now ?? 0 }))), c = p.c; if (!c) return null; const left = Math.max(0, Math.ceil(c.until - p.now));
  return <div className="panel w-full overflow-hidden"><div className="hazard h-[.3rem]" /><div className="px-[.9rem] pt-[.4rem] pb-[.5rem]"><div className="flex items-baseline justify-between gap-[1rem]"><b className="cond text-[1.55rem] leading-none font-extrabold">{c.title}</b><span className={`cond num text-[1.55rem] leading-none font-black ${left <= 10 ? 'text-stop' : 'text-signal'}`}>0:{String(left).padStart(2, '0')}</span></div><div className="flex justify-between text-[.84rem] leading-tight text-dim"><span>{c.hint}</span><span className="num font-bold text-paper">{fmt(c.progress)} / {fmt(c.goal)}</span></div><div className="mt-[.3rem] h-[.45rem] overflow-hidden rounded-[.3rem] bg-ink-3"><div className="h-full origin-left bg-signal transition-transform duration-300" style={{ transform: `scaleX(${Math.min(1, c.progress / c.goal)})` }} /></div></div></div>;
}

export function Feed({ rows, tight }: { rows: number; tight?: boolean }) {
  const feed = useGame((s) => s.snap?.feed), list = feed?.slice(0, rows) ?? [];
  return <div className="panel min-w-0 px-[.7rem] py-[.5rem]"><div className="mb-[.2rem] text-[.78rem] leading-tight text-dim">Последние подарки</div>{list.length === 0 && <div className="py-[.25rem] text-[.92rem] leading-snug">Первый подарок двинет машину</div>}
    {list.map((f) => <div key={f.id} className={`flex items-center gap-[.4rem] leading-tight ${tight ? 'py-[.05rem] text-[.86rem]' : 'py-[.13rem] text-[.94rem]'}`}><GiftIcon icon={f.icon} className={tight ? '!h-[1.25rem] !w-[1.25rem]' : '!h-[1.45rem] !w-[1.45rem]'} /><span className="min-w-0 flex-1 truncate font-semibold">{f.user}{f.count > 1 && <span className="num text-signal"> ×{f.count}</span>}</span><span className={`cond num flex-none text-[1.18rem] leading-none font-extrabold ${f.meters > 0 ? 'text-go' : f.meters < 0 ? 'text-[#ff7461]' : 'text-signal'} ${f.meters ? '' : 'max-w-[8.5rem] truncate'}`}>{f.meters ? signed(f.meters) : f.text}</span></div>)}</div>;
}
/** Доска меняется каждые 9 секунд: кто больше подарил, кто дальше продвинул, кто сильнее мешал */
export function Leaders({ rows = 5, tight }: { rows?: number; tight?: boolean }) {
  const p = useGame(useShallow((s) => ({ top: s.snap?.leaders, help: s.snap?.helpers, bad: s.snap?.saboteurs, gifts: s.snap?.totalGifts ?? 0, viewers: s.snap?.viewers ?? 0 }))), [page, setPage] = useState(0), ref = useRef<HTMLDivElement>(null);
  const top = p.top ?? [], help = p.help ?? [], bad = p.bad ?? [], pages = [{ name: 'Топ дарителей', list: top, val: (v: (typeof top)[0]) => fmt(v.coins), c: 'text-signal' }, ...(help.length > 1 ? [{ name: 'Везут домой', list: help, val: (v: (typeof top)[0]) => `+${fmt(v.forward)}`, c: 'text-go' }] : []), ...(bad.length ? [{ name: 'Тянут назад', list: bad, val: (v: (typeof top)[0]) => `−${fmt(v.backward)}`, c: 'text-[#ff7461]' }] : [])], cur = pages[page % pages.length];
  useEffect(() => { const t = setInterval(() => setPage((x) => x + 1), 9000); return () => clearInterval(t); }, []);
  useEffect(() => { if (!ref.current?.children.length) return; const a = gsap.fromTo(ref.current.children, { rotateX: 80, opacity: 0.2 }, { rotateX: 0, opacity: 1, duration: 0.35, stagger: 0.05, ease: 'power2.out' }); return () => { a.progress(1); a.kill(); }; }, [cur.name]);
  return <div className="panel min-w-0 px-[.7rem] py-[.5rem]"><div className="mb-[.2rem] flex justify-between gap-[.4rem] text-[.78rem] leading-tight text-dim"><span className="truncate">{cur.name}</span><span className="num flex-none">{p.gifts > 0 && `${fmt(p.gifts)} шт.`}</span></div>{top.length === 0 && <div className="py-[.25rem] text-[.92rem] leading-snug">Здесь будут имена лучших</div>}
    <div ref={ref}>{cur.list.slice(0, rows).map((v, i) => <div key={v.id} className={`flex items-center gap-[.4rem] leading-tight ${tight ? 'text-[.86rem]' : 'py-[.13rem] text-[.94rem]'}`}><b className={`cond w-[.8rem] flex-none text-[1.15rem] leading-none font-black ${i === 0 ? 'text-signal' : 'text-dim'}`}>{i + 1}</b><Avatar name={v.name} src={v.avatar} className={tight ? 'text-[.66rem]' : 'text-[.86rem]'} /><span className="min-w-0 flex-1 truncate font-semibold">{v.name}</span><span className={`cond num flex-none text-[1.18rem] leading-none font-extrabold ${cur.c}`}>{cur.val(v)}</span></div>)}</div></div>;
}
export function Legend() {
  const gifts = useGame((s) => s.settings.gifts), list = gifts.filter((g) => g.enabled && g.legend && g.actions.length); if (!list.length) return null;
  const row = (k: string) => list.map((g) => { const a = g.actions[0], m = a.type === 'move' ? a.meters : 0; return <div key={k + g.id} className="mr-[.35rem] flex items-center gap-[.4rem] rounded-[.4rem] bg-ink/84 py-[.22rem] pr-[.7rem] pl-[.4rem]"><GiftIcon icon={g.icon} className="!h-[1.7rem] !w-[1.7rem]" /><span className="leading-none whitespace-nowrap"><span className="block text-[.74rem] text-dim">{g.name}</span><span className={`cond text-[1.12rem] leading-[1.02] font-extrabold ${m > 0 ? 'text-go' : m < 0 ? 'text-[#ff7461]' : 'text-signal'}`}>{describe(a)}</span></span></div>; });
  return <div className="legend" style={{ ['--len' as string]: `${list.length * 3.6}s` }}><div>{row('a')}{row('b')}</div></div>;
}
