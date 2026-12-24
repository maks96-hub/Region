import { create } from 'zustand';
import type { Banner, FinishStats, GameSnapshot, Settings, Toast } from './types';
import { cloneDefaults } from '../config/settings';

/** Состояние, на которое смотрят интерфейс эфира и панель. Пишет сюда только игра (или канал связи с ней) */
export interface GameStore {
  snap: GameSnapshot | null; settings: Settings; toasts: Toast[]; banner: Banner | null; finish: FinishStats | null;
  /** Подтверждённая связь с окном игры — важно для панели, открытой отдельно */
  linked: boolean; audioLocked: boolean; error: string | null;
}
export const useGame = create<GameStore>(() => ({ snap: null, settings: cloneDefaults(), toasts: [], banner: null, finish: null, linked: false, audioLocked: true, error: null }));

/** Числа, которые меняются каждый кадр. Интерфейс читает их напрямую, минуя React */
export const live = { distance: 0, kmh: 0, pending: 0 };
