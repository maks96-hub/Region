import { useState } from 'react';
import type { AnimId, GiftAction, GiftRule, GiftTier, UnknownGift } from '../../core/types';
import { ANIMS } from '../../config/anims';
import { BIOMES, ROUTE_BIOMES } from '../../config/biomes';
import { EVENTS, EVENT_ORDER } from '../../config/events';
import { DEFAULT_GIFTS, describe, TIER_NAMES, WEATHER_LABEL } from '../../config/gifts';
import { VEHICLES, VEHICLE_ORDER } from '../../config/vehicles';
import { fmt } from '../../core/math';
import { useGame } from '../../core/store';
import { GiftIcon, ICON_IDS } from '../GiftIcon';
import { Check, edit, flushEdit, Label, Num, Pick, Section, Sure, type Send } from './Controls';

const KINDS: Array<[GiftAction['type'], string]> = [['move', 'Сдвинуть машину'], ['speed', 'Ускорить или замедлить'], ['weather', 'Сменить погоду'], ['vehicle', 'Сменить машину'], ['bonus', 'Умножить метры'], ['event', 'Запустить событие'], ['location', 'Сменить локацию']];
const FRESH: { [K in GiftAction['type']]: Extract<GiftAction, { type: K }> } = { move: { type: 'move', meters: 100 }, speed: { type: 'speed', factor: 2, seconds: 20 }, weather: { type: 'weather', weather: 'rain', seconds: 60 }, vehicle: { type: 'vehicle', vehicle: 'random', seconds: 180 }, bonus: { type: 'bonus', factor: 2, seconds: 60 }, event: { type: 'event', event: 'random' }, location: { type: 'location', biome: 'secret' } };

