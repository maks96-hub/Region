import { NEEDS_ICON } from '../Showcase';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { DEFAULT_GIFTS } from '../config/gifts';
import { streamLink } from '../config/link';
import { DEFAULT_SETTINGS } from '../config/settings';
import type { Command, View } from '../control/wire';
import { formatScore, formatTime } from '../core/math';
import { TEAMS, type GiftRule, type Mode, type Settings, type SourceMode, type Team } from '../core/types';
import { cleanName, HOSTED } from '../events/LiveSource';
import { testGift } from '../events/TestSource';
import { iconUrl, ICONS } from '../stage/assets';

export interface PanelApi { run(c: Command): void; subscribe(f: (v: View) => void): () => void; remote: boolean; /** Полный экран есть только там, где идёт сама игра */ show?(): void }
interface Props { view: View; run(c: Command): void; patch(p: Partial<Settings>): void; show?: () => void }

const NAME: Record<Team, string> = { girls: 'GIRLS', boys: 'BOYS' };
const PHASE = { idle: 'Ожидание', countdown: 'Отсчёт', play: 'Идёт раунд', overtime: 'Овертайм', final: 'Стена у края', result: 'Итоги' } as const;
const TABS = [['test', 'Тест'], ['live', 'Эфир'], ['gifts', 'Подарки'], ['round', 'Игра'], ['stats', 'Счёт']] as const;
const cx = (...a: Array<string | false | undefined>) => a.filter(Boolean).join(' ');

function Pick<T extends string | number>({ value, options, onPick, disabled }: { value: T; options: ReadonlyArray<readonly [T, string]>; onPick(v: T): void; disabled?: boolean }) {
  return <div class="pick" role="radiogroup">{options.map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={v === value} class={cx(v === value && 'on')} disabled={disabled} onClick={() => onPick(v)}>{l}</button>)}</div>;
}
/** Поле хранит набранное у себя и отдаёт значение по Enter или уходу: иначе обновления игры сбивали бы ввод */
function Field({ label, value, onCommit, type = 'text', placeholder, min, max, wide, hint, secret }: { label?: string; value: string; onCommit(v: string): void; type?: 'text' | 'number'; placeholder?: string; min?: number; max?: number; wide?: boolean; hint?: string; secret?: boolean }) {
  const [text, set] = useState(value), focus = useRef(false); useEffect(() => { if (!focus.current) set(value); }, [value]);
  const done = () => { focus.current = false; if (text !== value) onCommit(text); };
  const input = <input {...(type === 'number' ? { type: 'number' as const, min, max } : { type: 'text' as const })} class={secret ? 'secret' : undefined} value={text} placeholder={placeholder} aria-label={label ?? placeholder} spellcheck={false} autocomplete="off" onFocus={() => { focus.current = true; }} onInput={(e) => set(e.currentTarget.value)} onBlur={done} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />;
  return label ? <label class={cx('field', wide && 'wide')}><span>{label}</span>{input}{hint && <small>{hint}</small>}</label> : input;
}
function Slide({ label, value, min = 0, max = 1, step = 0.05, show, onChange }: { label: string; value: number; min?: number; max?: number; step?: number; show(v: number): string; onChange(v: number): void }) {
  const [v, set] = useState(value), drag = useRef(false); useEffect(() => { if (!drag.current) set(value); }, [value]);
  return <label class="slide"><span>{label}<b>{show(v)}</b></span><input type="range" min={min} max={max} step={step} value={v} onPointerDown={() => { drag.current = true; }} onPointerUp={() => { drag.current = false; }} onInput={(e) => { const x = Number(e.currentTarget.value); set(x); onChange(x); }} /></label>;
}
const Switch = ({ label, on, onChange }: { label: string; on: boolean; onChange(v: boolean): void }) => <label class="switch"><input type="checkbox" checked={on} onChange={(e) => onChange(e.currentTarget.checked)} /><i /><span>{label}</span></label>;
/** Необратимое действие просит второе нажатие */
function Sure({ children, onYes, ask = 'Точно?' }: { children: ComponentChildren; onYes(): void; ask?: string }) {
  const [armed, arm] = useState(false); useEffect(() => { if (!armed) return; const t = setTimeout(() => arm(false), 3000); return () => clearTimeout(t); }, [armed]);
  return <button type="button" class={cx('btn', armed && 'danger')} onClick={() => { if (armed) { arm(false); onYes(); } else arm(true); }}>{armed ? ask : children}</button>;
}

