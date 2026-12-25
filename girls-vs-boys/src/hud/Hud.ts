import { formatScore, formatTime } from '../core/math';
import { TEAMS, type Phase, type RoundResult, type ScoredGift, type Settings, type Team } from '../core/types';
import type { Game } from '../game/Game';
import { avatar, esc, giftImg, splash } from './icons';

const NAME: Record<Team, string> = { girls: 'GIRLS', boys: 'BOYS' };
const MAX_TOASTS = 2, TOAST_LIFE = 3.6;

interface Toast { key: string; el: HTMLElement; count: number; points: number; left: number; value: number; dirty?: boolean }
interface Waiting { key: string; g: ScoredGift; count: number; points: number }
interface Side { plate: HTMLElement; num: HTMLElement; feed: HTMLElement; combo: HTMLElement; shown: number; text: string; toasts: Toast[]; wait: Waiting[]; comboLeft: number; bump: boolean; next: ScoredGift | null }

const $ = <T extends HTMLElement = HTMLElement>(root: HTMLElement, sel: string) => root.querySelector<T>(sel)!;
/** Перезапускает CSS-анимацию класса */
function kick(el: HTMLElement, cls: string) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

/** Всё, что написано поверх сцены: счёт, таймер, подарки зрителей, победа */
export class Hud {
  readonly root = document.createElement('div');
  private side: Record<Team, Side>;
  private clock: HTMLElement; private badge: HTMLElement; private center: HTMLElement; private win: HTMLElement; private banner: HTMLElement; private gifts: HTMLElement; private roundEl: HTMLElement; private note: HTMLElement;
  private clockText = ''; private goalText = ''; private big = ''; private bannerLeft = 0; private winBar: HTMLElement | null = null; private winTime: HTMLElement | null = null; private resultLen = 1;
  onTick: (n: number) => void = () => {};

  constructor(private game: Game) {
    this.root.className = 'hud';
    const plate = (t: Team) => { const num = `<span class="num"><b>0</b></span>`, name = `<span class="name">${NAME[t]}</span>`; return `<div class="plate ${t}"><i class="aura"></i><div class="cells">${t === 'girls' ? num + name : name + num}</div></div>`; };
    this.root.innerHTML = `
      <header class="top">
        <div class="logo" aria-label="GIRLS VS BOYS"><span class="lg">GIRLS</span><span class="lv">VS</span><span class="lb">BOYS</span></div>
        <div class="gifts"></div>
      </header>
      <div class="board">${plate('girls')}<div class="mid"><div class="badge"><i></i><span>TEST</span></div><div class="clock">0:00</div><div class="round"></div></div>${plate('boys')}</div>
      ${TEAMS.map((t) => `<div class="feed ${t}"></div><div class="combo ${t}"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><polygon class="s1" points="${splash(13, 0.62)}"/><polygon class="s2" points="${splash(13, 0.62)}"/></svg><b></b><span></span></div>`).join('')}
      <div class="banner"></div><div class="center"></div><div class="hint">PUSH THE WALL TO THE EDGE</div><div class="win"></div><div class="note"></div>`;
    const r = this.root; this.clock = $(r, '.clock'); this.badge = $(r, '.badge'); this.center = $(r, '.center'); this.win = $(r, '.win'); this.banner = $(r, '.banner'); this.gifts = $(r, '.gifts'); this.roundEl = $(r, '.round'); this.note = $(r, '.note');
    const side = (t: Team): Side => ({ plate: $(r, `.plate.${t}`), num: $(r, `.plate.${t} .num b`), feed: $(r, `.feed.${t}`), combo: $(r, `.combo.${t}`), shown: 0, text: '0', toasts: [], wait: [], comboLeft: 0, bump: false, next: null });
    this.side = { girls: side('girls'), boys: side('boys') };
    this.setMode();
  }

  apply(s: Settings) {
    this.gifts.hidden = !s.showGifts; if (!s.showGifts) return;
    const list = (t: Team) => s.gifts.filter((g) => g.team === t && g.onScreen && g.enabled).sort((a, b) => a.coins - b.coins).slice(0, 4), cols = { girls: list('girls'), boys: list('boys') };
    const row = (t: Team, i: number) => { const g = cols[t][i]; return g ? `<div class="gr ${t}">${giftImg(g.icon)}<b>+${formatScore(g.points ?? g.coins)}</b></div>` : '<div class="gr none"></div>'; };
    const n = Math.max(cols.girls.length, cols.boys.length); this.gifts.innerHTML = n ? `<div class="gh girls">GIRLS</div><div class="gh boys">BOYS</div>${Array.from({ length: n }, (_, i) => row('girls', i) + row('boys', i)).join('')}` : ''; this.gifts.hidden = !n;
  }
  setMode() { this.root.dataset.mode = this.game.mode; this.sign(); }
  /** Метка режима. OFFLINE видит в первую очередь ведущий: игра включена, а подарки не приходят */
  link(on: boolean) { if (on !== this.linked) { this.linked = on; this.sign(); } }
  private linked = true;
  private sign() { const live = this.game.mode === 'live'; this.root.dataset.link = live && !this.linked ? 'off' : 'on'; $(this.badge, 'span').textContent = !live ? 'TEST' : this.linked ? 'LIVE' : 'OFFLINE'; }

