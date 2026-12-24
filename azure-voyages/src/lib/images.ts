import manifest from '@/data/images.json'
import russian from '@/data/alt.ru.json'
import { asset } from './asset'
import { lang } from './lang'

export interface ImageInfo { w: number; h: number; widths: number[]; color: string; alt: string; by?: string; id?: number }
export const IMAGES = manifest as Record<string, ImageInfo>
if (lang === 'ru') for (const [name, alt] of Object.entries(russian)) if (IMAGES[name]) IMAGES[name].alt = alt

export const image = (name: string): ImageInfo => {
  const i = IMAGES[name]
  if (!i) {
    if (import.meta.env.DEV) console.warn(`Image not in the manifest: ${name}`)
    return { w: 1280, h: 853, widths: [], color: '#12304a', alt: '' }
  }
  return i
}
/** The portable build (npm run build:portable) has one WebP file per picture, the normal one several AVIF sizes. */
const PORTABLE = Boolean(import.meta.env.VITE_PORTABLE)
export const FORMAT = PORTABLE ? 'webp' : 'avif'
const largest = (name: string) => Math.max(1280, ...image(name).widths)
export const srcSet = (name: string) => PORTABLE ? `${asset(`img/${name}.webp`)} ${largest(name)}w` : image(name).widths.map((w) => `${asset(`img/${name}-${w}.avif`)} ${w}w`).join(', ')
export const fallback = (name: string) => asset(PORTABLE ? `img/${name}.webp` : `img/${name}-1280.webp`)

/** Fetch an image ahead of time, for example when a tab is hovered. */
export function preload(name: string, sizes = '100vw') {
  const i = new Image()
  i.sizes = sizes
  i.srcset = srcSet(name)
}
