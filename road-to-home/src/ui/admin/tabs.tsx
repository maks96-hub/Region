import { DEMO, HOSTED } from '../../core/env';
import { useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import type { BiomeId, IntegrationMode, Settings, SkinId, VehicleId, WeatherId } from '../../core/types';
import { ACHIEVEMENTS } from '../../config/achievements';
import { BIOMES, ROUTE_BIOMES } from '../../config/biomes';
import { EVENTS, EVENT_ORDER } from '../../config/events';
import { WEATHER_LABEL } from '../../config/gifts';
import { GOAL } from '../../config/route';
import { mergeSettings } from '../../config/settings';
import { SKINS, VEHICLES, VEHICLE_ORDER } from '../../config/vehicles';
import { fmt, signed } from '../../core/math';
import { useGame } from '../../core/store';
import { span } from '../FinishScreen';
import { Avatar } from '../GiftIcon';
import { Check, edit, Label, Num, Pick, Section, Slider, Sure, type Send } from './Controls';

export interface TabProps { send: Send; live: boolean }
const pct = (v: number) => `${Math.round(v * 100)}%`;
const useSet = (send: Send) => (f: (s: Settings) => void) => edit(send, f);

export function LiveTab({ send, live }: TabProps) {
  const p = useGame(useShallow((s) => ({ started: s.snap?.started, paused: s.snap?.paused, done: s.snap?.finished, d: Math.round(s.snap?.distance ?? 0), kmh: Math.round(s.snap?.speed ?? 0), loc: s.snap?.biomeName, fps: s.snap?.fps, el: Math.round((s.snap?.elapsed ?? 0) / 10) * 10, viewers: s.snap?.viewers ?? 0, gifts: s.snap?.totalGifts ?? 0, base: s.settings.baseSpeed, log: s.snap?.log }))), [to, setTo] = useState(0), [step, setStep] = useState(1000), set = useSet(send);
  const move = (meters: number) => send({ name: 'addMeters', meters });
  return (
    <>
      <Section title="Поездка">
        <div className="mb-4 flex items-end gap-3"><span className="cond num text-[46px] leading-[.8] font-black">{fmt(p.d)}</span><span className="text-[15px] text-dim">м из {fmt(GOAL)}</span></div>
        <div className="flex flex-wrap gap-2">{!p.started || p.paused ? <button className="btn go min-w-[150px]" disabled={!live || p.done} onClick={() => send({ name: 'start' })}>{p.started ? 'Продолжить' : 'Начать игру'}</button> : <button className="btn min-w-[150px]" disabled={!live || p.done} onClick={() => send({ name: 'pause' })}>Остановить</button>}<Sure text="Новая поездка с нуля" ask="Обнулить метры?" disabled={!live} onYes={() => { send({ name: 'newJourney' }); send({ name: 'start' }); }} /></div>
        <dl className="num mt-4 grid grid-cols-3 gap-x-4 gap-y-2 text-[15px]">{([['Сейчас', p.loc ?? '—'], ['Скорость', `${p.kmh} км/ч`], ['В пути', span(p.el)], ['Подарков', fmt(p.gifts)], ['Зрителей', fmt(p.viewers)], ['Кадров в секунду', p.fps ?? '—']] as const).map(([a, b]) => <div key={a}><dt className="text-[13px] leading-tight text-dim">{a}</dt><dd className="truncate font-semibold">{b}</dd></div>)}</dl>
      </Section>
      <Section title="Подвинуть машину"><div className="flex flex-wrap items-end gap-2"><div className="w-[130px]"><Label text="Метров"><Num value={step} min={1} max={GOAL} set={(v) => setStep(Math.round(v))} /></Label></div><button className="btn stop" disabled={!live} onClick={() => move(-step)}>Назад</button><button className="btn go" disabled={!live} onClick={() => move(step)}>Вперёд</button></div><div className="mt-3 flex flex-wrap gap-2">{[-10000, -1000, -100, 100, 1000, 10000].map((m) => <button key={m} className="btn num" disabled={!live} onClick={() => move(m)}>{signed(m)}</button>)}</div></Section>
      <Section title="Перенести на отметку" note="Машина сразу окажется на этом метре, без полёта."><div className="flex items-end gap-2"><div className="w-[170px]"><Num label="Отметка, м" value={to} min={0} max={GOAL} set={(v) => setTo(Math.round(v))} /></div><button className="btn" disabled={!live} onClick={() => send({ name: 'setDistance', meters: to })}>Перенести</button></div></Section>
      <Section title="Обычная скорость"><Slider text="Едет сама, без подарков" value={p.base} min={10} max={250} step={5} show={(v) => `${v} км/ч`} set={(v) => set((s) => { s.baseSpeed = v; })} /><p className="mt-1 text-[14px] text-dim">Без единого подарка весь путь займёт {span(GOAL / (p.base / 3.6))}.</p></Section>
      <Section title="Что происходило">{p.log?.length ? <ul className="grid gap-1 text-[14px] leading-snug">{p.log.slice(0, 14).map((l) => <li key={l.id} className={l.tone === 'bad' ? 'text-[#ff8a7a]' : l.tone === 'good' ? 'text-go' : l.tone === 'rare' ? 'text-rare' : ''}>{l.text}</li>)}</ul> : <p className="text-[14px] text-dim">Здесь появится журнал поездки.</p>}</Section>
    </>);
}

export function EventsTab({ send, live }: TabProps) {
  const p = useGame(useShallow((s) => ({ auto: s.settings.autoEvents, every: s.settings.eventIntervalSec }))), set = useSet(send);
  return (
    <>
      <Section title="Случайные события"><Check text="Запускать самим по ходу дороги" on={p.auto} set={(v) => set((s) => { s.autoEvents = v; })} /><Slider text="Примерно раз в" value={p.every} min={40} max={900} step={10} show={(v) => (v >= 60 ? `${Math.floor(v / 60)} мин ${v % 60 ? `${v % 60} с` : ''}` : `${v} с`)} set={(v) => set((s) => { s.eventIntervalSec = v; })} /></Section>
      <Section title="Запустить сейчас" aside={<button className="btn main" disabled={!live} onClick={() => send({ name: 'event', event: 'random' })}>Случайное событие</button>}><div className="grid gap-2 sm:grid-cols-2">{EVENT_ORDER.map((e) => <button key={e} className="btn !justify-start !text-left" disabled={!live} onClick={() => send({ name: 'event', event: e })}><span><span className="block">{EVENTS[e].name}</span><span className="block text-[13px] leading-snug font-normal text-dim">{EVENTS[e].note}</span></span></button>)}</div></Section>
    </>);
}

export function WorldTab({ send, live }: TabProps) {
  const p = useGame(useShallow((s) => ({ biome: s.snap?.biome, car: s.snap?.vehicle, skin: s.snap?.skin, weather: s.snap?.weather, hour: s.snap?.time ?? 9, unlocked: s.snap?.unlocked, day: s.settings.dayMinutes, traffic: s.settings.trafficEnabled }))), [skin, setSkin] = useState<SkinId>('stock'), set = useSet(send);
  return (
    <>
      <Section title="Локация" note="Машина проедет здесь 10 километров, потом вернётся на свою дорогу."><div className="flex flex-wrap gap-2">{([...ROUTE_BIOMES, 'moon', 'candy', 'underwater'] as BiomeId[]).map((b) => <button key={b} className={`btn ${p.biome === b ? 'on' : ''}`} disabled={!live} onClick={() => send({ name: 'setLocation', biome: b })}><i className="h-3 w-3 rounded-full" style={{ background: BIOMES[b].map }} />{BIOMES[b].names[0]}</button>)}</div></Section>
      <Section title="Машина"><div className="mb-3 max-w-[260px]"><Label text="Раскраска"><Pick value={skin} set={setSkin} options={Object.entries(SKINS) as Array<[SkinId, string]>} /></Label></div><div className="grid gap-2 sm:grid-cols-2">{VEHICLE_ORDER.map((v: VehicleId) => <button key={v} className={`btn !justify-start !text-left ${p.car === v ? 'on' : ''}`} disabled={!live} onClick={() => send({ name: 'setVehicle', vehicle: v, skin })}><span><span className="block">{VEHICLES[v].name}</span><span className="num block text-[13px] font-normal text-dim">{p.unlocked?.includes(v) ? 'открыта' : `откроется на ${fmt(VEHICLES[v].unlockAt)} м`}</span></span></button>)}</div></Section>
      <Section title="Погода" note="Держится три минуты, затем меняется сама."><div className="flex flex-wrap gap-2">{(Object.keys(WEATHER_LABEL) as Array<WeatherId | 'random'>).filter((w): w is WeatherId => w !== 'random').map((w) => <button key={w} className={`btn ${p.weather === w ? 'on' : ''}`} disabled={!live} onClick={() => send({ name: 'setWeather', weather: w })}>{WEATHER_LABEL[w]}</button>)}</div></Section>
      <Section title="Время суток"><div className="flex flex-wrap gap-2">{([['Рассвет', 5.8], ['Утро', 9], ['День', 13], ['Закат', 19.2], ['Ночь', 23.3]] as const).map(([t, h]) => <button key={t} className="btn" disabled={!live} onClick={() => send({ name: 'setTime', hour: h })}>{t}</button>)}</div><div className="mt-3"><Slider text="Игровые сутки длятся" value={p.day} min={0} max={120} step={2} show={(v) => (v ? `${v} мин` : 'время стоит')} set={(v) => set((s) => { s.dayMinutes = v; })} /></div></Section>
      <Section title="Дорога"><Check text="Другие машины на дороге" on={p.traffic} set={(v) => set((s) => { s.trafficEnabled = v; })} /></Section>
    </>);
}

export function ScreenTab({ send }: TabProps) {
  const v = useGame((s) => s.settings.video), a = useGame((s) => s.settings.audio), h = useGame((s) => s.settings.hud), set = useSet(send);
  return (
    <>
      <Section title="Графика"><div className="max-w-[300px]"><Label text="Качество" hint="Высокое — для отдельной видеокарты"><Pick value={v.quality} set={(q) => set((s) => { s.video.quality = q; })} options={[['low', 'Низкое'], ['medium', 'Среднее'], ['high', 'Высокое']]} /></Label></div>
        <div className="mt-3 grid gap-x-6 sm:grid-cols-2"><Check text="Подстраивать под компьютер" hint="Снижает чёткость, если кадров мало" on={v.autoScale} set={(x) => set((s) => { s.video.autoScale = x; })} /><Check text="Свечение огней" on={v.bloom} set={(x) => set((s) => { s.video.bloom = x; })} /><Check text="Мягкие тени в углах" on={v.ao} set={(x) => set((s) => { s.video.ao = x; })} /><Check text="Тряска камеры" on={v.shake} set={(x) => set((s) => { s.video.shake = x; })} /><Check text="Менять ракурсы" hint="Если выключить, камера стоит строго сбоку" on={v.cinematicCamera} set={(x) => set((s) => { s.video.cinematicCamera = x; })} /></div>
        <Slider text="Частицы и искры" value={v.particles} min={0} max={1.5} step={0.1} show={pct} set={(x) => set((s) => { s.video.particles = x; })} /><Slider text="Дальность мира" value={v.viewDistance} min={0.6} max={1.4} step={0.1} show={pct} set={(x) => set((s) => { s.video.viewDistance = x; })} /></Section>
      <Section title="Звук"><Check text="Звук включён" on={a.enabled} set={(x) => set((s) => { s.audio.enabled = x; })} />{([['master', 'Общая громкость'], ['music', 'Музыка'], ['engine', 'Двигатель'], ['ambience', 'Звуки природы и города'], ['sfx', 'Подарки и события']] as const).map(([k, t]) => <Slider key={k} text={t} value={a[k]} min={0} max={1} step={0.05} show={pct} set={(x) => set((s) => { s.audio[k] = x; })} />)}</Section>
      <Section title="Надписи на экране" note="Отступы считаются для вертикального кадра: сверху и снизу поверх игры лежат кнопки и чат TikTok."><Slider text="Размер" value={h.scale} min={0.7} max={1.4} step={0.05} show={pct} set={(x) => set((s) => { s.hud.scale = x; })} /><Slider text="Отступ сверху" value={h.safeTop} min={0} max={25} step={1} show={(x) => `${x}%`} set={(x) => set((s) => { s.hud.safeTop = x; })} /><Slider text="Отступ снизу" value={h.safeBottom} min={0} max={40} step={1} show={(x) => `${x}%`} set={(x) => set((s) => { s.hud.safeBottom = x; })} /><Check text="Последние подарки" on={h.showFeed} set={(x) => set((s) => { s.hud.showFeed = x; })} /><Check text="Рейтинг зрителей" on={h.showLeaders} set={(x) => set((s) => { s.hud.showLeaders = x; })} /><Check text="Название локации" on={h.showLocation} set={(x) => set((s) => { s.hud.showLocation = x; })} /><Check text="Прайс подарков" on={h.showLegend} set={(x) => set((s) => { s.hud.showLegend = x; })} /></Section>
    </>);
}

const MODES: Array<[IntegrationMode, string, string]> = [
  ['off', 'Без TikTok', 'Только ручное управление и тестовые подарки.'],
  ['tikfinity', 'Через TikFinity', 'Самый простой путь. Установите бесплатную программу TikFinity на этот компьютер, войдите в ней в свой TikTok и начните эфир. Игра сама услышит подарки.'],
  ['bridge', 'Через сервер игры', 'Нужна игра, запущенная командой npm start. Введите имя аккаунта, и сервер подключится к вашему эфиру. Способ неофициальный: после обновлений TikTok может временно перестать работать.'],
  ['custom', 'Другой сервис', 'Любая программа, которая отдаёт подарки по WebSocket в формате JSON.'],
];
const DOT = { off: 'bg-dim', connecting: 'bg-signal', online: 'bg-go', error: 'bg-stop' } as const;
export function TikTokTab({ send, live }: TabProps) {
  const t = useGame((s) => s.settings.tiktok), st = useGame((s) => s.snap?.integration), set = useSet(send), mode = MODES.find((m) => m[0] === t.mode)!;
  return (
    <>
      <Section title="Связь с эфиром" aside={<button className="btn" disabled={!live || t.mode === 'off'} onClick={() => send({ name: 'reconnect' })}>Подключиться заново</button>}><div className="flex items-start gap-3 rounded-lg bg-ink-2 p-4"><i className={`mt-[5px] h-3 w-3 flex-none rounded-full ${DOT[st?.status ?? 'off']}`} /><div className="min-w-0"><b className="block text-[16px] leading-snug">{live ? st?.detail ?? 'Не подключено' : 'Игра не открыта'}</b>{!!st?.received && <span className="num text-[14px] text-dim">Получено подарков: {fmt(st.received)}. Последний: {st.lastGift}</span>}</div></div></Section>
      {DEMO && <p className="mb-6 rounded-lg bg-road px-4 py-3 text-[15px] leading-snug font-semibold">Это ознакомительная версия: к эфиру она не подключается. Для эфира запустите игру на своём компьютере, как описано в README.</p>}
      <Section title="Откуда брать подарки"><div className="grid gap-2">{MODES.filter(([id]) => !HOSTED || id !== 'bridge' || t.mode === 'bridge').map(([id, name]) => <label key={id} className={`flex cursor-pointer items-center gap-3 rounded-lg bg-ink-2 px-4 py-3 text-[15px] font-semibold ${t.mode === id ? 'shadow-[inset_0_0_0_2px_var(--color-signal)]' : ''}`}><input type="radio" name="tt" className="h-5 w-5 accent-[var(--color-signal)]" checked={t.mode === id} onChange={() => set((s) => { s.tiktok.mode = id; })} />{name}</label>)}</div>
        <p className="mt-3 max-w-[64ch] text-[14px] leading-snug text-dim">{HOSTED && t.mode === 'bridge' ? 'Этот способ работает только в игре, запущенной на своём компьютере. На сайте выберите TikFinity.' : mode[2]}{HOSTED && t.mode === 'tikfinity' && ' Открывайте игру в Chrome или Edge на том же компьютере. Если браузер спросит про доступ к локальной сети, разрешите: так сайт слышит TikFinity.'}</p>
        <div className="mt-3 grid gap-3">{t.mode === 'bridge' && <Label text="Имя аккаунта TikTok"><input className="field" value={t.username} placeholder="@имя" autoCapitalize="off" autoCorrect="off" spellCheck={false} onChange={(e) => set((s) => { s.tiktok.username = e.target.value; })} /></Label>}{t.mode === 'tikfinity' && <Label text="Адрес TikFinity" hint="Обычно менять не нужно"><input className="field" value={t.tikfinityUrl} spellCheck={false} onChange={(e) => set((s) => { s.tiktok.tikfinityUrl = e.target.value; })} /></Label>}{t.mode === 'custom' && <Label text="Адрес WebSocket" hint={'Сообщение: {"event":"gift","data":{"user":"Аня","gift":"Rose","count":1,"coins":1}}'}><input className="field" value={t.customUrl} placeholder="ws://" spellCheck={false} onChange={(e) => set((s) => { s.tiktok.customUrl = e.target.value; })} /></Label>}{t.mode !== 'off' && <Check text="Подключаться при запуске игры" on={t.autoConnect} set={(v) => set((s) => { s.tiktok.autoConnect = v; })} />}</div></Section>
      <Section title="Почему нужен посредник" note="У TikTok нет открытого официального способа получать подарки, поэтому подарки передаёт другая программа. Если связи нет, игра так и пишет и не выдумывает подарки: тестовые всегда помечены." ><span /></Section>
    </>);
}

export function RatingTab({ send, live }: TabProps) {
  const p = useGame(useShallow((s) => ({ top: s.snap?.leaders, rec: s.snap?.records, got: s.snap?.achievements, seen: s.snap?.visited }))), r = p.rec, got = p.got ?? [];
  return (
    <>
      <Section title="Топ дарителей" aside={<div className="flex gap-2"><button className="btn" disabled={!live} onClick={() => send({ name: 'clearTest' })}>Убрать тестовых</button><Sure text="Очистить рейтинг" disabled={!live} onYes={() => send({ name: 'resetLeaders' })} /></div>}>{p.top?.length ? <ol className="grid gap-1">{p.top.map((v, i) => <li key={v.id} className="num flex items-center gap-3 rounded-lg bg-ink-2 px-3 py-2 text-[15px]"><b className="w-4 text-signal">{i + 1}</b><Avatar name={v.name} src={v.avatar} /><span className="min-w-0 flex-1 truncate font-semibold">{v.name}</span><span className="text-dim">{fmt(v.coins)} мон.</span><span className="text-go">+{fmt(v.forward)}</span><span className="text-[#ff8a7a]">−{fmt(v.backward)}</span></li>)}</ol> : <p className="text-[14px] text-dim">Пока никто ничего не подарил.</p>}</Section>
      <Section title="Рекорды"><dl className="num grid gap-2 text-[15px]">{([['Поездок завершено', String(r?.journeys ?? 0)], ['Самая быстрая поездка', r?.bestJourneySeconds ? span(r.bestJourneySeconds) : '—'], ['Самый большой толчок', r?.biggestPush ? `${r.biggestPush.name}, ${signed(r.biggestPush.meters)} м` : '—'], ['Самый большой откат', r?.biggestPull ? `${r.biggestPull.name}, ${signed(-Math.abs(r.biggestPull.meters))} м` : '—'], ['Самая длинная серия', r?.bestStreak ? `${r.bestStreak.name}, ${r.bestStreak.gift} ×${r.bestStreak.count}` : '—'], ['Наибольшая скорость', `${fmt(r?.topSpeed ?? 0)} км/ч`]] as const).map(([a, b]) => <div key={a} className="flex justify-between gap-4"><dt className="text-dim">{a}</dt><dd className="text-right font-semibold">{b}</dd></div>)}</dl></Section>
      <Section title={`Достижения: ${got.length} из ${ACHIEVEMENTS.length}`}><ul className="grid gap-2 sm:grid-cols-2">{ACHIEVEMENTS.map((a) => <li key={a.id} className={`rounded-lg bg-ink-2 px-3 py-2 ${got.includes(a.id) ? '' : 'opacity-50'}`}><b className="block text-[15px] leading-tight">{a.title}</b><span className="text-[13px] leading-snug text-dim">{a.note}</span></li>)}</ul></Section>
    </>);
}

export function DataTab({ send, live }: TabProps) {
  const set = useSet(send), [msg, setMsg] = useState(''), here = `${location.origin}${location.pathname}`;
  const save = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(useGame.getState().settings, null, 2)], { type: 'application/json' })); a.download = 'road-to-home-settings.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  const load = async (f?: File) => { if (!f) return; try { const j = JSON.parse(await f.text()) as unknown; if (!j || typeof j !== 'object' || !Array.isArray((j as Settings).gifts)) throw new Error(); const n = mergeSettings(j); set((s) => Object.assign(s, n, { rev: s.rev })); setMsg('Настройки загружены'); } catch { setMsg('Это не файл настроек игры'); } };
  return (
    <>
      {!DEMO && <Section title="Ссылки"><dl className="grid gap-3 text-[15px]">{([['Для OBS', `${here}?obs=1`, HOSTED ? 'Проще всего показать в OBS окно браузера с игрой: источник «Захват окна». Окно не сворачивайте. Источник «Браузер» с этой ссылкой тоже покажет игру, но у него свои метры и настройки, а подарки из TikFinity он может не услышать: разрешение браузера там не нажать.' : 'Источник «Браузер», размер 1080 × 1920. Стартует сама, без кнопок.'], ['Панель на другом экране', `${here}#/admin`, HOSTED ? 'Открывайте в соседней вкладке или окне этого же браузера.' : 'Можно открыть в соседней вкладке или окне.']] as const).map(([a, u, n]) => <div key={a}><dt className="font-semibold">{a}</dt><dd><code className="block rounded bg-ink-2 px-3 py-2 text-[14px] break-all select-all">{u}</code><span className="text-[13px] text-dim">{n}</span></dd></div>)}</dl></Section>}
      <Section title="Настройки в файл" note="Подарки, графика, звук и подключение. Пригодится для второго компьютера."><div className="flex flex-wrap items-center gap-2">{!DEMO && <button className="btn" onClick={save}>Скачать</button>}<label className="btn cursor-pointer">Загрузить<input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => { void load(e.target.files?.[0]); e.target.value = ''; }} /></label><span role="status" className="text-[14px] text-dim">{msg}</span></div></Section>
      <Section title="Начать всё сначала" note="Сотрёт метры, рейтинг, рекорды, достижения и открытые машины. Настройки и подарки останутся."><Sure text="Стереть прогресс" ask="Стереть безвозвратно?" disabled={!live} onYes={() => send({ name: 'resetAll' })} /></Section>
      <Section title="Клавиши в окне игры"><p className="text-[15px] leading-relaxed"><b>P</b> открывает панель, <b>H</b> прячет надписи, <b>Esc</b> закрывает панель.</p></Section>
    </>);
}
