import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { Command } from '../core/types';
import { useGame } from '../core/store';
import { GameEngine } from '../game/GameEngine';
import { FinishScreen } from './FinishScreen';
import { Hud } from './hud/Hud';
import { StartScreen } from './StartScreen';

const loadAdmin = () => import('./admin/Admin').then((m) => ({ default: m.Admin })), Admin = lazy(loadAdmin);
const params = new URLSearchParams(location.search), obs = params.has('obs') || 'obsstudio' in window;

/** Окно игры: холст, интерфейс эфира и выдвижная панель стримера */
export function GameView() {
  const canvas = useRef<HTMLCanvasElement>(null), engine = useRef<GameEngine | null>(null), [ready, setReady] = useState(false), [panel, setPanel] = useState(false), [idle, setIdle] = useState(false), [hidden, setHidden] = useState(false);
  const started = useGame((s) => s.snap?.started ?? false), finished = useGame((s) => s.finish !== null), locked = useGame((s) => s.audioLocked), error = useGame((s) => s.error), send = (c: Command) => engine.current?.command(c);
  useEffect(() => {
    let dead = false; document.documentElement.classList.add('game');
    void (async () => { await Promise.race([Promise.all([document.fonts.load('800 40px "Overpass Variable"', 'Дом'), document.fonts.load('800 40px "Sofia Sans Extra Condensed Variable"', 'Дом')]), new Promise((r) => setTimeout(r, 2500))]); if (dead) return; try { const e = await GameEngine.create(canvas.current!); if (dead) { e.dispose(); return; } engine.current = e; (window as unknown as { game: GameEngine }).game = e; setReady(true); if (obs) { send({ name: 'start' }); void e.unlockAudio(); } } catch (x) { console.error(x); useGame.setState({ error: x instanceof Error ? x.message : String(x) }); } })();
    return () => { dead = true; engine.current?.dispose(); engine.current = null; document.documentElement.classList.remove('game'); };
  }, []);
  // панель догружаем заранее: если сайт обновят посреди эфира, старого файла там уже не будет
  useEffect(() => { if (!ready) return; const t = setTimeout(() => void loadAdmin().catch(() => {}), 1500); return () => clearTimeout(t); }, [ready]);
  // звук включается первым же касанием, а служебные кнопки прячутся, пока мышь не двигают
  useEffect(() => { let t = 0; const wake = () => { setIdle(false); clearTimeout(t); t = window.setTimeout(() => setIdle(true), 2600); }, touch = () => { wake(); if (useGame.getState().audioLocked && useGame.getState().snap?.started) void engine.current?.unlockAudio(); }, key = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest?.('input,textarea,select')) return; if (e.code === 'KeyP') setPanel((v) => !v); else if (e.code === 'KeyH') setHidden((v) => !v); else if (e.code === 'Escape') setPanel(false); }; wake(); addEventListener('pointermove', wake); addEventListener('pointerdown', touch); addEventListener('keydown', key); return () => { clearTimeout(t); removeEventListener('pointermove', wake); removeEventListener('pointerdown', touch); removeEventListener('keydown', key); }; }, []);
  if (error) return <div className="grid h-full place-content-center gap-3 p-8 text-center text-[16px]"><b className="text-[22px]">Игра не смогла запуститься</b><span className="max-w-[46ch] text-dim">Нужен браузер с поддержкой WebGL 2: свежий Chrome, Edge или OBS 30 и новее. Проверьте, что в настройках включено аппаратное ускорение.</span><code className="text-[13px] text-dim">{error}</code><button className="btn main mx-auto" onClick={() => location.reload()}>Попробовать снова</button></div>;
  return (
    <div className={`relative h-full overflow-hidden ${idle && started && !panel ? 'cursor-none' : ''}`}>
      <canvas ref={canvas} className="block h-full w-full" />{!ready && <div className="absolute inset-0 grid place-content-center bg-[#0d1418]"><div className="cond text-[3.4rem] leading-none font-black text-signal">ROAD TO HOME</div><div className="mt-[.4rem] text-center text-[1rem] text-dim">Строим дорогу…</div></div>}
      {ready && !hidden && !finished && <Hud />}{ready && !hidden && finished && <FinishScreen controls={!obs} onAgain={() => { send({ name: 'newJourney' }); send({ name: 'start' }); }} />}{ready && !started && !obs && <StartScreen onStart={() => send({ name: 'start' })} onPanel={() => setPanel(true)} />}
      {ready && !obs && <div className={`absolute top-3 right-3 z-30 flex gap-2 text-[15px] transition-opacity duration-300 ${idle && !panel ? 'pointer-events-none opacity-0' : ''}`}>{started && locked && <button className="btn !bg-ink" onClick={() => void engine.current?.unlockAudio()}>Включить звук</button>}{!panel && <button className="btn !bg-ink" onClick={() => setPanel(true)}>Панель</button>}</div>}
      {panel && <div className="absolute inset-y-0 right-0 z-40 w-[min(560px,100%)] overflow-hidden bg-ink shadow-[0_0_60px_rgb(0_0_0/.5)]"><Suspense fallback={<div className="p-6 text-[16px]">Открываем панель…</div>}><Admin send={send} onClose={() => setPanel(false)} /></Suspense></div>}
    </div>);
}
