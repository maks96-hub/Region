import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { fallback, FORMAT, image, srcSet } from '@/lib/images'
import { cx } from '@/lib/format'

interface Props {
  name: string
  /** CSS sizes attribute. Always give the real display width. */
  sizes: string
  alt?: string
  className?: string
  imgClassName?: string
  priority?: boolean
  position?: string
  /** Keep the picture's own proportions instead of filling the parent. */
  natural?: boolean
  style?: CSSProperties
}

/** Responsive photograph: AVIF in several widths, WebP as a fallback, the dominant colour while loading. */
export function Picture({ name, sizes, alt, className, imgClassName, priority, position, natural, style }: Props) {
  const info = image(name)
  const ref = useRef<HTMLImageElement>(null)
  const [loaded, setLoaded] = useState(false)
  useEffect(() => { if (ref.current?.complete && ref.current.naturalWidth) setLoaded(true) }, [name])
  return (
    <picture className={cx('relative block overflow-hidden', !natural && 'h-full w-full', className)} style={{ backgroundColor: info.color, ...(natural ? { aspectRatio: `${info.w} / ${info.h}` } : null), ...style }}>
      <source type={`image/${FORMAT}`} srcSet={srcSet(name)} sizes={sizes} />
      <img
        ref={ref} src={fallback(name)} alt={alt ?? info.alt} width={info.w} height={info.h}
        loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} decoding="async" draggable={false}
        onLoad={() => setLoaded(true)}
        className={cx('h-full w-full object-cover transition-opacity duration-700', loaded ? 'opacity-100' : 'opacity-0', imgClassName)}
        style={position ? { objectPosition: position } : undefined}
      />
    </picture>
  )
}
