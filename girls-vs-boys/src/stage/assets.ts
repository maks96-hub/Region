import { Assets, Texture } from 'pixi.js';
import type { Team } from '../core/types';
import type { PoseName, PoseSet } from './Fighter';
import type { RigData } from './skeleton';

export const POSES: readonly PoseName[] = ['push', 'cheer', 'super', 'hit', 'win'];
export const ICONS = ['rose', 'rosa', 'crown', 'hearts', 'swan', 'galaxy', 'universe', 'note', 'friends', 'gamepad', 'glasses', 'moneygun', 'car', 'lion', 'gift'] as const;
export const iconUrl = (id: string) => (/^(https?:|data:)/.test(id) ? id : `art/icons/${(ICONS as readonly string[]).includes(id) ? id : 'gift'}.webp`);

export interface Art { poses: Record<Team, PoseSet>; icon(id: string): Texture; soft: Texture; ring: Texture; ray: Texture }

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); return Texture.from(c); }

export async function loadArt(onProgress: (q: number) => void): Promise<Art> {
  let done = 0; const total = POSES.length * 2 + ICONS.length, step = <T>(p: Promise<T>) => p.then((v) => { onProgress(++done / total); return v; });
  const tex = (url: string) => Assets.load<Texture>(url);
  const pose = async (name: string) => {
    const r = await fetch(`art/${name}.json`); if (!r.ok) throw new Error(`Не загрузился файл art/${name}.json`);
    const data = (await r.json()) as RigData, [color, normal, blink, mad] = await Promise.all([tex(`art/${name}.webp`), tex(`art/${name}_n.webp`), data.blink ? tex(`art/${name}_b.webp`) : null, data.mad ? tex(`art/${name}_m.webp`) : null]);
    return { data, color, normal, blink, mad };
  };
  const set = async (team: string) => { const list = await Promise.all(POSES.map((p) => step(pose(`${team}_${p}`)))); return Object.fromEntries(POSES.map((p, i) => [p, list[i]])) as PoseSet; };
  const [girls, boys, icons] = await Promise.all([set('girl'), set('boy'), Promise.all(ICONS.map((i) => step(tex(iconUrl(i)).catch((e: unknown) => { console.warn(`Нет картинки подарка ${i}`, e); return null; }))))]);
  const map = new Map<string, Texture>(ICONS.flatMap((id, i) => { const t = icons[i]; return t ? [[id, t] as [string, Texture]] : []; })); // без одной иконки игра всё равно запускается
  return {
    poses: { girls, boys }, icon: (id) => map.get(id) ?? map.get('gift') ?? Texture.EMPTY,
    soft: canvasTexture(256, 256, (g) => { const q = g.createRadialGradient(128, 128, 0, 128, 128, 126); q.addColorStop(0, '#fff'); q.addColorStop(0.3, 'rgba(255,255,255,.62)'); q.addColorStop(0.65, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); }),
    ring: canvasTexture(256, 256, (g) => { g.strokeStyle = '#fff'; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 116, 0, 7); g.stroke(); }),
    ray: canvasTexture(256, 64, (g) => { const v = g.createLinearGradient(0, 0, 0, 64); v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(0.5, '#fff'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 256, 64); g.globalCompositeOperation = 'destination-in'; const h = g.createLinearGradient(0, 0, 256, 0); h.addColorStop(0, 'rgba(0,0,0,.2)'); h.addColorStop(0.08, '#000'); h.addColorStop(0.9, '#000'); h.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = h; g.fillRect(0, 0, 256, 64); }),
  };
}
