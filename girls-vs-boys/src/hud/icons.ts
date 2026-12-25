import { iconUrl } from '../stage/assets';

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const giftImg = (icon: string, picture?: string) => `<img class="gi" src="${esc(picture && icon === 'gift' ? picture : iconUrl(icon))}" alt="" draggable="false" referrerpolicy="no-referrer">`;
/** Аватар зрителя: буква на цветном круге, поверх неё фото, если источник его прислал */
export function avatar(name: string, src?: string) {
  let h = 7; for (const c of name) h = (h * 31 + c.codePointAt(0)!) % 360;
  return `<span class="av" style="--h:${h}">${esc([...name][0]?.toUpperCase() ?? '?')}${src ? `<img src="${esc(src)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span>`;
}
