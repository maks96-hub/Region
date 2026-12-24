import type { SkinId, VehicleId } from '../core/types';

export interface VehicleInfo {
  id: VehicleId; name: string; note: string;
  /** Метр, на котором машина открывается сама */
  unlockAt: number;
  /** Множитель к базовой скорости */
  speed: number;
  paint: string; engine: { base: number; growl: number; whine: number };
}

export const VEHICLES: Record<VehicleId, VehicleInfo> = {
  hatch: { id: 'hatch', name: 'Старый хэтчбек', note: 'Чемоданы на крыше, 312 тысяч на одометре', unlockAt: 0, speed: 1, paint: '#c4502f', engine: { base: 46, growl: 0.55, whine: 0 } },
  retro: { id: 'retro', name: 'Ретро «Чайка»', note: 'Хром, белые бока шин и никакой спешки', unlockAt: 60_000, speed: 1.02, paint: '#7fc4b4', engine: { base: 40, growl: 0.7, whine: 0 } },
  suv: { id: 'suv', name: 'Внедорожник «Тайга»', note: 'Дорога — это рекомендация', unlockAt: 150_000, speed: 1.05, paint: '#6d7a4c', engine: { base: 34, growl: 0.85, whine: 0 } },
  sedan: { id: 'sedan', name: 'Премиум-седан «Маэстро»', note: 'Тишина в салоне, буря под капотом', unlockAt: 270_000, speed: 1.1, paint: '#1d2b44', engine: { base: 42, growl: 0.35, whine: 0.05 } },
  sport: { id: 'sport', name: 'Спорткупе «Оса»', note: 'Шесть цилиндров и ноль терпения', unlockAt: 400_000, speed: 1.16, paint: '#f0b01e', engine: { base: 58, growl: 0.8, whine: 0.05 } },
  ev: { id: 'ev', name: 'Электрокар «Нова»', note: 'Из 2199 года, заряжается от подарков', unlockAt: 560_000, speed: 1.2, paint: '#e9edef', engine: { base: 90, growl: 0.05, whine: 0.8 } },
  race: { id: 'race', name: 'Гоночный «№ 7»', note: 'Сняли с трассы прямо во время гонки', unlockAt: 720_000, speed: 1.27, paint: '#1f5fd0', engine: { base: 72, growl: 1, whine: 0.2 } },
  super: { id: 'super', name: 'Суперкар «Феникс»', note: 'Домой — с огнём из выхлопа', unlockAt: 880_000, speed: 1.35, paint: '#d8301f', engine: { base: 66, growl: 1, whine: 0.1 } },
};
export const VEHICLE_ORDER = Object.keys(VEHICLES) as VehicleId[];
export const SKINS: Record<SkinId, string> = { stock: 'Заводской цвет', gold: 'Золотой', chrome: 'Хромовый', neon: 'Неоновый' };
