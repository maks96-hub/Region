import { pick } from '../core/math';
import type { GiftEvent, GiftRule, Team, Via } from '../core/types';

const NAMES = ['Anna', 'Max', 'Кира', 'Leo', 'Mia', 'Тимур', 'Sofia', 'Артём', 'Emma', 'Daniel', 'Алиса', 'Noah', 'Lina', 'Марк', 'Zoe', 'Илья', 'Chloe', 'Денис', 'Eva', 'Oscar'];
let n = 0;

/** Искусственный подарок. Метка origin: 'test' не даёт ему попасть в настоящий раунд и в настоящую статистику */
export function testGift(rule: Pick<GiftRule, 'name' | 'coins'>, count = 1, userName = pick(NAMES), via: Via = 'panel'): GiftEvent {
  return { id: `test-${++n}`, origin: 'test', via, giftName: rule.name, coins: rule.coins, count, userId: `test:${userName.toLowerCase()}`, userName };
}

/** Поток случайных подарков: изображает оживлённый эфир и служит нагрузочной проверкой */
export class TestBot {
  /** Подарков в секунду, 0 — выключен */
  rate = 0;
  private debt = 0;
  private mood: Team = 'girls';
  private moodLeft = 0;
  constructor(private rules: () => GiftRule[], private send: (e: GiftEvent) => void) {}

  tick(dt: number) {
    if (this.rate <= 0) return;
    // перевес время от времени переходит к другой команде, иначе борьба выглядит скучно
    if ((this.moodLeft -= dt) <= 0) { this.mood = Math.random() < 0.5 ? 'girls' : 'boys'; this.moodLeft = 5 + Math.random() * 9; }
    this.debt = Math.min(this.debt + dt * this.rate, 20_000);
    while (this.debt >= 1) { this.debt--; this.one(); }
  }
  private one() {
    const team: Team = Math.random() < 0.68 ? this.mood : this.mood === 'girls' ? 'boys' : 'girls';
    const list = this.rules().filter((r) => r.enabled && r.team === team).sort((a, b) => a.coins - b.coins);
    if (!list.length) return;
    // дешёвые подарки приходят намного чаще дорогих
    let i = 0; while (i < list.length - 1 && Math.random() < 0.24) i++;
    this.send(testGift(list[i], i === 0 && Math.random() < 0.3 ? 1 + ((Math.random() * 5) | 0) : 1, pick(NAMES), 'bot'));
  }
}
