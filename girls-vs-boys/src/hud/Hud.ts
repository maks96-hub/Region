import { formatTime } from '../core/math';
import { TEAMS, type Phase, type RoundResult, type ScoredGift, type Settings, type Team } from '../core/types';
import type { Game } from '../game/Game';
import { avatar, esc, giftImg } from './icons';

const NAME: Record<Team, string> = { girls: 'GIRLS', boys: 'BOYS' };
const MAX_TOASTS = 2, TOAST_LIFE = 3.6;

interface Toast { key: string; el: HTMLElement; left: number; dirty?: boolean }
interface Waiting { key: string; g: ScoredGift; points: number }
interface Side { num: HTMLElement; feed: HTMLElement; text: string; toasts: Toast[]; wait: Waiting[] }

const $ = <T extends HTMLElement = HTMLElement>(root: HTMLElement, sel: string) => root.querySelector<T>(sel)!;
/** Перезапускает CSS-анимацию класса */
function kick(el: HTMLElement, cls: string) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

/** Когда на экране победителя к счёту прибавляется победа, в секундах от начала показа */
const SCORE_AT = 1.75;

/**
 * Всё, что написано поверх сцены: счёт побед, подарки зрителей, победа.
 * Очков зрители не видят: кто ведёт в раунде, показывает стена.
 */
export class Hud {
  readonly root = document.createElement('div');
  private side: Record<Team, Side>;
  private clock: HTMLElement; private badge: HTMLElement; private center: HTMLElement; private win: HTMLElement; private banner: HTMLElement; private gifts: HTMLElement; private label: HTMLElement; private note: HTMLElement;
  private clockText = ''; private big = ''; private bannerLeft = 0; private final: { el: Record<Team, HTMLElement>; winner: Team | null; t: number } | null = null; private winBar: HTMLElement | null = null; private winTime: HTMLElement | null = null; private resultLen = 1;
  onTick: (n: number) => void = () => {};
  /** К счёту прибавилась победа */
  onScore: (t: Team) => void = () => {};

  constructor(private game: Game) {
    this.root.className = 'hud';
    const plate = (t: Team) => { const num = `<span class="num"><b>0</b></span>`, name = `<span class="name">${NAME[t]}</span>`; return `<div class="plate ${t}"><div class="cells">${t === 'girls' ? name + num : num + name}</div></div>`; };
    this.root.innerHTML = `
      <header class="top">
        <div class="logo" aria-label="GIRLS VS BOYS"><span class="lg">GIRLS</span><span class="lv">VS</span><span class="lb">BOYS</span></div>
        <div class="gifts"></div>
      </header>
      <div class="board">${plate('girls')}<div class="mid"><div class="badge"><i></i><span>TEST</span></div><div class="label">WINS</div><div class="clock" hidden></div></div>${plate('boys')}</div>
      ${TEAMS.map((t) => `<div class="feed ${t}"></div>`).join('')}
      <div class="banner"></div><div class="center"></div><div class="hint">PUSH THE WALL TO THE EDGE</div><div class="win"></div><div class="note"></div>`;
    const r = this.root; this.clock = $(r, '.clock'); this.badge = $(r, '.badge'); this.center = $(r, '.center'); this.win = $(r, '.win'); this.banner = $(r, '.banner'); this.gifts = $(r, '.gifts'); this.label = $(r, '.label'); this.note = $(r, '.note');
    const side = (t: Team): Side => ({ num: $(r, `.plate.${t} .num b`), feed: $(r, `.feed.${t}`), text: '0', toasts: [], wait: [] });
    this.side = { girls: side('girls'), boys: side('boys') };
    this.setMode();
  }

  apply(s: Settings) {
    this.gifts.hidden = !s.showGifts; if (!s.showGifts) return;
    const row = (t: Team) => { const list = s.gifts.filter((g) => g.team === t && g.onScreen && g.enabled).sort((a, b) => a.coins - b.coins).slice(0, 4); return list.length ? `<div class="gr ${t}"><b>${NAME[t]}</b>${list.map((g) => giftImg(g.icon)).join('')}</div>` : ''; };
    this.gifts.innerHTML = TEAMS.map(row).join(''); this.gifts.hidden = !this.gifts.innerHTML;
  }
  setMode() { this.root.dataset.mode = this.game.mode; this.sign(); }
  /** Метка режима. OFFLINE видит в первую очередь ведущий: игра включена, а подарки не приходят */
  link(on: boolean) { if (on !== this.linked) { this.linked = on; this.sign(); } }
  private linked = true;
  private sign() { const live = this.game.mode === 'live'; this.root.dataset.link = live && !this.linked ? 'off' : 'on'; $(this.badge, 'span').textContent = !live ? 'TEST' : this.linked ? 'LIVE' : 'OFFLINE'; }

