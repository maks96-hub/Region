import type { CSSProperties } from 'react'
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
          className={imgClass}
          style={position ? { objectPosition: position } : undefined}
        />
      </picture>
    </span>
  )
}
