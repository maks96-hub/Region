import { ControlEvent, InvalidUniqueIdError, SignAPIError, SignatureRateLimitError, TikTokLiveConnection, UserOfflineError, WebcastEvent } from 'tiktok-live-connector';

/**
 * Мост к эфиру TikTok. Официального открытого API подарков у TikTok нет, поэтому здесь используется
 * tiktok-live-connector: он читает тот же поток, что и страница эфира. Может перестать работать после
 * изменений на стороне TikTok — тогда выручит TikFinity или обновление библиотеки.
 */
export class TikTokLink {
  status = 'off'; detail = 'Не подключено'; #conn = null; #user = ''; #timer = null; #wait = 5000; #run = 0; #idle = null;
  constructor(h) { this.h = h; }
  #set(status, detail) { this.status = status; this.detail = detail; this.h.onStatus(status, detail); }

  async connect(raw) {
    clearTimeout(this.#idle); const user = raw.trim().replace(/^@/, '').slice(0, 60); if (!/^[\w.]+$/.test(user)) { this.#set('error', 'Имя аккаунта TikTok может содержать только латинские буквы, цифры, точку и подчёркивание'); return; }
    if (user === this.#user && (this.status === 'online' || this.status === 'connecting')) { this.h.onStatus(this.status, this.detail); return; }
    this.disconnect(true); this.#user = user; this.#wait = 5000; await this.#open();
  }
  async #open() {
    const my = ++this.#run, user = this.#user; this.#set('connecting', `Подключаемся к эфиру @${user}…`);
    // старые сообщения чата при входе не нужны: иначе подарки до запуска засчитались бы заново
    const c = (this.#conn = new TikTokLiveConnection(user, { processInitialData: false, enableExtendedGiftInfo: true, ...(process.env.EULER_API_KEY ? { signApiKey: process.env.EULER_API_KEY } : {}) }));
    c.on(WebcastEvent.GIFT, (d) => { if (my === this.#run) this.h.onGift(d); });
    c.on(ControlEvent.ERROR, (e) => { if (my === this.#run) console.error('TikTok, ошибка потока:', e?.info ?? e?.exception?.message ?? e?.message ?? e); });
    c.on(ControlEvent.DISCONNECTED, () => { if (my === this.#run) this.#again('Связь с эфиром прервалась'); });
    if (WebcastEvent.STREAM_END) c.on(WebcastEvent.STREAM_END, () => { if (my === this.#run) this.#again('Эфир завершён', 60_000); });
    try { await c.connect(); if (my !== this.#run) return; this.#wait = 5000; this.#set('online', `Подключено к эфиру @${user}, ждём подарки`); }
    catch (e) {
      if (my !== this.#run) return;
      if (e instanceof InvalidUniqueIdError) { this.#set('error', `Аккаунт @${user} не найден`); return; }
      if (e instanceof UserOfflineError) return this.#again(`@${user} сейчас не в эфире`, 30_000);
      if (e instanceof SignatureRateLimitError) return this.#again('Сервис подписи ограничил число подключений', 120_000);
      if (e instanceof SignAPIError) return this.#again('Сервис подписи TikTok недоступен', 60_000);
      const text = String(e?.message ?? e); if (/ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ETIMEDOUT|ENETUNREACH|ECONNRESET/.test(text)) return this.#again('TikTok не открывается с этого компьютера. Проверьте интернет или VPN', 15_000);
      console.error(`TikTok, подключение к @${user}:`, text);
      if (/room id|roominfo|SIGI_STATE/i.test(text)) return this.#again(`Не нашли эфир @${user}. Проверьте имя и что эфир уже идёт. Если всё верно, TikTok мог закрыть доступ с этого адреса`, 15_000);
      this.#again(`Не удалось подключиться к @${user}. Подробности в окне сервера`);
    }
  }
  #again(why, wait = this.#wait) { this.#run++; clearTimeout(this.#timer); const c = this.#conn; this.#conn = null; try { c?.disconnect(); } catch { /* уже закрыто */ } this.#wait = Math.min(this.#wait * 1.7, 120_000); this.#set('error', `${why}. Повторим через ${Math.round(wait / 1000)} с`); this.#timer = setTimeout(() => void this.#open(), wait); }
  /** Все окна игры закрыты: через минуту отпускаем эфир */
  idle() { if (this.status === 'off') return; clearTimeout(this.#idle); this.#idle = setTimeout(() => this.disconnect(), 60_000); this.#idle.unref?.(); }
  disconnect(quiet = false) { this.#run++; clearTimeout(this.#timer); clearTimeout(this.#idle); const c = this.#conn; this.#conn = null; this.#user = ''; try { c?.disconnect(); } catch { /* уже закрыто */ } if (!quiet && this.status !== 'off') this.#set('off', 'Не подключено'); }
}
