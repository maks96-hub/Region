/**
 * Общее состояние 3D-сцены. Меняется напрямую, без перерисовки React:
 * прокрутка и мышь пишут сюда, а сцена читает каждый кадр.
 */
export const stage = {
  /** 0 = океан и корабль, 1 = глобус «центра управления» */
  lift: 0,
  /** 0..1, выход маршрутов и судна при первой загрузке */
  intro: 0,
  pointer: { x: 0, y: 0 },
  /** Какая точка Земли смотрит на зрителя */
  view: { lon: 44, lat: 20 },
  target: { lon: 44, lat: 20 },
  dragging: false,
  /** Время последнего действия пользователя с глобусом, мс */
  touchedAt: -1e9,
  activeHub: null as string | null,
  reducedMotion: false,
  visible: true,
}

export const HOME_VIEW = { lon: 44, lat: 20 }
export const NETWORK_VIEW = { lon: 58, lat: 24 }