  // ——— подарки ———
  /** Только запоминает: за один кадр подарков бывают десятки, а перерисовать ленту достаточно один раз */
  gift(g: ScoredGift) {
    const s = this.side[g.team], key = `${g.event.userId}|${g.event.giftName}`, on = s.toasts.find((t) => t.key === key);
    if (on) { on.left = TOAST_LIFE; on.dirty = true; return; }
    const w = s.wait.find((x) => x.key === key); if (w) { w.points += g.points; return; }
    s.wait.push({ key, g, points: g.points });
    // при наплыве показываем самые крупные подарки: мелкие уже сдвинули стену
    if (s.wait.length > 14) { s.wait.sort((a, b) => b.points - a.points); s.wait.length = 10; }
  }
  private show(s: Side, w: Waiting) {
    const { event: e, rule } = w.g, el = document.createElement('div'); el.className = `toast t-${w.g.tier}`;
    el.innerHTML = `${avatar(e.userName, e.avatar)}<span class="who"><b>${esc(e.userName)}</b><small>${e.origin === 'test' ? '<em>TEST</em>' : ''}${esc(rule?.name ?? e.giftName)}</small></span>${giftImg(rule?.icon ?? 'gift', e.picture)}`;
    s.feed.prepend(el); s.toasts.unshift({ key: w.key, el, left: TOAST_LIFE });
  }
  private drop(t: Toast) { t.el.classList.add('out'); setTimeout(() => t.el.remove(), 260); }
  bannerFor(g: ScoredGift, seconds: number) {
    const e = g.event, s = this.side[g.team], key = `${e.userId}|${e.giftName}`; s.wait = s.wait.filter((x) => x.key !== key); s.toasts = s.toasts.filter((x) => { if (x.key === key) x.el.remove(); return x.key !== key; }); this.root.classList.add('scene'); this.banner.className = `banner ${g.team} t-${g.tier}`; void this.banner.offsetWidth; this.banner.classList.add('on'); this.bannerLeft = seconds;
    this.banner.innerHTML = `<div>${avatar(e.userName, e.avatar)}<span><b>${esc(e.userName)}</b><small>${e.origin === 'test' ? '<em>TEST</em>' : ''}${esc(g.rule?.name ?? e.giftName)}</small></span>${giftImg(g.rule?.icon ?? 'gift', e.picture)}</div>`;
  }

  // ——— раунд ———
  phase(p: Phase) {
    this.root.dataset.phase = p; 
    if (p !== 'result') { this.win.className = 'win'; this.win.innerHTML = ''; this.winBar = this.winTime = null; this.final = null; }
    if (p === 'countdown') this.clearFeeds();
    if (p === 'countdown') this.shout(`ROUND<b>${this.game.round}</b>`, 'rn'); else if (p === 'play') this.shout('GO!', 'go'); else if (p === 'overtime') this.shout('OVERTIME<small>FIRST GIFT WINS</small>', 'ot'); else if (p === 'idle' || p === 'result') this.shout('', '');
  }
  private shout(html: string, cls: string) { this.big = html; this.center.innerHTML = html ? `<div class="${cls}">${html}</div>` : ''; }
  result(r: RoundResult) {
    this.clearFeeds(); this.bannerLeft = 0; this.banner.classList.remove('on'); this.root.classList.remove('scene'); this.resultLen = this.game.settings.resultSeconds;
    const w = r.winner, head = w === 'draw' ? `<span class="l1">DRAW</span>` : `<span class="l1">${NAME[w]}</span><span class="l2">WIN</span>`;
    this.win.className = `win ${w}`; void this.win.offsetWidth; this.win.classList.add('on');
    this.win.innerHTML = `<h1>${head}</h1><div class="final"><b class="girls"></b><i>:</i><b class="boys"></b></div>${r.mvp ? `<div class="mvp"><i>MVP</i>${avatar(r.mvp.userName, r.mvp.avatar)}<b>${esc(r.mvp.userName)}</b></div>` : ''}${this.game.settings.autoNext ? `<div class="next"><b></b><span>NEXT ROUND</span><i><u></u></i></div>` : ''}`;
    this.final = { el: { girls: $(this.win, '.final .girls'), boys: $(this.win, '.final .boys') }, winner: w === 'draw' ? null : w, t: 0 };
    this.winBar = this.win.querySelector('.next u'); this.winTime = this.win.querySelector('.next b');
  }
  private clearFeeds() { for (const t of TEAMS) { const s = this.side[t]; s.toasts.forEach((x) => x.el.remove()); s.toasts = []; s.wait = []; } }