function TestTab({ view, run }: Props) {
  const [name, setName] = useState(''), [count, setCount] = useState<number>(1), live = view.mode === 'live';
  const send = (r: GiftRule) => run({ c: 'gift', event: testGift(r, count, name.trim() || undefined) });
  return <>
    {live && <div class="box warn"><p>Сейчас режим эфира: считаются только настоящие подарки, поэтому тестовые выключены.</p><Sure ask="Счёт раунда сбросится. Перейти?" onYes={() => run({ c: 'mode', mode: 'test' })}>Перейти в тестовый режим</Sure></div>}
    <div class="row2"><label class="field"><span>Имя зрителя</span><input value={name} placeholder="Случайное" maxLength={30} disabled={live} onInput={(e) => setName(e.currentTarget.value)} /></label><div class="field"><span>Сколько за раз</span><Pick value={count} disabled={live} onPick={(v: number) => setCount(v)} options={[[1, '×1'], [5, '×5'], [20, '×20'], [100, '×100']]} /></div></div>
    <div class="send">{TEAMS.map((t) => <div key={t} class={t}><h3>{NAME[t]}</h3>{view.settings.gifts.filter((g) => g.team === t && g.enabled).sort((a, b) => a.coins - b.coins).map((g) => <button key={g.id} type="button" disabled={live} onClick={() => send(g)}><img src={iconUrl(g.icon)} alt="" /><span>{g.name}</span><b>+{formatScore((g.points ?? g.coins) * count)}</b></button>)}</div>)}</div>
    <div class="field"><span>Поток случайных подарков</span><Pick value={view.bot} disabled={live} onPick={(rate) => run({ c: 'bot', rate })} options={[[0, 'Выкл'], [2, 'Тихо'], [7, 'Живо'], [40, 'Шквал'], [1500, 'Нагрузка']]} /><small>{view.bot ? `${formatScore(view.bot)} в секунду. ` : ''}«Нагрузка» шлёт 1 500 подарков в секунду и проверяет, что игра не тормозит.</small></div>
  </>;
}

