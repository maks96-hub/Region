import { iconUrl } from '../stage/assets';

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const giftImg = (icon: string, picture?: string) => `<img class="gi" src="${esc(picture && icon === 'gift' ? picture : iconUrl(icon))}" alt="" draggable="false" referrerpolicy="no-referrer">`;
/** Аватар зрителя: буква на цветном круге, поверх неё фото, если источник его прислал */
export function avatar(name: string, src?: string) {
  let h = 7; for (const c of name) h = (h * 31 + c.codePointAt(0)!) % 360;
  return `<span class="av" style="--h:${h}">${esc([...name][0]?.toUpperCase() ?? '?')}${src ? `<img src="${esc(src)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span>`;
}
/** Рваная звезда-вспышка для счётчика серии */
export function splash(points = 13, inner = 0.66): string {
  const p: string[] = []; for (let i = 0; i < points * 2; i++) { const r = i % 2 ? inner * (0.94 + ((i * 7) % 5) * 0.03) : 0.86 + ((i * 13) % 7) * 0.023, a = (i * Math.PI) / points; p.push(`${(50 + Math.cos(a) * r * 50).toFixed(1)},${(50 + Math.sin(a) * r * 50).toFixed(1)}`); }
  return p.join(' ');
}