  // ——— подарки ———
  /** Только запоминает: за один кадр подарков бывают десятки, а перерисовать табло достаточно один раз */
  gift(g: ScoredGift) {
    const s = this.side[g.team]; s.bump = true;
    if (g.combo > 1 && g.tier !== 'epic' && g.tier !== 'legendary') s.next = g;
    const key = `${g.event.userId}|${g.event.giftName}`, on = s.toasts.find((t) => t.key === key);
    if (on) { on.count += g.event.count; on.points += g.points; on.left = TOAST_LIFE; on.dirty = true; return; }
    const w = s.wait.find((x) => x.key === key); if (w) { w.count += g.event.count; w.points += g.points; return; }
    s.wait.push({ key, g, count: g.event.count, points: g.points });
    // при наплыве показываем самые крупные подарки: очки мелких уже в счёте
    if (s.wait.length > 14) { s.wait.sort((a, b) => b.points - a.points); s.wait.length = 10; }
  }
  private fill(t: Toast) { $(t.el, '.x').textContent = t.count > 1 ? `×${formatScore(t.count)}` : ''; $(t.el, '.p').textContent = `+${formatScore(t.points)}`; }
  private show(s: Side, w: Waiting) {
    const { event: e, rule } = w.g, el = document.createElement('div'); el.className = `toast t-${w.g.tier}`;
    el.innerHTML = `${avatar(e.userName, e.avatar)}<span class="who"><b>${esc(e.userName)}</b><small>${e.origin === 'test' ? '<em>TEST</em>' : ''}${esc(rule?.name ?? e.giftName)}</small></span>${giftImg(rule?.icon ?? 'gift', e.picture)}<span class="x"></span><span class="p"></span>`;
    const t: Toast = { key: w.key, el, count: w.count, points: w.points, left: TOAST_LIFE, value: w.points }; this.fill(t); s.feed.prepend(el); s.toasts.unshift(t);
  }
  private drop(t: Toast) { t.el.classList.add('out'); setTimeout(() => t.el.remove(), 260); }
  private combo(g: ScoredGift) { const s = this.side[g.team]; const x = $(s.combo, 'b'); x.textContent = `×${formatScore(g.combo)}`; x.dataset.len = String(Math.min(7, x.textContent.length)); const icon = $(s.combo, 'span'), id = g.rule?.icon ?? 'gift'; if (icon.dataset.id !== id) { icon.dataset.id = id; icon.innerHTML = giftImg(id, g.event.picture); } s.comboLeft = 2.4; kick(s.combo, 'on'); }
  bannerFor(g: ScoredGift, seconds: number) {
    const e = g.event, s = this.side[g.team], key = `${e.userId}|${e.giftName}`; s.wait = s.wait.filter((x) => x.key !== key); s.toasts = s.toasts.filter((x) => { if (x.key === key) x.el.remove(); return x.key !== key; }); this.root.classList.add('show'); this.banner.className = `banner ${g.team} t-${g.tier}`; void this.banner.offsetWidth; this.banner.classList.add('on'); this.bannerLeft = seconds;
    this.banner.innerHTML = `<div>${avatar(e.userName, e.avatar)}<span><b>${esc(e.userName)}</b><small>${e.origin === 'test' ? '<em>TEST</em>' : ''}${esc(g.rule?.name ?? e.giftName)}${e.count > 1 ? ` ×${formatScore(e.count)}` : ''}</small></span><strong>+${formatScore(g.points)}</strong></div>`;
  }

  // ——— раунд ———
  phase(p: Phase) {
    this.root.dataset.phase = p; 
    if (p !== 'result') { this.win.className = 'win'; this.win.innerHTML = ''; this.winBar = this.winTime = null; }
    if (p === 'countdown') { this.clearFeeds(); for (const t of TEAMS) { this.side[t].shown = 0; } }
    if (p === 'countdown') this.shout(`ROUND<b>${this.game.round}</b>`, 'rn'); else if (p === 'play') this.shout('GO!', 'go'); else if (p === 'overtime') this.shout('OVERTIME<small>FIRST GIFT WINS</small>', 'ot'); else if (p === 'idle' || p === 'result') this.shout('', '');
  }
  private shout(html: string, cls: string) { this.big = html; this.center.innerHTML = html ? `<div class="${cls}">${html}</div>` : ''; }
  result(r: RoundResult) {
    this.clearFeeds(); this.bannerLeft = 0; this.banner.classList.remove('on'); this.root.classList.remove('show'); this.resultLen = this.game.settings.resultSeconds;
    const w = r.winner, head = w === 'draw' ? `<span class="l1">DRAW</span>` : `<span class="l1">${NAME[w]}</span><span class="l2">WIN</span>`;
    this.win.className = `win ${w}`; void this.win.offsetWidth; this.win.classList.add('on');
    this.win.innerHTML = `<h1>${head}</h1><div class="final"><b class="girls">${formatScore(r.girls)}</b><i>:</i><b class="boys">${formatScore(r.boys)}</b></div>${r.mvp ? `<div class="mvp"><i>MVP</i>${avatar(r.mvp.userName, r.mvp.avatar)}<b>${esc(r.mvp.userName)}</b><span>+${formatScore(r.mvp.points)}</span></div>` : ''}${this.game.settings.autoNext ? `<div class="next"><b></b><span>NEXT ROUND</span><i><u></u></i></div>` : ''}`;
    this.winBar = this.win.querySelector('.next u'); this.winTime = this.win.querySelector('.next b');
  }
  private clearFeeds() { for (const t of TEAMS) { const s = this.side[t]; s.toasts.forEach((x) => x.el.remove()); s.toasts = []; s.wait = []; s.next = null; s.comboLeft = 0; s.combo.classList.remove('on'); } }