const SOURCES: ReadonlyArray<readonly [SourceMode, string]> = [['tikfinity', 'TikFinity'], ['euler', 'Euler Stream'], ['bridge', 'Свой сервер'], ['custom', 'Другой'], ['off', 'Выкл']];
const STATUS = { off: 'Нет подключения', connecting: 'Подключаемся', online: 'На связи', error: 'Нет связи' } as const;
const page = () => `${location.origin}${location.pathname}`;
function Copy({ text, disabled }: { text: string; disabled?: boolean }) {
  const [done, set] = useState(false), box = useRef<HTMLInputElement>(null); useEffect(() => { if (!done) return; const t = setTimeout(() => set(false), 2500); return () => clearTimeout(t); }, [done]);
  const copy = async () => { try { await navigator.clipboard.writeText(text); } catch { box.current?.select(); document.execCommand('copy'); } set(true); };
  return <div class="copy"><input ref={box} readOnly value={text} aria-label="Ссылка для эфира" onFocus={(e) => e.currentTarget.select()} /><button type="button" class="btn go" disabled={disabled} onClick={() => void copy()}>{done ? 'Скопировано' : 'Скопировать ссылку'}</button></div>;
}
/** Эфир с одного телефона: TikTok показывает зрителям экран, а подарки приносит облачный Euler Stream, ему программа на компьютере не нужна */
function PhoneLive({ view, run, patch, show }: Props) {
  const src = view.settings.source, set = (p: Partial<Settings['source']>) => patch({ source: { ...src, mode: 'euler', ...p } }), ready = src.mode === 'euler' && !!src.username && !!src.eulerKey;
  const go = () => { if (view.mode !== 'live') run({ c: 'mode', mode: 'live' }); show?.(); };
  return <>
    <section class="step"><h3><i>1</i>Подключите подарки</h3>
      <p class="text">Зарегистрируйтесь на <a href="https://www.eulerstream.com" target="_blank" rel="noreferrer">eulerstream.com</a>, создайте там ключ (API key) и вставьте сюда. Бесплатного тарифа хватает.</p>
      <div class="row2"><Field label="Аккаунт TikTok" placeholder="@username" value={src.username} onCommit={(username) => set({ username: cleanName(username) })} /><Field label="Ключ Euler Stream" secret value={src.eulerKey} onCommit={(eulerKey) => set({ eulerKey: eulerKey.trim() })} /></div>
      {src.mode === 'euler' && <LinkBox view={view} run={run} />}
    </section>
    <section class="step"><h3><i>2</i>Разверните игру</h3>
      {NEEDS_ICON && <p class="text">На iPhone сначала уберите адрес сайта: в Safari нажмите «Поделиться», затем «На экран „Домой“», и открывайте игру с этой иконки. Аккаунт и ключ впишите уже там.</p>}
      <button type="button" class="btn go" disabled={!ready} onClick={go}>Показать на весь экран</button>
      <p class="text">{ready ? 'Кнопки и адрес пропадут, счёт пойдёт только по настоящим подаркам. Чтобы вернуться, коснитесь экрана и нажмите «Выйти».' : 'Сначала впишите аккаунт и ключ.'}</p>
    </section>
    <section class="step"><h3><i>3</i>Начните эфир в TikTok</h3>
      <ol><li>Включите режим «Не беспокоить»: зрители видят весь экран телефона.</li><li>В TikTok нажмите «+», выберите LIVE, затем «Мобильные игры» (Mobile gaming).</li><li>Начните эфир и разрешите запись экрана. На iPhone выберите в списке TikTok.</li><li>Вернитесь в игру и коснитесь её один раз, чтобы пошёл звук. На игре должна гореть метка LIVE.</li></ol>
      <p class="text">Если «Мобильных игр» нет в списке, TikTok ещё не открыл их вашему аккаунту.</p>
    </section>
  </>;
}
function LinkBox({ view, run }: Pick<Props, 'view' | 'run'>) {
  return <div class={cx('link', view.link.status)}><i /><div><b>{STATUS[view.link.status]}</b><p>{view.link.detail}</p>{view.link.received > 0 && <p>Принято подарков: {formatScore(view.link.received)}. Последний: {view.link.lastGift}</p>}</div><button type="button" class="btn" onClick={() => run({ c: 'reconnect' })}>Переподключить</button></div>;
}
function LiveTab(props: Props) {
  const [phone, set] = useState(() => !!props.show && matchMedia('(pointer: coarse)').matches);
  return <>{props.show && <Pick value={phone ? 'phone' : 'pc'} onPick={(v) => set(v === 'phone')} options={[['phone', 'Эфир с телефона'], ['pc', 'Эфир с компьютера']]} />}{phone ? <PhoneLive {...props} /> : <DeskLive {...props} />}<ModeBox {...props} /></>;
}
function DeskLive({ view, run, patch }: Props) {
  const src = view.settings.source, set = (p: Partial<Settings['source']>) => patch({ source: { ...src, ...p } }), own = view.server || !HOSTED;
  // через свой сервер панель управляет игрой в OBS напрямую, на сайте настройки едут в ссылке
  const link = view.server ? `${page()}?obs=1` : streamLink(page(), view.settings);
  const need = view.server ? '' : src.mode === 'off' ? 'Сначала выберите в первом шаге, откуда приходят подарки.' : (src.mode === 'euler' && (!src.username || !src.eulerKey)) || (src.mode === 'custom' && !src.customUrl) ? 'Сначала заполните первый шаг.' : '';
  const popup = () => { if (window.open(`${page()}?obs=1`, 'gvb-game', 'popup,width=450,height=800')) location.href = `${page()}?panel=1`; };
  return <>
    <section class="step"><h3><i>1</i>Подключите подарки</h3>
      <Pick value={src.mode} onPick={(mode) => set({ mode })} options={SOURCES.filter(([m]) => m !== 'bridge' || own || src.mode === 'bridge')} />
      {src.mode === 'off' && <p class="text">Подарки TikTok передаёт программа-посредник. Проще всего TikFinity: установите её на этот компьютер и войдите в свой аккаунт. Euler Stream работает без установки, но нужен бесплатный ключ.</p>}
      {src.mode === 'tikfinity' && <><p class="text">Откройте <a href="https://tikfinity.zerody.one" target="_blank" rel="noreferrer">TikFinity</a> на этом компьютере и впишите в ней свой аккаунт. Если браузер спросит про доступ к приложениям или локальной сети, разрешите.</p>{(own || src.tikfinityUrl !== DEFAULT_SETTINGS.source.tikfinityUrl) && <Field label="Адрес TikFinity" value={src.tikfinityUrl} onCommit={(tikfinityUrl) => set({ tikfinityUrl: tikfinityUrl.trim() || DEFAULT_SETTINGS.source.tikfinityUrl })} />}</>}
      {src.mode === 'euler' && <><p class="text">Зарегистрируйтесь на <a href="https://www.eulerstream.com" target="_blank" rel="noreferrer">eulerstream.com</a>, создайте ключ API и вставьте его сюда.</p><div class="row2"><Field label="Аккаунт TikTok" placeholder="@username" value={src.username} onCommit={(username) => set({ username: cleanName(username) })} /><Field label="Ключ Euler Stream" secret value={src.eulerKey} onCommit={(eulerKey) => set({ eulerKey: eulerKey.trim() })} /></div></>}
      {src.mode === 'bridge' && <><Field label="Аккаунт, который ведёт эфир" placeholder="@username" value={src.username} onCommit={(username) => set({ username: cleanName(username) })} hint="Эфир должен уже идти" /><p class="text">Работает, когда игра запущена на компьютере командой npm start. Сервер читает эфир через неофициальную библиотеку tiktok-live-connector.</p></>}
      {src.mode === 'custom' && <Field label="Адрес WebSocket" placeholder="wss://…" value={src.customUrl} onCommit={(customUrl) => set({ customUrl: customUrl.trim() })} hint="Сервис шлёт JSON: event, giftName, diamondCount, repeatCount, nickname" />}
      {src.mode !== 'off' && <LinkBox view={view} run={run} />}
    </section>
    <section class="step"><h3><i>2</i>Скопируйте ссылку</h3>
      <Copy text={need ? '' : link} disabled={!!need} />
      <p class="text">{need || (view.server ? 'По этой ссылке открывается чистая игра без кнопок. Управляйте ей отсюда.' : 'По ней открывается чистая игра без кнопок, все настройки уже внутри. Поменяли что-то в панели, скопируйте ссылку заново.')}{!need && src.mode === 'euler' && ' В ссылке ваш ключ, не показывайте её зрителям.'}</p>
    </section>
    <section class="step"><h3><i>3</i>Вставьте её в TikTok LIVE Studio</h3>
      <ol><li>Выберите вертикальную сцену.</li><li>Добавьте источник «Ссылка» (Link) и вставьте адрес.</li><li>Размер источника: ширина 1080, высота 1920.</li><li>Проверьте звук и начинайте эфир. На игре должна гореть метка LIVE. OFFLINE значит, что связи с подарками нет.</li></ol>
      <details><summary>В LIVE Studio горит OFFLINE или нет ссылки</summary><p class="text">Откройте игру отдельным окном и добавьте в LIVE Studio захват этого окна. Панель останется здесь. Окно игры не сворачивайте и не закрывайте другими окнами.</p><button type="button" class="btn" onClick={popup}>Открыть игру отдельным окном</button></details>
    </section>
  </>;
}
function ModeBox({ view, run }: Props) {
  return <div class="box"><h3>{view.mode === 'live' ? 'Режим эфира включён' : 'Сейчас тестовый режим'}</h3><p>{view.mode === 'live' ? 'Счёт и статистика складываются только из настоящих подарков.' : 'Когда придёт первый настоящий подарок, игра сама перейдёт в режим эфира и начнёт раунд с нуля. Тестовые очки в него не попадут.'}</p>
      <Sure ask="Счёт раунда сбросится. Перейти?" onYes={() => run({ c: 'mode', mode: view.mode === 'live' ? 'test' : 'live' })}>{view.mode === 'live' ? 'Вернуться в тест' : 'Перейти в режим эфира'}</Sure></div>;
}

