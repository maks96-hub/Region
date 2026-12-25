import { GiftBook, tierOf } from '../config/gifts';
import { Emitter } from '../core/emitter';
import { TEAMS, type GiftEvent, type GiftRule, type Ledger, type Mode, type Phase, type RoundResult, type ScoredGift, type Settings, type Supporter, type Team, type TeamTotals, type Winner } from '../core/types';

export const COUNTDOWN = 3.6;
export const OVERTIME = 20;
const COMBO_WINDOW = 8;

export interface GameEvents {
  gift: ScoredGift;
  phase: { phase: Phase; prev: Phase };
  result: RoundResult;
  mode: Mode;
  /** Смена лидера. null — счёт сравнялся */
  lead: Team | null;
  unknown: { event: GiftEvent; team: Team | null };
}

export type AddResult = 'scored' | 'banked' | 'ignored' | 'rejected';

export interface Snapshot { v: 1; at: number; mode: Mode; round: number; phase: Phase; time: number; score: Record<Team, number>; bank: Record<Team, number>; ledger: Ledger; history: RoundResult[]; supporters: Supporter[] }

const totals = (): TeamTotals => ({ gifts: 0, coins: 0, points: 0, wins: 0 });
export const emptyLedger = (): Ledger => ({ girls: totals(), boys: totals(), draws: 0, rounds: 0 });

/**
 * Правила игры без единой строчки графики: раунды, очки, победитель, статистика.
 *
 * Настоящие и тестовые подарки никогда не смешиваются. Игра всегда в одном из двух режимов:
 *  — test: подарки из панели, результаты пишутся в отдельный тестовый журнал;
 *  — live: только события эфира, тестовые отклоняются.
 * Если в тестовом режиме приходит настоящий подарок, игра сама переходит в live и начинает раунд с нуля,
 * чтобы оплаченный подарок не пропал и не лёг поверх тестовых очков.
 */
export class Game extends Emitter<GameEvents> {
  mode: Mode = 'test';
  phase: Phase = 'idle';
  round = 0;
  /** Секунд до конца текущей фазы */
  time = 0;
  paused = false;
  score: Record<Team, number> = { girls: 0, boys: 0 };
  /** Очки подарков, пришедших между раундами */
  bank: Record<Team, number> = { girls: 0, boys: 0 };
  ledgers: Record<Mode, Ledger> = { live: emptyLedger(), test: emptyLedger() };
  history: RoundResult[] = [];
  last: RoundResult | null = null;
  /** Подарки, которых нет в настройках: панель предлагает закрепить их за командой */
  unknown = new Map<string, { name: string; giftId?: number; coins: number; count: number; picture?: string; origin: Mode }>();

  private book: GiftBook;
  private supporters = new Map<string, Supporter>();
  private bankSupporters: Array<[GiftEvent, Team, number]> = [];
  /** За какую команду зритель играет: для подарков не из списка */
  private sides = new Map<string, Team>();
  private combos = new Map<string, { n: number; at: number }>();
  private clock = 0;
  private leader: Team | null = null;

  constructor(public settings: Settings) { super(); this.book = new GiftBook(settings.gifts); }

  apply(settings: Settings) {
    if (settings.gifts !== this.settings.gifts) this.book = new GiftBook(settings.gifts);
    if (this.phase === 'play' && settings.roundSeconds !== this.settings.roundSeconds) this.time = Math.max(1, this.time + settings.roundSeconds - this.settings.roundSeconds);
    this.settings = settings;
    for (const [k, u] of this.unknown) if (this.book.find(u.name, u.giftId)) this.unknown.delete(k);
  }

  // ——— подарки ———

