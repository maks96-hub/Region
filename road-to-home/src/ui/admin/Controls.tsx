import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Command, Settings } from '../../core/types';
import { useGame } from '../../core/store';

export type Send = (c: Command) => void;
/** Правка настроек: сразу видна в панели, а в игру уходит пачкой, чтобы ползунок не сыпал командами */
let timer = 0, waiting: Settings | null = null; let flushNow: (() => void) | null = null;
export const pendingEdit = () => waiting !== null;
export function edit(send: Send, change: (s: Settings) => void) {
  const s = structuredClone(waiting ?? useGame.getState().settings); change(s); waiting = s; useGame.setState({ settings: s });
  clearTimeout(timer); flushNow = () => { clearTimeout(timer); const w = waiting; waiting = null; flushNow = null; if (w) send({ name: 'settings', settings: w }); }; timer = window.setTimeout(() => flushNow?.(), 220);
}
export const flushEdit = () => flushNow?.();

export function Section({ title, note, children, aside }: { title: string; note?: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return <section className="border-t border-ink-3 py-5 first:border-0 first:pt-1"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="text-[18px] leading-tight font-bold">{title}</h2>{aside}</div>{note && <p className="-mt-1 mb-3 max-w-[68ch] text-[14px] leading-snug text-dim">{note}</p>}{children}</section>;
}
export function Label({ text, hint, children }: { text: string; hint?: string; children: ReactNode }) { return <label className="block"><span className="mb-1 block text-[14px] leading-tight font-semibold">{text}</span>{children}{hint && <span className="mt-1 block text-[13px] leading-snug text-dim">{hint}</span>}</label>; }
export function Check({ text, hint, on, set, disabled }: { text: string; hint?: string; on: boolean; set: (v: boolean) => void; disabled?: boolean }) {
  return <label className="flex cursor-pointer items-start gap-3 py-[6px]"><input type="checkbox" checked={on} disabled={disabled} onChange={(e) => set(e.target.checked)} /><span className="text-[15px] leading-snug">{text}{hint && <span className="block text-[13px] text-dim">{hint}</span>}</span></label>;
}
export function Slider({ text, value, set, min, max, step, show }: { text: string; value: number; set: (v: number) => void; min: number; max: number; step: number; show: (v: number) => string }) {
  return <label className="block py-1"><span className="flex justify-between gap-3 text-[14px] leading-tight font-semibold"><span>{text}</span><span className="num text-signal">{show(value)}</span></span><input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} /></label>;
}
/** Числовое поле: пока человек печатает, не мешаем; применяем, когда получилось число */
export function Num({ value, set, min = -1e9, max = 1e9, step = 1, label, className = '' }: { value: number; set: (v: number) => void; min?: number; max?: number; step?: number; label?: string; className?: string }) {
  const [text, setText] = useState(String(value)), focus = useRef(false); useEffect(() => { if (!focus.current) setText(String(value)); }, [value]);
  const parse = (t: string) => { const n = Number(t.replace(',', '.').replace(/\s/g, '').replace('−', '-')); return t.trim() !== '' && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null; };
  return <input className={`field num ${className}`} aria-label={label} inputMode="decimal" value={text} step={step} onFocus={() => (focus.current = true)} onChange={(e) => { setText(e.target.value); const n = parse(e.target.value); if (n !== null) set(n); }} onBlur={() => { focus.current = false; setText(String(parse(text) ?? value)); }} />;
}
export function Pick<T extends string>({ value, set, options, label }: { value: T; set: (v: T) => void; options: Array<[T, string]>; label?: string }) { return <select className="field" aria-label={label} value={value} onChange={(e) => set(e.target.value as T)}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>; }
/** Опасная кнопка: первое нажатие спрашивает, второе выполняет */
export function Sure({ text, ask = 'Нажмите ещё раз', onYes, className = 'btn stop', disabled }: { text: string; ask?: string; onYes: () => void; className?: string; disabled?: boolean }) {
  const [on, set] = useState(false); useEffect(() => { if (!on) return; const t = setTimeout(() => set(false), 4000); return () => clearTimeout(t); }, [on]);
  return <button className={className} disabled={disabled} onClick={() => { if (on) { set(false); onYes(); } else set(true); }}>{on ? ask : text}</button>;
}
