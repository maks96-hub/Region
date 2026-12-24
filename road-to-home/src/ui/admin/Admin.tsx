import { useEffect, useRef, useState } from 'react';
import type { Command } from '../../core/types';
import { useGame } from '../../core/store';
import { flushEdit } from './Controls';
import { GiftsTab } from './GiftsTab';
import { DataTab, EventsTab, LiveTab, RatingTab, ScreenTab, TikTokTab, WorldTab } from './tabs';

const remember = { get: () => { try { return sessionStorage.getItem('rth.tab') ?? 'live'; } catch { return 'live'; } }, set: (t: string) => { try { sessionStorage.setItem('rth.tab', t); } catch { /* хранилище закрыто */ } } };
const TABS = [['live', 'Эфир', LiveTab], ['gifts', 'Подарки', GiftsTab], ['events', 'События', EventsTab], ['world', 'Мир', WorldTab], ['screen', 'Экран и звук', ScreenTab], ['tiktok', 'TikTok', TikTokTab], ['rating', 'Рейтинг', RatingTab], ['data', 'Данные', DataTab]] as const;

/** Панель стримера. Одна и та же и поверх игры, и на отдельной странице */
export function Admin({ send, onClose, live = true, notice }: { send: (c: Command) => void; onClose?: () => void; live?: boolean; notice?: string }) {
  const [tab, setTab] = useState<string>(remember.get), copies = useGame((s) => s.snap?.instances ?? 1), Body = (TABS.find((t) => t[0] === tab) ?? TABS[0])[2], scroll = useRef<HTMLDivElement>(null);
  useEffect(() => { remember.set(tab); scroll.current?.scrollTo(0, 0); }, [tab]); useEffect(() => () => flushEdit(), []);
  return (
    <div className="admin flex h-full flex-col bg-ink text-paper select-text">
      <header className="flex-none px-5 pt-4"><div className="mb-3 flex items-center justify-between gap-3"><h1 className="cond text-[26px] leading-none font-black text-signal">Панель управления</h1>{onClose && <button className="btn" onClick={onClose}>Закрыть</button>}</div>
        <nav className="-mx-5 flex gap-1 overflow-x-auto px-5 pb-3 [scrollbar-width:thin]" role="tablist">{TABS.map(([id, name]) => <button key={id} role="tab" aria-selected={tab === id} className={`btn flex-none !px-3 ${tab === id ? 'main' : '!bg-transparent hover:!bg-ink-3'}`} onClick={() => setTab(id)}>{name}</button>)}</nav></header>
      {(notice || copies > 1) && <p className="mx-5 mb-2 flex-none rounded-lg bg-signal px-4 py-2 text-[14px] leading-snug font-semibold text-ink">{notice ?? `Игра открыта в ${copies} окнах. Подарки засчитаются в каждом, лишние окна закройте.`}</p>}
      <div ref={scroll} className="min-h-0 flex-1 overflow-y-auto px-5 pt-2 pb-10 [scrollbar-width:thin]"><div className="mx-auto max-w-[760px]"><Body send={send} live={live} /></div></div>
    </div>);
}
