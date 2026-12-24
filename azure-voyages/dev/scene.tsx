import { createRoot } from 'react-dom/client'
import Voyage3D from '../src/three/Voyage3D'
const q = new URLSearchParams(location.search)
const p = { current: Number(q.get('p') ?? 0) }
;(window as any).setP = (v: number) => { p.current = v }
createRoot(document.getElementById('r')!).render(<Voyage3D progress={p} active graphics={(q.get('g') as any) ?? 'full'} onReady={() => { (window as any).ready = 1 }} />)
