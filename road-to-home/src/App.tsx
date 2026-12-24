import { lazy, Suspense, useEffect, useState } from 'react';
import { GameView } from './ui/GameView';

const AdminPage = lazy(() => import('./ui/admin/AdminPage').then((m) => ({ default: m.AdminPage })));
/** Два экрана: сама игра и отдельная панель управления по адресу #/admin */
export function App() {
  const [hash, set] = useState(location.hash); useEffect(() => { const f = () => set(location.hash); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return hash.startsWith('#/admin') ? <Suspense fallback={null}><AdminPage /></Suspense> : <GameView />;
}
