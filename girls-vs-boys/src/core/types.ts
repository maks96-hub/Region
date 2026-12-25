export type Team = 'girls' | 'boys';
export const TEAMS: readonly Team[] = ['girls', 'boys'];
export const rival = (t: Team): Team => (t === 'girls' ? 'boys' : 'girls');

/** Откуда пришёл подарок. Тестовые события не попадают ни в счёт настоящего раунда, ни в его статистику */
export type Origin = 'live' | 'test';
export type Via = 'panel' | 'bot' | 'tikfinity' | 'euler' | 'bridge' | 'custom' | 'webhook';

export interface GiftEvent {
  id: string;
  origin: Origin;
  via: Via;
  giftName: string;
  giftId?: number;
  /** Цена одного подарка в монетах */
  coins: number;
  count: number;
  userId: string;
  userName: string;
  avatar?: string;
  picture?: string;
}

export type Tier = 'small' | 'medium' | 'large' | 'epic' | 'legendary';

export interface GiftRule {
  id: string;
  name: string;
  aliases: string[];
  team: Team;
  /** Справочная цена: нужна для тестов и подписи в панели. На эфире цена приходит вместе с подарком */
  coins: number;
  /** Сколько очков даёт один подарок. null — столько же, сколько он стоит монет */
  points: number | null;
  icon: string;
  enabled: boolean;
  /** Показывать в панели подарков на экране */
  onScreen: boolean;
}

/** Подарок, уже засчитанный команде */
export interface ScoredGift {
  event: GiftEvent;
  team: Team;
  rule: GiftRule | null;
  points: number;
  tier: Tier;
  /** Сколько подарков подряд прислал этот зритель этой команде */
  combo: number;
  /** Очки записаны в следующий раунд: подарок пришёл между раундами */
  banked: boolean;
}

/** final — победитель уже известен, стена доезжает до края */
export type Phase = 'idle' | 'countdown' | 'play' | 'overtime' | 'final' | 'result';
export type Mode = Origin;
export type Winner = Team | 'draw';

export interface Supporter { userId: string; userName: string; avatar?: string; points: number; gifts: number; team: Team }

export interface TeamTotals { gifts: number; coins: number; points: number; wins: number }
export interface Ledger { girls: TeamTotals; boys: TeamTotals; draws: number; rounds: number }

export interface RoundResult {
  round: number; mode: Mode; winner: Winner; girls: number; boys: number; at: number; mvp: Supporter | null;
}

export type UnknownGiftPolicy = 'viewer-team' | 'girls' | 'boys' | 'ignore';
export type SourceMode = 'off' | 'tikfinity' | 'euler' | 'bridge' | 'custom';

export interface Settings {
  v: 2;
  /** Какой перевес в очках доводит стену до края */
  goal: number;
  /** Предел длины раунда в секундах. 0 — играем, пока стена не дойдёт до края */
  limitSeconds: number;
  resultSeconds: number;
  autoNext: boolean;
  overtime: boolean;
  unknown: UnknownGiftPolicy;
  gifts: GiftRule[];
  safeTop: number;
  safeBottom: number;
  showGifts: boolean;
  sound: number;
  music: number;
  /** Диктор объявляет раунды, смену лидера и победителя */
  voice: boolean;
  quality: 'auto' | 'high' | 'low';
  source: { mode: SourceMode; username: string; tikfinityUrl: string; eulerKey: string; customUrl: string };
}

export type LinkStatus = 'off' | 'connecting' | 'online' | 'error';
export interface LinkState { mode: SourceMode; status: LinkStatus; detail: string; received: number; lastGift: string | null }