function GiftsTab({ view, patch }: Props) {
  const rules = view.settings.gifts, save = (gifts: GiftRule[]) => patch({ gifts }), edit = (id: string, p: Partial<GiftRule>) => save(rules.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const add = (r: Partial<GiftRule>) => { let id = (r.name ?? 'gift').toLowerCase(); while (rules.some((x) => x.id === id)) id += '-'; save([...rules, { id, name: 'Новый подарок', team: 'girls', coins: 1, points: null, icon: 'gift', aliases: [], enabled: true, onScreen: false, ...r }]); };
  return <>
    <p class="text">Очки равны цене подарка в монетах. На эфире цена приходит от TikTok. Чтобы дать своё число, впишите его в «Очки».</p>
    {view.unknown.length > 0 && <div class="box warn"><h3>Подарки не из списка</h3>{view.unknown.map((u) => <div key={u.name} class="unk"><span>{u.name}<small>{u.coins ? `${formatScore(u.coins)} мон., ` : ''}пришло {formatScore(u.count)}</small></span>{TEAMS.map((t) => <button key={t} type="button" class={cx('tag', t)} onClick={() => add({ name: u.name, team: t, coins: u.coins || 1 })}>{NAME[t]}</button>)}</div>)}</div>}
    <div class="field"><span>Кому идёт подарок не из списка</span><select value={view.settings.unknown} onChange={(e) => patch({ unknown: e.currentTarget.value as Settings['unknown'] })}><option value="viewer-team">Команде, за которую зритель уже дарил</option><option value="girls">Всегда GIRLS</option><option value="boys">Всегда BOYS</option><option value="ignore">Никому</option></select></div>
    {TEAMS.map((t) => <section key={t} class={cx('rules', t)}><h3>{NAME[t]}<button type="button" class="btn" onClick={() => add({ team: t })}>Добавить</button></h3>{rules.filter((r) => r.team === t).map((r) => <div key={r.id} class={cx('rule', !r.enabled && 'off')}>
      <label class="ico"><img src={iconUrl(r.icon)} alt="" /><select aria-label="Картинка" value={r.icon} onChange={(e) => edit(r.id, { icon: e.currentTarget.value })}>{ICONS.map((i) => <option key={i} value={i}>{i}</option>)}</select></label>
      <div class="nm"><Field value={r.name} placeholder="Имя, как в TikTok" onCommit={(name) => name.trim() && edit(r.id, { name: name.trim() })} /></div>
      <label class="n"><small>Монеты</small><Field type="number" min={1} value={String(r.coins)} placeholder="Монеты" onCommit={(v) => edit(r.id, { coins: Math.max(1, Math.round(Number(v)) || 1) })} /></label>
      <label class="n"><small>Очки</small><Field type="number" min={0} value={r.points === null ? '' : String(r.points)} placeholder={String(r.coins)} onCommit={(v) => edit(r.id, { points: v.trim() === '' ? null : Math.max(0, Math.round(Number(v)) || 0) })} /></label>
      <div class="acts"><Switch label="Считать" on={r.enabled} onChange={(enabled) => edit(r.id, { enabled })} /><Switch label="На экране" on={r.onScreen} onChange={(onScreen) => edit(r.id, { onScreen })} /><button type="button" class="btn" onClick={() => edit(r.id, { team: t === 'girls' ? 'boys' : 'girls' })}>К {t === 'girls' ? 'BOYS' : 'GIRLS'}</button><Sure ask="Удалить?" onYes={() => rules.length > 1 && save(rules.filter((x) => x.id !== r.id))}>Убрать</Sure></div>
    </div>)}</section>)}
    <Sure ask="Вернуть начальный список?" onYes={() => save(structuredClone(DEFAULT_GIFTS))}>Вернуть начальный список</Sure>
  </>;
}

function RoundTab({ view, patch, run }: Props) {
  const s = view.settings, pct = (v: number) => `${Math.round(v * 100)}%`;
  return <>
    <div class="field"><span>Сколько очков перевеса доводят стену до края</span><Pick value={s.goal} onPick={(goal) => patch({ goal })} options={[[100, '100'], [500, '500'], [1000, '1 000'], [5000, '5 000'], [20000, '20 000']]} /><small>Чем больше число, тем дольше раунд. Подарок дороже этого числа выигрывает сразу.</small></div>
    <div class="field"><span>Лимит времени</span><Pick value={s.limitSeconds} onPick={(limitSeconds) => patch({ limitSeconds })} options={[[0, 'Нет'], [120, '2 мин'], [180, '3 мин'], [300, '5 мин'], [600, '10 мин']]} /><small>{s.limitSeconds ? 'Когда время выйдет, победит тот, кто дальше протолкал стену.' : 'Раунд идёт, пока стена не дойдёт до края.'}</small></div>
    <div class="row2"><Field label="Своё число очков" type="number" min={10} max={1000000} value={String(s.goal)} onCommit={(v) => patch({ goal: Number(v) || s.goal })} /><Field label="Показ победителя, секунд" type="number" min={6} max={60} value={String(s.resultSeconds)} onCommit={(v) => patch({ resultSeconds: Number(v) || s.resultSeconds })} /></div>
    <Switch label="Следующий раунд начинается сам" on={s.autoNext} onChange={(autoNext) => patch({ autoNext })} />
    {s.limitSeconds > 0 && <Switch label="При ничьей ещё 20 секунд до первого подарка" on={s.overtime} onChange={(overtime) => patch({ overtime })} />}
    <Switch label="Показывать, какой подарок за какую команду" on={s.showGifts} onChange={(showGifts) => patch({ showGifts })} />
    <hr />
    <Slide label="Эффекты" value={s.sound} show={pct} onChange={(sound) => patch({ sound })} /><Slide label="Музыка" value={s.music} show={pct} onChange={(music) => patch({ music })} />
    <Switch label="Голос диктора" on={s.voice} onChange={(voice) => patch({ voice })} />
    <Switch label="Выключить весь звук" on={view.muted} onChange={(on) => run({ c: 'mute', on })} />
    <button type="button" class="btn" onClick={() => run({ c: 'sound-check' })}>Проверить звук</button>
    <hr />
    <Slide label="Отступ сверху под кнопки TikTok" value={s.safeTop} min={0} max={320} step={10} show={(v) => `${v} px`} onChange={(safeTop) => patch({ safeTop })} /><Slide label="Отступ снизу под чат" value={s.safeBottom} min={0} max={600} step={10} show={(v) => `${v} px`} onChange={(safeBottom) => patch({ safeBottom })} />
    <div class="field"><span>Графика</span><Pick value={s.quality} onPick={(quality) => patch({ quality })} options={[['auto', 'Сама'], ['high', 'Высокая'], ['low', 'Экономная']]} /><small>Сейчас {view.fps} кадров в секунду</small></div>
  </>;
}

function Book({ view, run, mode }: Props & { mode: Mode }) {
  const l = view.ledgers[mode], row = (t: string, a: number, b: number) => <tr><td>{formatScore(a)}</td><th>{t}</th><td>{formatScore(b)}</td></tr>;
  return <section class={cx('book', mode)}><h3>{mode === 'live' ? 'Настоящие подарки' : 'Тестовые подарки'}<Sure ask="Стереть?" onYes={() => run({ c: 'reset-stats', mode })}>Обнулить</Sure></h3>
    <table><thead><tr><th class="girls">GIRLS</th><th /><th class="boys">BOYS</th></tr></thead><tbody>{row('победы', l.girls.wins, l.boys.wins)}{row('подарки', l.girls.gifts, l.boys.gifts)}{row('монеты', l.girls.coins, l.boys.coins)}{row('очки', l.girls.points, l.boys.points)}</tbody></table>
    <p>Раундов: {l.rounds}{l.draws ? `, ничьих: ${l.draws}` : ''}</p></section>;
}
function StatsTab(p: Props) {
  const { view } = p;
  return <>
    <div class="box"><h3>Счёт на экране: GIRLS {view.wins.girls} : {view.wins.boys} BOYS</h3><p>Сколько раундов выиграла каждая команда. Перед новым эфиром начинается с 0 : 0 сам, если с последней победы прошло больше шести часов.</p><Sure ask="Обнулить?" onYes={() => p.run({ c: 'reset-wins', mode: view.mode })}>Обнулить счёт</Sure></div>
    <Book {...p} mode="live" /><Book {...p} mode="test" />
    <h3>Лучшие в этом раунде</h3><div class="tops">{TEAMS.map((t) => <ol key={t} class={t}>{view.top[t].length ? view.top[t].map((s) => <li key={s.userId}><span>{s.userName}</span><b>{formatScore(s.points)}</b></li>) : <li class="none">Пока никого</li>}</ol>)}</div>
    <h3>Прошедшие раунды</h3>{view.history.length ? <table class="hist"><tbody>{view.history.map((r) => <tr key={r.at}><td>{r.round}</td><td class={r.winner}>{r.winner === 'draw' ? 'Ничья' : NAME[r.winner]}</td><td>{formatScore(r.girls)} : {formatScore(r.boys)}</td><td>{r.mode === 'live' ? 'эфир' : 'тест'}</td></tr>)}</tbody></table> : <p class="text">Раундов ещё не было.</p>}
    <p class="text tech">Получено событий: {formatScore(view.queue.received)}, склеено в серии: {formatScore(view.queue.merged)}, ждут: {formatScore(view.queue.size)}, кадров в секунду: {view.fps}{view.server ? ', свой сервер на связи' : ''}</p>
  </>;
}

export function Panel({ api, onClose }: { api: PanelApi; onClose?: () => void }) {
  const [view, set] = useState<View | null>(null), [tab, go] = useState<(typeof TABS)[number][0]>('test'), body = useRef<HTMLDivElement>(null);
  useEffect(() => api.subscribe(set), [api]); useEffect(() => { body.current?.scrollTo(0, 0); }, [tab]);
  if (!view) return <div class="panel lost"><h2>Ищем игру</h2><p>Откройте игру в соседней вкладке этого браузера. Игрой внутри OBS или LIVE Studio эта панель не управляет: её настройки едут в ссылке для эфира.</p></div>;
  const run = api.run, patch = (p: Partial<Settings>) => run({ c: 'settings', settings: { ...view.settings, ...p } }), props: Props = { view, run, patch, show: api.show }, on = view.phase === 'countdown' || view.phase === 'play' || view.phase === 'overtime' || view.phase === 'final';
  return <div class="panel">
    <header>
      <div class="state"><span class={cx('mode', view.mode)}>{view.mode === 'live' ? 'ЭФИР' : 'ТЕСТ'}</span><span>{view.paused ? 'Пауза' : PHASE[view.phase]}{view.round > 0 && view.phase !== 'idle' ? `, раунд ${view.round}` : ''}</span><b>{on && (view.phase === 'overtime' || (view.phase === 'play' && view.settings.limitSeconds)) ? formatTime(view.time) : ''}</b>{onClose && <button type="button" class="close" aria-label="Закрыть панель" onClick={onClose}><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></button>}</div>
      <div class="score" aria-label="Счёт побед"><b class="girls">{view.wins.girls}</b><span>победы</span><b class="boys">{view.wins.boys}</b></div>
      <div class="main">{on ? <><button type="button" class="btn" onClick={() => run({ c: 'pause', on: !view.paused })}>{view.paused ? 'Продолжить' : 'Пауза'}</button><button type="button" class="btn go" onClick={() => run({ c: 'finish' })}>Завершить раунд</button></> : <button type="button" class="btn go" onClick={() => run({ c: 'start' })}>{view.phase === 'result' ? 'Следующий раунд' : 'Начать раунд'}</button>}{api.show && <button type="button" class="btn" onClick={() => api.show!()}>На весь экран</button>}{view.phase !== 'idle' && <Sure ask="Остановить?" onYes={() => run({ c: 'stop' })}>Стоп</Sure>}</div>
      <nav>{TABS.map(([id, label]) => <button key={id} type="button" class={cx(tab === id && 'on')} aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}>{label}</button>)}</nav>
    </header>
    <div class="body" ref={body}>{tab === 'test' ? <TestTab {...props} /> : tab === 'live' ? <LiveTab {...props} /> : tab === 'gifts' ? <GiftsTab {...props} /> : tab === 'round' ? <RoundTab {...props} /> : <StatsTab {...props} />}</div>
  </div>;
}