  update(dt: number, front: number) {
    const g = this.game, busy = this.bannerLeft > 0;
    for (const t of TEAMS) {
      const s = this.side[t], goal = g.phase === 'idle' ? 0 : g.score[t];
      // счёт догоняет настоящее значение за треть секунды, но начинает расти в тот же кадр
      if (s.shown !== goal) { const d = goal - s.shown; s.shown = Math.abs(d) < 0.6 ? goal : s.shown + Math.sign(d) * Math.max(Math.abs(d) * (1 - Math.exp(-11 * dt)), Math.min(Math.abs(d), 24 * dt)); }
      const text = formatScore(s.shown); if (text !== s.text) { s.text = text; s.num.textContent = text; s.num.dataset.len = String(text.endsWith('M') ? 6 : Math.min(8, text.length)); }
      const lead = g.lead === t && g.phase !== 'idle'; if (s.plate.classList.contains('lead') !== lead) s.plate.classList.toggle('lead', lead);
      if (s.bump) { s.bump = false; kick(s.plate, 'bump'); } if (s.next) { this.combo(s.next); s.next = null; } for (const x of s.toasts) if (x.dirty) { x.dirty = false; this.fill(x); kick(x.el, 'again'); }
      if (s.comboLeft > 0 && (s.comboLeft -= dt) <= 0) s.combo.classList.remove('on'); if (s.comboLeft > 0) s.combo.style.left = `${Math.max(8, Math.min(856, t === 'girls' ? front - 226 : front + 10)).toFixed(1)}px`;
      if (busy) continue; // пока идёт сцена крупного подарка, лента ждёт своей очереди
      const rush = s.wait.length > 3 ? 2.6 : 1; for (const x of s.toasts) x.left -= dt * rush;
      while (s.toasts.length && (s.toasts.at(-1)!.left <= 0 || (s.wait.length && s.toasts.length >= MAX_TOASTS && s.toasts.at(-1)!.left < TOAST_LIFE - 0.9))) this.drop(s.toasts.pop()!);
      if (s.wait.length && s.toasts.length < MAX_TOASTS) this.show(s, s.wait.shift()!);
    }
    if (this.bannerLeft > 0 && (this.bannerLeft -= dt) <= 0) { this.banner.classList.remove('on'); this.root.classList.remove('show'); }

    // без лимита времени главное число — сколько очков осталось до победы, с лимитом — часы
    const p = g.phase, sec = Math.ceil(g.time - 1e-6), timed = g.settings.limitSeconds > 0 || p === 'overtime', left = formatScore(p === 'idle' ? g.settings.goal : p === 'result' ? 0 : g.left), text = !timed ? left : p === 'play' || p === 'overtime' ? formatTime(g.time) : p === 'final' || p === 'result' ? '0:00' : formatTime(g.settings.limitSeconds);
    const goal = p === 'overtime' ? 'OVERTIME' : timed ? `${left} TO WIN` : 'TO WIN', lead = p === 'idle' ? '' : g.lead ?? ''; if (this.goalText !== goal) { this.goalText = goal; this.roundEl.textContent = goal; this.roundEl.dataset.long = goal.length > 8 ? '1' : ''; } if (this.roundEl.dataset.team !== lead) this.roundEl.dataset.team = lead;
    if (text !== this.clockText) { this.clockText = text; this.clock.textContent = text; this.clock.dataset.len = String(text.length); const hot = timed && ((p === 'play' && sec <= 10) || p === 'overtime'); this.clock.classList.toggle('hot', hot); if (hot) { kick(this.clock, 'tick'); if (p === 'play' && sec > 0) this.onTick(sec); } }
    if (p === 'countdown') { const n = Math.min(3, Math.ceil(g.time)); if (g.time <= 3 && this.big !== String(n) && n > 0) { this.shout(String(n), 'n'); this.onTick(100 + n); } }
    if (this.winBar) this.winBar.style.transform = `scaleX(${Math.max(0, Math.min(1, g.time / this.resultLen))})`;
    if (this.winTime) { const s = String(Math.max(0, sec)); if (this.winTime.textContent !== s) this.winTime.textContent = s; }
    const note = g.paused ? 'PAUSE' : ''; if (this.note.textContent !== note) this.note.textContent = note;
  }
}
