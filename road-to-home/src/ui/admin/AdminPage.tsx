import { useEffect, useRef, useState } from 'react';
import type { Command } from '../../core/types';
import { cloneDefaults, mergeSettings } from '../../config/settings';
import { ControlChannel } from '../../control/ControlChannel';
import { useGame } from '../../core/store';
import { SaveSystem } from '../../save/SaveSystem';
import { Admin } from './Admin';
import { pendingEdit } from './Controls';

/** Панель на отдельной странице: говорит с окном игры, а если игра закрыта — правит сохранённые настройки */
export function AdminPage() {
  const ch = useRef<ControlChannel | null>(null), save = useRef<SaveSystem | null>(null), last = useRef(0), [live, setLive] = useState(false);
  useEffect(() => {
    document.title = 'Панель ROAD TO HOME'; const c = (ch.current = new ControlChannel('admin')), s = (save.current = new SaveSystem());
    c.onMessage = (m) => { if (m.t === 'snap') { last.current = performance.now(); setLive(true); useGame.setState({ snap: m.snap, linked: true }); } else if (m.t === 'settings' && !pendingEdit()) useGame.setState({ settings: m.settings }); };
    void (async () => { if (await s.probe()) c.connectServer(); const { settings } = await s.load(); if (!last.current) useGame.setState({ settings: settings ? mergeSettings(settings) : cloneDefaults() }); })();
    const hello = () => { c.send({ t: 'hello', role: 'admin' }); if (last.current && performance.now() - last.current > 6000) { last.current = 0; setLive(false); useGame.setState({ snap: null, linked: false }); } }; hello(); const t = setInterval(hello, 2000);
    return () => { clearInterval(t); c.close(); };
  }, []);
  const send = (cmd: Command) => { if (last.current) ch.current?.send({ t: 'cmd', cmd }); else if (cmd.name === 'settings') { const n = { ...cmd.settings, rev: cmd.settings.rev + 1 }; useGame.setState({ settings: n }); save.current?.saveSettings(n); } };
  return <div className="h-full"><Admin send={send} live={live} notice={live ? undefined : 'Окно игры не открыто. Настройки можно менять, они сохранятся; кнопки управления заработают, когда игра запустится.'} /></div>;
}
