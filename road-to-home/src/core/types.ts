export type Quality = 'low' | 'medium' | 'high';

export type BiomeId =
  | 'countryside' | 'mountains' | 'desert' | 'jungle' | 'snow' | 'megacity' | 'coast' | 'autumn'
  | 'industrial' | 'future' | 'canyon' | 'village' | 'home'
  | 'moon' | 'candy' | 'underwater';

export type VehicleId = 'hatch' | 'retro' | 'suv' | 'sedan' | 'sport' | 'ev' | 'race' | 'super';
export type SkinId = 'stock' | 'gold' | 'chrome' | 'neon';
export type WeatherId = 'clear' | 'cloudy' | 'rain' | 'storm' | 'snow' | 'sandstorm' | 'fog';

export type EventId =
  | 'rain' | 'storm' | 'fogbank' | 'megabridge' | 'megatunnel' | 'animals' | 'ufo' | 'meteors' | 'balloons'
  | 'roadblock' | 'rival' | 'secret' | 'aurora' | 'double' | 'puncture' | 'rainbow' | 'fireworks' | 'rarecar';

export type GiftAction =
  | { type: 'move'; meters: number }
  | { type: 'speed'; factor: number; seconds: number }
  | { type: 'weather'; weather: WeatherId | 'random'; seconds: number }
  | { type: 'vehicle'; vehicle: VehicleId | 'next' | 'random'; seconds: number }
  | { type: 'bonus'; factor: number; seconds: number }
  | { type: 'event'; event: EventId | 'random' }
  | { type: 'location'; biome: BiomeId | 'secret' | 'random' };

export type GiftTier = 'small' | 'medium' | 'large' | 'epic' | 'legendary';
/** Сцена, которую разыгрывает подарок рядом с машиной */
export type AnimId =
  | 'fist' | 'thumb' | 'donut' | 'note' | 'bear' | 'crown' | 'lion' | 'planets' | 'perfume' | 'icecream' | 'crane' | 'cap' | 'poppers'
  | 'moneygun' | 'galaxy' | 'spring' | 'parcel' | 'sparkles';

export interface GiftRule {
  id: string;
  name: string;
  /** Другие названия того же подарка (в TikTok они приходят на английском) */
  aliases: string[];
  /** Числовой ID подарка в TikTok, если известен */
  giftId?: number;
  coins: number;
  /** Имя встроенной иконки, эмодзи или ссылка на картинку */
  icon: string;
  tier: GiftTier | 'auto';
  /** Не задано или 'auto' — сцена выбирается по картинке подарка */
  anim?: AnimId | 'auto';
  enabled: boolean;
  /** Показывать в прайс-листе на экране */
  legend: boolean;
  actions: GiftAction[];
}

/** Подарок в едином внутреннем виде, независимо от источника */
export interface GiftEvent {
  key: string;
  source: 'bridge' | 'tikfinity' | 'custom' | 'webhook' | 'test';
  giftName: string;
  giftId?: number;
  coins: number;
  /** Сколько новых штук пришло именно этим событием (серии уже учтены) */
  count: number;
  userId: string;
  userName: string;
  avatar?: string;
  picture?: string;
}

export interface ViewerStats {
  id: string; name: string; avatar?: string;
  coins: number; gifts: number; forward: number; backward: number; last: number;
}

export interface Records {
  bestJourneySeconds: number | null;
  biggestPush: { name: string; meters: number } | null;
  biggestPull: { name: string; meters: number } | null;
  topSpeed: number;
  bestStreak: { name: string; gift: string; count: number } | null;
  journeys: number;
}

export interface FeedItem {
  id: number; user: string; avatar?: string; gift: string; icon: string; count: number;
  meters: number; text: string; test: boolean; at: number;
}
export interface LogItem { id: number; text: string; tone: 'good' | 'bad' | 'info' | 'rare'; at: number }

export interface ActiveEffect { id: string; label: string; tone: 'good' | 'bad' | 'info' | 'rare'; until: number; total: number }

export interface Challenge {
  title: string; hint: string; progress: number; goal: number; until: number; total: number; tone: 'bad' | 'rare';
}