  update(dt: number) {
    const g = this.game, busy = this.bannerLeft > 0, wins = g.wins[g.mode];
    for (const t of TEAMS) {
      const s = this.side[t], text = String(wins[t]); if (text !== s.text) { s.text = text; s.num.textContent = text; s.num.dataset.len = String(Math.min(4, text.length)); }
      for (const x of s.toasts) if (x.dirty) { x.dirty = false; kick(x.el, 'again'); }
      if (busy) continue; // пока идёт сцена крупного подарка, лента ждёт своей очереди
      const rush = s.wait.length > 3 ? 2.6 : 1; for (const x of s.toasts) x.left -= dt * rush;
      while (s.toasts.length && (s.toasts.at(-1)!.left <= 0 || (s.wait.length && s.toasts.length >= MAX_TOASTS && s.toasts.at(-1)!.left < TOAST_LIFE - 0.9))) this.drop(s.toasts.pop()!);
      if (s.wait.length && s.toasts.length < MAX_TOASTS) this.show(s, s.wait.shift()!);
    }
    if (this.bannerLeft > 0 && (this.bannerLeft -= dt) <= 0) { this.banner.classList.remove('on'); this.root.classList.remove('scene'); }

    // часы есть только у раунда с лимитом времени
    const p = g.phase, sec = Math.ceil(g.time - 1e-6), timed = g.settings.limitSeconds > 0 || p === 'overtime', text = !timed ? '' : p === 'play' || p === 'overtime' ? formatTime(g.time) : p === 'final' || p === 'result' ? '0:00' : formatTime(g.settings.limitSeconds), label = p === 'overtime' ? 'OVERTIME' : 'WINS';
    if (this.label.textContent !== label) { this.label.textContent = label; this.label.dataset.long = label.length > 5 ? '1' : ''; }
    if (text !== this.clockText) { this.clockText = text; this.clock.hidden = !text; this.clock.textContent = text; const hot = timed && ((p === 'play' && sec <= 10) || p === 'overtime'); this.clock.classList.toggle('hot', hot); if (hot) { kick(this.clock, 'tick'); if (p === 'play' && sec > 0) this.onTick(sec); } }
    if (p === 'countdown') { const n = Math.min(3, Math.ceil(g.time)); if (g.time <= 3 && this.big !== String(n) && n > 0) { this.shout(String(n), 'n'); this.onTick(100 + n); } }
    if (this.final) this.tally(this.final, wins, dt);
    if (this.winBar) this.winBar.style.transform = `scaleX(${Math.max(0, Math.min(1, g.time / this.resultLen))})`;
    if (this.winTime) { const s = String(Math.max(0, sec)); if (this.winTime.textContent !== s) this.winTime.textContent = s; }
    const note = g.paused ? 'PAUSE' : ''; if (this.note.textContent !== note) this.note.textContent = note;
  }
  /** Счёт на экране победителя: сначала прежний, потом победителю прибавляется победа */
  private tally(f: NonNullable<Hud['final']>, wins: Record<Team, number>, dt: number) {
    const was = f.t; f.t += dt; const w = f.winner, hit = !!w && was < SCORE_AT && f.t >= SCORE_AT;
    for (const t of TEAMS) { const text = String(Math.max(0, wins[t] - (t === w && f.t < SCORE_AT ? 1 : 0))); if (f.el[t].textContent !== text) f.el[t].textContent = text; }
    if (hit) { kick(f.el[w], 'up'); this.onScore(w); }
  }
}
