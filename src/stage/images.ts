import { asset } from '../lib/asset'

export type Quality = 'high' | 'low'
export type MapName = 'day' | 'night' | 'clouds' | 'surface' | 'waves'
export type Images = Record<MapName, TexImageSource & (ImageBitmap | HTMLImageElement)>

async function bitmap(url: string) {
  /* сначала первый кадр, потом планета */
  const r = await fetch(url, { priority: 'low' })
  if (!r.ok) throw new Error(`${r.status} ${url}`)
  return createImageBitmap(await r.blob())
}

async function element(url: string) {
  const i = new Image()
  i.src = url
  await i.decode()
  return i
}

/**
 * Картинки планеты скачиваются одновременно с кодом 3D и распаковываются в отдельном потоке браузера,
 * поэтому страница в это время не замирает. Старые браузеры получают обычную загрузку.
 */
export async function loadImages(quality: Quality): Promise<Images> {
  const k = quality === 'high' ? '4k' : '2k'
  const get = (name: string) => { const url = asset(`textures/${name}.webp`); return bitmap(url).catch(() => element(url)) }
  const [day, night, clouds, surface, waves] = await Promise.all([get(`earth-day-${k}`), get(`earth-night-${k}`), get(`earth-clouds-${k}`), get('earth-surface-2k'), get('ocean-normals')])
  return { day, night, clouds, surface, waves }
}
