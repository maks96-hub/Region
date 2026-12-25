/** Открыта с иконки на экране телефона: адреса сайта там нет и так */
export const INSTALLED = (navigator as { standalone?: boolean }).standalone === true || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;
/** iPhone не разворачивает сайты на весь экран. Адрес пропадает, только если открыть игру с иконки */
export const NEEDS_ICON = !document.documentElement.requestFullscreen && !INSTALLED && matchMedia('(pointer: coarse)').matches;

/** Полный экран для эфира: на экране остаётся одна игра, без кнопок, панели и адреса сайта */
export class Showcase {
  on = false;
  private calm = 0; private back = -9999; private native = false; private lock: { release(): Promise<void> } | null = null;
  private quit = document.createElement('button');

  constructor(box: HTMLElement, private onChange: (on: boolean) => void) {
    this.quit.type = 'button'; this.quit.className = 'quit'; this.quit.textContent = 'Выйти из полного экрана'; this.quit.onclick = () => this.leave(); box.append(this.quit);
    // телефон сам выходит из полного экрана, когда открывают TikTok. Панель при этом показывать нельзя: её увидят зрители
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && this.on && !document.hidden && performance.now() - this.back > 1500) this.set(false); });
    document.addEventListener('visibilitychange', () => { this.back = performance.now(); if (this.on && !document.hidden) void this.awake(); });
    for (const n of ['pointermove', 'pointerdown'] as const) box.addEventListener(n, (e) => { if (this.on) this.stir(e.pointerType !== 'mouse' && n === 'pointerdown'); });
    box.addEventListener('click', (e) => { if (this.on && this.native && e.target !== this.quit && !document.fullscreenElement) this.expand(); });
  }

  toggle() { if (this.on) this.leave(); else this.enter(); }
  /** Вызывать прямо из нажатия, иначе браузер откажет. iPhone разворачивает только видео: там всё лишнее просто прячется внутри страницы */
  enter() { this.native = false; this.set(true); this.expand(); }
  leave() { this.set(false); if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); }

  private expand() { void document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => { this.native = true; }).catch(() => {}); }
  private set(on: boolean) {
    if (on === this.on) return; this.on = on; document.body.classList.toggle('show', on); this.quit.classList.remove('seen');
    if (on) { this.stir(false); void this.awake(); } else { clearTimeout(this.calm); document.body.classList.remove('calm'); void this.lock?.release().catch(() => {}); this.lock = null; }
    this.onChange(on);
  }
  /** Мышь прячется сама. На телефоне касание на три секунды показывает кнопку выхода */
  private stir(touch: boolean) { document.body.classList.remove('calm'); if (touch) this.quit.classList.add('seen'); clearTimeout(this.calm); this.calm = window.setTimeout(() => { document.body.classList.add('calm'); this.quit.classList.remove('seen'); }, touch ? 3000 : 1500); }
  /** Экран не гаснет, пока идёт показ */
  private async awake() { try { this.lock = (await (navigator as unknown as { wakeLock?: { request(t: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock?.request('screen')) ?? null; } catch { /* мало заряда или старый браузер */ } }
}
