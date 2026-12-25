import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/rubik/wght.css';
import './hud/hud.css';
import './panel/panel.css';
import './page.css';
import { render } from 'preact';
import { settingsFromLink } from './config/link';
import { ControlChannel } from './control/ControlChannel';
import type { View } from './control/wire';
import { Host } from './Host';
import { Panel, type PanelApi } from './panel/Panel';
import { NEEDS_ICON, Showcase } from './Showcase';

const q = new URLSearchParams(location.search), app = document.getElementById('app')!;

/** ?panel=1 — только панель: вторая вкладка или телефон, игра идёт в другом окне */
function remotePanel() {
  document.body.className = 'only-panel'; const ch = new ControlChannel('panel'), subs = new Set<(v: View) => void>();
  // если открыто несколько окон игры, панель держится одного и переходит к другому, только когда то замолчит
  let from = '', at = 0; ch.onMessage = (m) => {
    if (m.t !== 'view') return; const who = String((m as { id?: string }).id).split('-')[0], now = Date.now(); if (who !== from && now - at < 2000) return;
    from = who; at = now; subs.forEach((f) => f(m.view));
  };
  ch.onServer = () => ch.send({ t: 'hello' });
  const api: PanelApi = { remote: true, run: (cmd) => ch.send({ t: 'cmd', cmd }), subscribe: (f) => { subs.add(f); ch.send({ t: 'hello' }); return () => subs.delete(f); } }; render(<Panel api={api} />, app);
}

/** ?obs=1 — чистая картинка для OBS и TikTok LIVE Studio: ни кнопок, ни панели. Настройки могут прийти в самой ссылке */
async function game() {
  const clean = q.has('obs'), preset = clean ? settingsFromLink(q) : null; document.body.className = clean ? 'clean' : 'full';
  app.innerHTML = `<main class="stage"></main><aside class="side" ${clean ? 'hidden' : ''}></aside><div class="tools" ${clean ? 'hidden' : ''}><button type="button" class="tool" data-a="sound" aria-label="Включить звук"><svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.6L12 18.5v-13L7.6 9.5z"/><path class="w" d="M15.5 9a4.5 4.5 0 010 6M18 6.5a8 8 0 010 11"/><path class="m" d="M15.5 9.5l5 5M20.5 9.5l-5 5"/></svg></button><button type="button" class="tool" data-a="full" aria-label="На весь экран"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg><span>На весь экран</span></button><button type="button" class="tool" data-a="panel" aria-label="Панель управления"><svg viewBox="0 0 24 24"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/></svg></button></div><button type="button" class="begin" hidden>Начать игру</button><dialog class="tip"><h2>Уберите адрес сайта</h2><p>На iPhone сайт сам не разворачивается на весь экран. В Safari нажмите «Поделиться», выберите «На экран „Домой“» и откройте игру с новой иконки.</p><button type="button" class="go">Понятно</button><button type="button">Показать так</button></dialog><p class="wake" hidden>Нажмите на игру, чтобы включить звук</p><div class="load"><div class="lw"><b>GIRLS</b><i>VS</i><b>BOYS</b></div><span><u></u></span><p></p></div>`;
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => app.querySelector<T>(s)!, load = $('.load'), host = new Host($('.stage'), preset);
  try { await host.start((k) => { $('.load u').style.transform = `scaleX(${k})`; }); } catch (e) { console.error(e); $('.load p').textContent = `Игра не загрузилась. ${e instanceof Error ? e.message : ''} Обновите страницу.`; return; }
  load.classList.add('done'); setTimeout(() => load.remove(), 500); (window as unknown as { gvb: Host }).gvb = host;

  const snd = $('[data-a=sound]'), sound = host.sound, show = new Showcase($('.stage'), (on) => host.spread(on));
  const mark = () => { const off = !sound.live || sound.muted; snd.classList.toggle('off', off); snd.setAttribute('aria-label', off ? 'Включить звук' : 'Выключить звук'); }; sound.onLive = mark;
  // Звук разрешает любое нажатие. Если его разрешило нажатие на саму кнопку, выключать тут же нельзя
  let silent = true; for (const n of ['pointerdown', 'keydown']) addEventListener(n, () => { silent = !sound.live; }, true); for (const n of ['pointerdown', 'pointerup', 'click', 'touchend', 'keydown']) addEventListener(n, () => sound.unlock(), true);
  sound.unlock(); mark(); snd.onclick = () => { sound.mute(silent || !sound.live ? false : !sound.muted); silent = false; mark(); }; 
  const expand = () => { show.enter(); if (host.game.phase === 'idle') host.run({ c: 'start' }); }, tip = $<HTMLDialogElement>('.tip'), [got, anyway] = tip.querySelectorAll('button'); got.onclick = () => tip.close(); anyway.onclick = () => { tip.close(); expand(); };
  const full = () => { if (NEEDS_ICON) tip.showModal(); else expand(); }; $('[data-a=full]').onclick = full;
  if (clean) {
    // OBS и LIVE Studio разрешают звук сами. Подсказка нужна обычному браузеру и скоро прячется, чтобы не попасть зрителям
    const hint = $('.wake'), born = Date.now(); $('.frame').append(hint); host.onView = () => { const age = Date.now() - born; hint.hidden = sound.live || age < 1200 || age > 20_000; };
    if (preset && preset.source.mode !== 'off') host.run({ c: 'mode', mode: 'live' }); // ссылка для эфира считает только настоящие подарки
    if (q.has('start') || host.game.phase === 'idle') host.run({ c: 'start' }); return;
  }

  const subs = new Set<(v: View) => void>(), begin = $('.begin'); $('.frame').append(begin); begin.onclick = () => host.run({ c: 'start' });
  host.onView = (v) => { mark(); begin.hidden = v.phase !== 'idle'; subs.forEach((f) => f(v)); };
  const api: PanelApi = { remote: false, show: full, run: (c) => host.run(c), subscribe: (f) => { subs.add(f); f(host.view()); return () => subs.delete(f); } };
  const wide = matchMedia('(min-width: 900px)'), open = (on: boolean) => { document.body.classList.toggle('open', on); $('[data-a=panel]').setAttribute('aria-expanded', String(on)); };
  render(<Panel api={api} onClose={() => open(false)} />, $('.side')); open(wide.matches); $('[data-a=panel]').onclick = () => open(!document.body.classList.contains('open'));
  addEventListener('keydown', (e) => { if (e.target instanceof HTMLElement && e.target.closest('input, select, button')) return; if (e.code === 'KeyF') show.toggle(); if (e.code === 'Escape' && show.on) show.leave(); if (e.code === 'KeyP' && !show.on) open(!document.body.classList.contains('open')); if (e.code === 'Space') { e.preventDefault(); const p = host.game.phase; host.run(p === 'idle' || p === 'result' ? { c: 'start' } : { c: 'pause', on: !host.game.paused }); } });
}
if (q.has('panel')) remotePanel(); else void game();