function ActionRow({ a, set, remove }: { a: GiftAction; set: (a: GiftAction) => void; remove: () => void }) {
  return (
    <div className="grid grid-cols-[1fr_auto] gap-2 rounded-lg bg-ink p-3"><Pick label="Что происходит" value={a.type} options={KINDS} set={(t) => set({ ...FRESH[t] })} /><button className="btn" onClick={remove} aria-label="Убрать действие">Убрать</button>
      <div className="col-span-2 grid grid-cols-2 gap-2">
        {a.type === 'move' && <Label text="Метров" hint="С минусом машина едет назад"><Num value={a.meters} min={-1e6} max={1e6} set={(meters) => set({ ...a, meters: Math.round(meters) })} /></Label>}
        {(a.type === 'speed' || a.type === 'bonus') && <Label text={a.type === 'speed' ? 'Скорость, раз' : 'Метры, раз'} hint={a.type === 'speed' ? 'Меньше 1 — замедление' : undefined}><Num value={a.factor} min={0.1} max={10} step={0.1} set={(factor) => set({ ...a, factor })} /></Label>}
        {a.type === 'weather' && <Label text="Погода"><Pick value={a.weather} options={Object.entries(WEATHER_LABEL) as Array<[typeof a.weather, string]>} set={(weather) => set({ ...a, weather })} /></Label>}
        {a.type === 'vehicle' && <Label text="Машина"><Pick value={a.vehicle} options={[['random', 'Случайная'], ['next', 'Следующая по списку'], ...VEHICLE_ORDER.map((v) => [v, VEHICLES[v].name] as [typeof a.vehicle, string])]} set={(vehicle) => set({ ...a, vehicle })} /></Label>}
        {a.type === 'event' && <Label text="Событие"><Pick value={a.event} options={[['random', 'Случайное'], ...EVENT_ORDER.map((e) => [e, EVENTS[e].name] as [typeof a.event, string])]} set={(event) => set({ ...a, event })} /></Label>}
        {a.type === 'location' && <Label text="Локация"><Pick value={a.biome} options={[['secret', 'Секретная'], ['random', 'Случайная'], ...ROUTE_BIOMES.map((b) => [b, BIOMES[b].names[0]] as [typeof a.biome, string])]} set={(biome) => set({ ...a, biome })} /></Label>}
        {'seconds' in a && <Label text="Секунд" hint={a.type === 'vehicle' ? '0 — насовсем' : undefined}><Num value={a.seconds} min={a.type === 'vehicle' ? 0 : 1} max={3600} set={(seconds) => set({ ...a, seconds: Math.round(seconds) })} /></Label>}
      </div>
    </div>);
}
function Editor({ g, set, remove }: { g: GiftRule; set: (f: (g: GiftRule) => void) => void; remove: () => void }) {
  const custom = !ICON_IDS.includes(g.icon);
  return (
    <div className="grid gap-4 border-t border-ink-3 bg-ink-2 p-4">
      <div className="grid grid-cols-2 gap-3"><Label text="Название на экране"><input className="field" value={g.name} maxLength={40} onChange={(e) => set((x) => (x.name = e.target.value))} /></Label><Label text="Цена, монет" hint="Справочно: с эфира придёт настоящая"><Num value={g.coins} min={0} set={(v) => set((x) => (x.coins = Math.round(v)))} /></Label></div>
      <Label text="Как подарок называется в TikTok" hint="Через запятую. Обычно на английском: Rose, Lion"><input className="field" defaultValue={g.aliases.join(', ')} onChange={(e) => set((x) => (x.aliases = e.target.value.split(',').map((s) => s.trim()).filter(Boolean)))} /></Label>
      <div className="grid grid-cols-2 gap-3"><Label text="Номер подарка в TikTok" hint="Необязательно. Точнее, чем название"><input className="field num" inputMode="numeric" defaultValue={g.giftId ?? ''} onChange={(e) => { const n = Number(e.target.value); set((x) => { if (e.target.value.trim() && Number.isFinite(n)) x.giftId = n; else delete x.giftId; }); }} /></Label><Label text="Размах анимации" hint="Авто — по цене и метрам"><Pick value={g.tier} options={Object.entries(TIER_NAMES) as Array<[GiftTier | 'auto', string]>} set={(v) => set((x) => (x.tier = v))} /></Label></div>
      <Label text="Анимация" hint="Авто — по картинке подарка. С минусом машину бьют спереди"><Pick value={g.anim ?? 'auto'} options={[['auto', 'Авто'], ...(Object.entries(ANIMS) as Array<[AnimId, string]>)] as Array<[AnimId | 'auto', string]>} set={(v) => set((x) => (x.anim = v))} /></Label>
      <div><span className="mb-2 block text-[14px] font-semibold">Картинка</span><div className="flex flex-wrap gap-1">{ICON_IDS.map((i) => <button key={i} className={`grid h-11 w-11 place-items-center rounded-lg bg-ink hover:bg-ink-3 ${g.icon === i ? 'shadow-[inset_0_0_0_2px_var(--color-signal)]' : ''}`} aria-label={`Картинка ${i}`} aria-pressed={g.icon === i} onClick={() => set((x) => (x.icon = i))}><GiftIcon icon={i} className="text-[18px]" /></button>)}</div><input className="field mt-2" placeholder="или эмодзи, или ссылка на картинку" value={custom ? g.icon : ''} onChange={(e) => set((x) => (x.icon = e.target.value.trim() || 'gift'))} aria-label="Эмодзи или ссылка на картинку" /></div>
      <div className="grid gap-2"><span className="text-[14px] font-semibold">Что делает подарок</span>{g.actions.map((a, i) => <ActionRow key={i} a={a} set={(n) => set((x) => (x.actions[i] = n))} remove={() => set((x) => x.actions.splice(i, 1))} />)}{!g.actions.length && <p className="text-[14px] text-dim">Пока ничего. Добавьте действие, иначе подарок просто появится в ленте.</p>}<button className="btn justify-self-start" onClick={() => set((x) => x.actions.push({ ...FRESH.move }))}>Добавить действие</button></div>
      <div className="flex flex-wrap items-center justify-between gap-3"><Check text="Показывать в прайсе, если он включён" on={g.legend} set={(v) => set((x) => (x.legend = v))} /><Sure text="Удалить подарок" ask="Точно удалить?" onYes={remove} /></div>
    </div>);
}
export function GiftsTab({ send, live }: { send: Send; live: boolean }) {
  const gifts = useGame((s) => s.settings.gifts), fallback = useGame((s) => s.settings.fallback), unknown = useGame((s) => s.snap?.unknown) ?? [], testing = useGame((s) => s.snap?.testing ?? false), [open, setOpen] = useState<string | null>(null), [user, setUser] = useState('');
  const add = (p: Partial<GiftRule>) => { const id = `g${Date.now().toString(36)}`; edit(send, (s) => { s.gifts.unshift({ id, name: 'Новый подарок', aliases: [], coins: 1, icon: 'gift', tier: 'auto', enabled: true, legend: true, actions: [{ type: 'move', meters: 100 }], ...p }); }); setOpen(id); };
  const adopt = (u: UnknownGift) => add({ name: u.name || `Подарок ${u.giftId}`, aliases: u.name ? [u.name] : [], giftId: u.giftId, coins: u.coins, icon: u.picture ?? 'gift', actions: [{ type: 'move', meters: Math.max(10, Math.round(u.coins * fallback.metersPerCoin)) }] });
  const test = (g: GiftRule, count: number) => { flushEdit(); send({ name: 'testGift', giftId: g.id, count, user: user.trim() || undefined }); };
  return (
    <>
      {unknown.length > 0 && <Section title="Пришли с эфира, но не настроены" note="Нажмите «Настроить», и подарок добавится в список."><div className="grid gap-1">{unknown.map((u) => <div key={`${u.giftId}-${u.name}`} className="flex items-center gap-3 rounded-lg bg-ink-2 px-3 py-2"><GiftIcon icon={u.picture ?? 'gift'} className="text-[20px]" /><span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{u.name || `№ ${u.giftId}`}<span className="num ml-2 font-normal text-dim">{fmt(u.coins)} мон., ×{u.count}</span></span><button className="btn main" onClick={() => adopt(u)}>Настроить</button></div>)}</div></Section>}
      <Section title="Проверка без эфира" note="Тестовые подарки помечаются на экране словом «ТЕСТ» и не выдаются за настоящие." aside={<button className={`btn ${testing ? 'on' : ''}`} disabled={!live} aria-pressed={testing} onClick={() => send({ name: 'testStorm', on: !testing })}>{testing ? 'Остановить поток' : 'Поток случайных подарков'}</button>}><Label text="Имя тестового зрителя"><input className="field" value={user} maxLength={30} placeholder="Тестовый зритель" onChange={(e) => setUser(e.target.value)} /></Label></Section>
      <Section title={`Подарки: ${gifts.length}`} aside={<button className="btn main" onClick={() => add({})}>Добавить подарок</button>}>
        <div className="grid gap-2">{gifts.map((g) => (
          <div key={g.id} className={`overflow-hidden rounded-lg bg-ink-2 ${g.enabled ? '' : 'opacity-60'}`}><div className="flex items-center gap-2 p-2 pl-3"><input type="checkbox" checked={g.enabled} aria-label={`${g.name}: включён`} onChange={(e) => edit(send, (s) => { const x = s.gifts.find((q) => q.id === g.id); if (x) x.enabled = e.target.checked; })} /><button className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left" aria-expanded={open === g.id} onClick={() => setOpen(open === g.id ? null : g.id)}><GiftIcon icon={g.icon} className="text-[22px]" /><span className="min-w-0 flex-1"><span className="block truncate text-[15px] leading-tight font-bold">{g.name}</span><span className="block truncate text-[14px] leading-tight text-dim">{g.actions.length ? g.actions.map((a) => describe(a)).join(' + ') : 'без действия'}</span></span><span className="text-[14px] font-semibold text-signal">{open === g.id ? 'Свернуть' : 'Изменить'}</span></button><button className="btn" disabled={!live || !g.enabled} onClick={() => test(g, 1)}>Тест</button><button className="btn num" disabled={!live || !g.enabled} aria-label={`Тест ${g.name}, десять штук`} onClick={() => test(g, 10)}>×10</button></div>
            {open === g.id && <Editor g={g} set={(f) => edit(send, (s) => { const x = s.gifts.find((q) => q.id === g.id); if (x) f(x); })} remove={() => { setOpen(null); edit(send, (s) => { s.gifts = s.gifts.filter((q) => q.id !== g.id); }); }} />}</div>))}</div>
      </Section>
      <Section title="Подарки не из списка"><Check text="Двигать машину вперёд и за них" on={fallback.enabled} set={(v) => edit(send, (s) => { s.fallback.enabled = v; })} /><div className="mt-2 max-w-[260px]"><Label text="Метров за одну монету"><Num value={fallback.metersPerCoin} min={0} max={10000} set={(v) => edit(send, (s) => { s.fallback.metersPerCoin = v; })} /></Label></div></Section>
      <Section title="Вернуть как было"><Sure text="Восстановить стандартный список" ask="Свои подарки пропадут. Точно?" onYes={() => { setOpen(null); edit(send, (s) => { s.gifts = structuredClone(DEFAULT_GIFTS); }); }} /></Section>
    </>);
}
