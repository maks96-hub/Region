import type { CSSProperties, SyntheticEvent } from 'react'
import meta from '../data/photos.json'

type Meta = Record<string, { r: number; s: number[]; c: string }>
export type PhotoName = keyof typeof meta

type Props = {
  name: string
  alt: string
  sizes?: string
  className?: string
  imgClass?: string
  eager?: boolean
  /** Переопределить соотношение сторон рамки */
  ratio?: number | 'fill'
  style?: CSSProperties
  position?: string
}

/** Обрыв связи: через секунду пробует ещё раз, потом WebP, и только затем оставляет цветную подложку. */
function again(e: SyntheticEvent<HTMLImageElement>) {
  const img = e.currentTarget
  const n = Number(img.dataset.tries ?? 0)
  img.dataset.tries = String(n + 1)
  if (n >= 2) { img.style.visibility = 'hidden'; return }
  const source = img.parentElement?.querySelector('source')
  window.setTimeout(() => {
    if (source && n === 0) { const set = source.srcset; source.srcset = ''; source.srcset = set; return }
    if (source) source.media = 'not all'
    img.src = `${img.getAttribute('src')!.split('?')[0]}?${n}`
  }, 900 * (n + 1))
}

/** Снимок с AVIF и WebP, тремя размерами и цветной подложкой на время загрузки. */
export function Photo({ name, alt, sizes = '100vw', className = '', imgClass = '', eager, ratio, style, position }: Props) {
  const m = (meta as Meta)[name]
  if (!m) return null
  const webp = m.s.find((s) => s >= 960) ?? m.s[m.s.length - 1]
  const r = ratio ?? m.r
  return (
    <span
      className={`photo ${className}`}
      style={{ aspectRatio: r === 'fill' ? undefined : String(r), ['--ph' as string]: m.c, ...style }}
    >
      <picture>
        <source type="image/avif" sizes={sizes} srcSet={m.s.map((s) => `/img/${name}-${s}.avif ${s}w`).join(', ')} />
        <img
          src={`/img/${name}-${m.s.includes(960) ? 960 : webp}.webp`}
          alt={alt}
          width={m.s[m.s.length - 1]}
          height={Math.round(m.s[m.s.length - 1] / m.r)}
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : undefined}
          decoding="async"
          draggable={false}
          onError={again}
          className={imgClass}
          style={position ? { objectPosition: position } : undefined}
        />
      </picture>
    </span>
  )
}
