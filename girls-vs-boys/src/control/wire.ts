import type { GiftEvent, Ledger, LinkState, LinkStatus, Mode, Phase, RoundResult, Settings, Supporter, Team, Via } from '../core/types';

/** Что панель может попросить у игры */
export type Command =
  | { c: 'gift'; event: GiftEvent }
  | { c: 'start' } | { c: 'finish' } | { c: 'stop' } | { c: 'pause'; on: boolean }
  | { c: 'mode'; mode: Mode }
  | { c: 'settings'; settings: Settings }
  | { c: 'reset-stats'; mode: Mode } | { c: 'reset-wins'; mode: Mode }
  | { c: 'bot'; rate: number }
  | { c: 'reconnect' }
  | { c: 'sound-check' }
  | { c: 'mute'; on: boolean };

/** Состояние игры для панели: обновляется несколько раз в секунду */
export interface View {
  mode: Mode; phase: Phase; round: number; time: number; paused: boolean; muted: boolean; bot: number;
  /** Браузер разрешил игре звук */
  heard: boolean;
  /** Счёт на экране: победы в текущем режиме */
  wins: Record<Team, number>;
  score: Record<Team, number>; bank: Record<Team, number>;
  ledgers: Record<Mode, Ledger>; history: RoundResult[]; top: Record<Team, Supporter[]>;
  unknown: Array<{ name: string; giftId?: number; coins: number; count: number; picture?: string; origin: Mode }>;
  link: LinkState; settings: Settings; server: boolean; fps: number; queue: { size: number; received: number; merged: number };
}

export type Wire =
  | { t: 'cmd'; cmd: Command }
  | { t: 'view'; view: View }
  | { t: 'hello' }
  | { t: 'gift'; via: Via; data: unknown }
  | { t: 'tiktok-status'; status: LinkStatus; detail: string }
  | { t: 'tiktok'; action: 'connect'; username: string }
  | { t: 'tiktok'; action: 'disconnect' };
