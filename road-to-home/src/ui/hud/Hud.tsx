import { useEffect, useState } from 'react';
import { useGame } from '../../core/store';
import { BannerSign } from './BannerSign';
import { Odometer } from './Odometer';
import { ChallengeBox, EffectChips, Feed, Leaders, LeftSign, Legend, LocationSign, SpeedSign } from './Parts';
import { RouteStrip } from './RouteStrip';
import { Toasts } from './Toasts';

const usePortrait = () => { const q = '(max-aspect-ratio: 4/5)', [p, set] = useState(() => matchMedia(q).matches); useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []); return p; };
const Title = ({ big = false }: { big?: boolean }) => <div className={`cond leading-none font-black tracking-[.01em] text-signal [text-shadow:0_.12rem_0_rgb(0_0_0/.45)] ${big ? 'text-[2.3rem]' : 'text-[1.85rem]'}`}>ROAD TO HOME</div>;
const Goal = () => <div className="cond text-[1.35rem] leading-[1] font-extrabold [text-shadow:0_.1rem_.25rem_#000]">из 1 000 000 м</div>;

/** Экран эфира. Вертикальный кадр — главный: сверху и снизу оставлено место под интерфейс самого TikTok */
export function Hud() {
  const portrait = usePortrait(), hud = useGame((s) => s.settings.hud), started = useGame((s) => s.snap?.started ?? false), testing = useGame((s) => s.snap?.testing ?? false), paused = useGame((s) => s.snap?.paused ?? false), banner = useGame((s) => s.banner !== null);
  useEffect(() => { document.documentElement.style.setProperty('--hud', String(hud.scale)); }, [hud.scale]); if (!started) return null;
  const note = paused ? <div className="sign yellow w-fit !py-[.42rem] text-[1rem] font-bold">Пауза</div> : testing ? <div className="w-fit rounded-[.3rem] bg-signal px-[.6rem] pt-[.3rem] pb-[.2rem] text-[.86rem] leading-none font-extrabold text-ink">Тестовый режим: подарки ненастоящие</div> : null;
  if (portrait) return (
    <div className="pointer-events-none absolute inset-x-0 z-10 px-[1rem]" style={{ top: `${hud.safeTop}%`, bottom: `${hud.safeBottom}%` }}>
      <div className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-[.8rem]"><div><Title /><div className="mt-[.15rem] flex items-stretch gap-[.5rem]"><Odometer />{!hud.showLocation && <div className="sign blue num grid flex-none content-center gap-[.05rem] !px-[.65rem] !pt-[.3rem] !pb-[.06rem]"><Left tight /></div>}</div></div><div className="flex flex-col items-end gap-[.4rem]"><SpeedSign /></div></div>
        <div className="mt-[.75rem]"><RouteStrip /></div>
        {hud.showLocation ? <div className="relative mt-[.6rem] flex items-stretch gap-[.45rem]"><LocationSign /><div className="sign blue num grid flex-none content-center !px-[.7rem] text-right"><Left /></div><div className="absolute inset-x-0 top-0 z-10"><BannerSign wide /></div></div> : <div className="relative z-10 h-0"><div className="absolute inset-x-0 top-[.6rem]"><BannerSign wide /></div></div>}
        <div className={`flex flex-col gap-[.4rem] transition-[margin] duration-300 ${banner ? (hud.showLocation ? 'mt-[1.5rem]' : 'mt-[5.2rem]') : 'mt-[.55rem]'}`}>{note}<EffectChips /><ChallengeBox /></div>
        <div className="flex min-h-0 flex-1 items-end pb-[.45rem]"><Toasts max={1} sides /></div>
        <div className="flex flex-col gap-[.45rem]">{(hud.showFeed || hud.showLeaders) && <div className={`grid items-stretch gap-[.45rem] ${hud.showFeed && hud.showLeaders ? 'grid-cols-2' : ''}`}>{hud.showFeed && <Feed rows={4} tight />}{hud.showLeaders && <Leaders tight />}</div>}{hud.showLegend && <div className="-mx-[1rem]"><Legend /></div>}</div>
      </div>
    </div>);
  return (
    <div className="pointer-events-none absolute inset-0 z-10 p-[1.2rem]">
      <div className="flex items-start gap-[1.6rem]"><div className="flex-none"><Title big /><div className="mt-[.2rem] flex items-end gap-[.6rem]"><Odometer /><Goal /></div></div><div className="mt-[1rem] min-w-0 flex-1"><RouteStrip /><div className="mt-[.6rem] flex justify-between gap-[1rem]"><EffectChips /><span /><LeftSign /></div></div><div className={`flex flex-none items-center gap-[.8rem] ${hud.showLocation ? 'w-[25rem]' : ''}`}>{hud.showLocation && <LocationSign />}<SpeedSign /></div></div>
      <div className="absolute inset-x-0 top-[9.2rem] mx-auto w-[38rem] max-w-[60%]"><BannerSign /></div>
      <div className="absolute top-[9.2rem] left-[1.2rem] flex w-[25rem] flex-col gap-[.5rem]">{note}<ChallengeBox /></div>
      <div className="absolute top-[9.2rem] right-[1.2rem] w-[25rem]"><Toasts max={3} /></div>
      <div className="absolute inset-x-[1.2rem] bottom-[1.1rem]"><div className="flex items-end justify-between">{hud.showFeed ? <div className="w-[20rem]"><Feed rows={4} /></div> : <span />}{hud.showLeaders && <div className="w-[20rem]"><Leaders /></div>}</div>{hud.showLegend && <div className="-mx-[1.2rem] mt-[.55rem]"><Legend /></div>}</div>
    </div>);
}
function Left({ tight }: { tight?: boolean }) { const v = useGame((s) => Math.max(0, Math.round(1_000_000 - (s.snap?.distance ?? 0)))); return <><span className={`leading-none font-medium ${tight ? 'text-[.7rem]' : 'text-[.8rem]'}`}>до дома</span><span className={`cond ${tight ? 'text-[1.28rem]' : 'text-[1.5rem]'} leading-[1] font-extrabold`}>{v.toLocaleString('ru-RU')} м</span></>; }
