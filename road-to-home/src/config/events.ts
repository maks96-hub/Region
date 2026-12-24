import type { EventId } from '../core/types';

export interface EventInfo {
  name: string; note: string; tone: 'good' | 'bad' | 'info' | 'rare';
  seconds: number;
  /** Вес при случайном выборе. 0 — сам не выпадает, только по подарку или из панели */
  weight: number;
}

export const EVENTS: Record<EventId, EventInfo> = {
  animals: { name: 'Стадо на дороге', note: 'Тормозим, пока все не перейдут', tone: 'info', seconds: 14, weight: 9 },
  balloons: { name: 'Парад воздушных шаров', note: 'Все метры вперёд ×2, пока шары в небе', tone: 'good', seconds: 45, weight: 8 },
  rival: { name: 'Гонка с соперником', note: 'Подарки вперёд помогают обойти его', tone: 'rare', seconds: 40, weight: 9 },
  roadblock: { name: 'Завал на дороге', note: 'Любые подарки разбирают камни', tone: 'bad', seconds: 45, weight: 8 },
  rain: { name: 'Ливень', note: 'Дорога мокрая, дворники на полную', tone: 'info', seconds: 60, weight: 6 },
  storm: { name: 'Гроза', note: 'Машина идёт медленнее, молнии бьют рядом', tone: 'bad', seconds: 60, weight: 5 },
  fogbank: { name: 'Стена тумана', note: 'Видно только свет своих фар', tone: 'bad', seconds: 40, weight: 4 },
  rainbow: { name: 'Радуга', note: 'Удача: метры вперёд ×1,5', tone: 'good', seconds: 40, weight: 5 },
  puncture: { name: 'Прокол колеса', note: 'Едем на запаске, пока не починим', tone: 'bad', seconds: 18, weight: 5 },
  double: { name: 'Двойные метры', note: 'Каждый подарок считается дважды', tone: 'good', seconds: 45, weight: 4 },
  fireworks: { name: 'Салют', note: 'Просто потому что красиво', tone: 'good', seconds: 22, weight: 3 },
  aurora: { name: 'Полярное сияние', note: 'Наступает ночь, и небо загорается', tone: 'rare', seconds: 50, weight: 3 },
  megabridge: { name: 'Мост-гигант', note: 'Километр над водой', tone: 'rare', seconds: 45, weight: 4 },
  megatunnel: { name: 'Длинный тоннель', note: 'Окна закрыть, фары включить', tone: 'info', seconds: 35, weight: 3 },
  meteors: { name: 'Метеоритный дождь', note: 'Камни падают прямо у дороги', tone: 'rare', seconds: 26, weight: 3 },
  ufo: { name: 'НЛО', note: 'Никто не знает, где оно вас высадит', tone: 'rare', seconds: 11, weight: 3 },
  rarecar: { name: 'Редкая машина', note: 'Такую раскраску не купить', tone: 'rare', seconds: 180, weight: 2 },
  secret: { name: 'Секретная локация', note: 'Её нет ни на одной карте', tone: 'rare', seconds: 0, weight: 2 },
};
export const EVENT_ORDER = Object.keys(EVENTS) as EventId[];