  add(event: GiftEvent): AddResult {
    if (event.origin === 'test' && this.mode === 'live') return 'rejected';
    if (event.origin === 'live' && this.mode === 'test') { this.setMode('live'); this.start(); }
    const rule = this.book.find(event.giftName, event.giftId), team = rule?.team ?? this.fallback(event);
    if (!rule) this.noteUnknown(event, team);
    if (!team) return 'ignored';

    const coins = event.coins || rule?.coins || 1, points = (rule?.points ?? coins) * event.count;
    this.sides.set(event.userId, team);
    const between = this.phase === 'result' || this.phase === 'idle';
    if (between) { this.bank[team] += points; this.bankSupporters.push([event, team, points]); }
    else { this.score[team] += points; this.support(event, team, points); }

    const sum = this.ledgers[this.mode][team];
    sum.gifts += event.count; sum.coins += coins * event.count; sum.points += points;
    this.emit('gift', { event, team, rule, points, tier: tierOf(coins * event.count), combo: this.combo(event, team), banked: between });
    if (!between) this.checkLead();
    if (this.phase === 'overtime' && this.score.girls !== this.score.boys) this.finish();
    return between ? 'banked' : 'scored';
  }

  private fallback(e: GiftEvent): Team | null {
    switch (this.settings.unknown) {
      case 'girls': case 'boys': return this.settings.unknown;
      case 'ignore': return null;
      // зритель ещё ни за кого не играл — поддерживаем отстающих, чтобы подарок не пропал
      default: return this.sides.get(e.userId) ?? (this.score.girls <= this.score.boys ? 'girls' : 'boys');
    }
  }
  private noteUnknown(e: GiftEvent, team: Team | null) {
    const k = (e.giftName || `#${e.giftId}`).toLowerCase(), u = this.unknown.get(k);
    if (u) { u.count += e.count; if (e.coins) u.coins = e.coins; }
    else if (this.unknown.size < 100) this.unknown.set(k, { name: e.giftName || `#${e.giftId}`, giftId: e.giftId, coins: e.coins, count: e.count, picture: e.picture, origin: e.origin });
    this.emit('unknown', { event: e, team });
  }
  private support(e: GiftEvent, team: Team, points: number) {
    const k = `${team}|${e.userId}`, s = this.supporters.get(k);
    if (s) { s.points += points; s.gifts += e.count; if (e.avatar) s.avatar = e.avatar; }
    else this.supporters.set(k, { userId: e.userId, userName: e.userName, avatar: e.avatar, points, gifts: e.count, team });
  }
  private combo(e: GiftEvent, team: Team): number {
    const k = `${e.userId}|${team}|${e.giftName}`, c = this.combos.get(k), n = (c && this.clock - c.at < COMBO_WINDOW ? c.n : 0) + e.count;
    this.combos.set(k, { n, at: this.clock });
    if (this.combos.size > 4000) for (const [q, v] of this.combos) if (this.clock - v.at >= COMBO_WINDOW) this.combos.delete(q);
    return n;
  }
  private checkLead() {
    const { girls, boys } = this.score, now: Team | null = girls === boys ? null : girls > boys ? 'girls' : 'boys';
    if (now !== this.leader) { this.leader = now; this.emit('lead', now); }
  }

  top(team: Team, n = 3): Supporter[] { return [...this.supporters.values()].filter((s) => s.team === team).sort((a, b) => b.points - a.points).slice(0, n); }
  get lead(): Team | null { return this.leader; }

  // ——— раунды ———

  private go(phase: Phase, time: number) { const prev = this.phase; this.phase = phase; this.time = time; this.emit('phase', { phase, prev }); }