export type LinkStatus = 'off' | 'connecting' | 'online' | 'error';
export interface IntegrationState { mode: IntegrationMode; status: LinkStatus; detail: string; received: number; lastGift: string | null }
export type IntegrationMode = 'off' | 'bridge' | 'tikfinity' | 'custom';

export interface Settings {
  rev: number;
  /** Версия набора настроек: по ней старые сохранения приводятся к новым правилам */
  v: number;
  gifts: GiftRule[];
  /** Что делать с подарком, которого нет в списке */
  fallback: { enabled: boolean; metersPerCoin: number };
  baseSpeed: number;
  autoEvents: boolean;
  eventIntervalSec: number;
  trafficEnabled: boolean;
  /** Длина игровых суток в минутах, 0 — время стоит */
  dayMinutes: number;
  audio: { enabled: boolean; master: number; music: number; engine: number; ambience: number; sfx: number };
  video: {
    quality: Quality; autoScale: boolean; bloom: boolean; ao: boolean; particles: number; shake: boolean;
    cinematicCamera: boolean; viewDistance: number;
  };
  hud: {
    scale: number; safeTop: number; safeBottom: number; showLegend: boolean; showLocation: boolean; showLeaders: boolean; showFeed: boolean;
  };
  tiktok: { mode: IntegrationMode; username: string; tikfinityUrl: string; customUrl: string; autoConnect: boolean };
}

/** Подарок, которого нет в списке правил: панель предлагает настроить его одним нажатием */
export interface UnknownGift { name: string; giftId?: number; coins: number; picture?: string; count: number }

export interface GameSnapshot {
  /** Внутренние часы игры, с: по ним отсчитываются эффекты и испытания */
  now: number; testing: boolean; unknown: UnknownGift[]; paused: boolean;
  started: boolean; running: boolean; finished: boolean;
  distance: number; speed: number; goal: number;
  biome: BiomeId; biomeName: string; nextBiomeName: string; nextBiomeIn: number;
  vehicle: VehicleId; vehicleName: string; skin: SkinId; unlocked: VehicleId[];
  weather: WeatherId; time: number;
  totalGifts: number; totalCoins: number; elapsed: number;
  pending: number; multiplier: number; warping: boolean;
  effects: ActiveEffect[]; challenge: Challenge | null;
  feed: FeedItem[]; log: LogItem[]; leaders: ViewerStats[]; helpers: ViewerStats[]; saboteurs: ViewerStats[]; viewers: number;
  records: Records; achievements: string[]; visited: BiomeId[];
  integration: IntegrationState; fps: number; instances: number;
}

export interface Toast {
  id: number; tier: GiftTier; user: string; avatar?: string; icon: string; gift: string; count: number;
  headline: string; sub: string; tone: 'good' | 'bad' | 'info' | 'rare'; test: boolean;
}
export interface Banner { id: number; kind: 'location' | 'achievement' | 'vehicle' | 'event' | 'milestone'; title: string; sub: string; tone?: 'good' | 'bad' | 'info' | 'rare' }
export interface FinishStats { seconds: number; gifts: number; coins: number; viewers: number; best: boolean; heroes: ViewerStats[] }

/** Команды панели управления */
export type Command =
  | { name: 'start' } | { name: 'pause' } | { name: 'resume' } | { name: 'newJourney' }
  | { name: 'setDistance'; meters: number } | { name: 'addMeters'; meters: number }
  | { name: 'setSpeed'; kmh: number }
  | { name: 'setLocation'; biome: BiomeId }
  | { name: 'setVehicle'; vehicle: VehicleId; skin?: SkinId }
  | { name: 'setWeather'; weather: WeatherId } | { name: 'setTime'; hour: number }
  | { name: 'event'; event: EventId | 'random' }
  | { name: 'testGift'; giftId: string; count: number; user?: string }
  | { name: 'testStorm'; on: boolean }
  | { name: 'settings'; settings: Settings }
  | { name: 'resetLeaders' } | { name: 'clearTest' } | { name: 'resetAll' }
  | { name: 'reconnect' };