  start() {
    this.round++; this.paused = false; this.score = { girls: 0, boys: 0 }; this.supporters.clear(); this.combos.clear(); this.leader = null;
    for (const t of TEAMS) { this.score[t] = this.bank[t]; this.bank[t] = 0; }
    for (const [e, t, p] of this.bankSupporters) this.support(e, t, p);
    this.bankSupporters = [];
    this.go('countdown', COUNTDOWN); this.checkLead();
  }
  /** Завершает раунд сейчас, не дожидаясь таймера */
  finish() {
    if (this.phase === 'idle' || this.phase === 'result') return;
    const { girls, boys } = this.score, winner: Winner = girls === boys ? 'draw' : girls > boys ? 'girls' : 'boys', book = this.ledgers[this.mode];
    book.rounds++; if (winner === 'draw') book.draws++; else book[winner].wins++;
    const result: RoundResult = { round: this.round, mode: this.mode, winner, girls, boys, at: Date.now(), mvp: winner === 'draw' ? null : this.top(winner, 1)[0] ?? null };
    this.last = result; this.history.unshift(result); this.history.length = Math.min(this.history.length, 50);
    this.paused = false; this.go('result', this.settings.resultSeconds); this.emit('result', result);
  }
  /** Останавливает игру и возвращает заставку */
  stop() { this.clearRound(); this.go('idle', 0); }

  tick(dt: number) {
    this.clock += dt;
    if (this.paused || this.phase === 'idle') return;
    this.time -= dt;
    if (this.time > 0) return;
    switch (this.phase) {
      case 'countdown': this.go('play', this.settings.roundSeconds); break;
      case 'play': if (this.settings.overtime && this.score.girls === this.score.boys) this.go('overtime', OVERTIME); else this.finish(); break;
      case 'overtime': this.finish(); break;
      case 'result': if (this.settings.autoNext) this.start(); else this.time = 0; break;
    }
  }

  // ——— режимы и память ———

  /** Смена режима всегда начинает с чистого счёта */
  setMode(mode: Mode) { if (mode === this.mode) return; this.mode = mode; this.clearRound(); this.round = 0; this.go('idle', 0); this.emit('mode', mode); }
  private clearRound() { this.score = { girls: 0, boys: 0 }; this.bank = { girls: 0, boys: 0 }; this.bankSupporters = []; this.supporters.clear(); this.combos.clear(); this.leader = null; this.paused = false; this.last = null; }
  resetStats(mode: Mode) { this.ledgers[mode] = emptyLedger(); this.history = this.history.filter((r) => r.mode !== mode); for (const [k, u] of this.unknown) if (u.origin === mode) this.unknown.delete(k); }

  /** На диск уходит только настоящая игра. Тестовая живёт до перезагрузки страницы */
  snapshot(): Snapshot {
    const live = this.mode === 'live';
    return { v: 1, at: Date.now(), mode: this.mode, round: live ? this.round : 0, phase: live ? this.phase : 'idle', time: live ? this.time : 0, score: live ? { ...this.score } : { girls: 0, boys: 0 }, bank: live ? { ...this.bank } : { girls: 0, boys: 0 }, ledger: this.ledgers.live, history: this.history.filter((r) => r.mode === 'live'), supporters: live ? [...this.supporters.values()] : [] };
  }
  /** Страницу случайно перезагрузили посреди эфира: продолжаем тот же раунд, если прошло меньше десяти минут */
  restore(raw: unknown, now = Date.now()): boolean {
    const s = raw as Snapshot | null;
    if (!s || s.v !== 1 || !s.ledger?.girls || !s.ledger?.boys) return false;
    this.ledgers.live = s.ledger; this.history = Array.isArray(s.history) ? s.history.slice(0, 50) : [];
    if (s.mode !== 'live' || now - s.at > 600_000) return false;
    this.mode = 'live'; this.round = s.round; this.score = { ...s.score }; this.bank = { ...s.bank };
    for (const p of s.supporters ?? []) { this.supporters.set(`${p.team}|${p.userId}`, p); this.sides.set(p.userId, p.team); }
    this.leader = this.score.girls === this.score.boys ? null : this.score.girls > this.score.boys ? 'girls' : 'boys';
    this.last = this.history[0] ?? null;
    this.emit('mode', 'live'); this.go(s.phase === 'result' && !this.last ? 'idle' : s.phase, s.time);
    return true;
  }
}
export type { GiftRule };
