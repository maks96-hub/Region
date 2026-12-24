import type { ElementType, ReactNode } from 'react'
import { SplitText } from 'gsap/SplitText'
import { gsap } from '@/lib/motion'
import { MOTION, useGsap } from '@/hooks/useGsap'
import { cx } from '@/lib/format'

gsap.registerPlugin(SplitText)

interface HeadingProps {
  as?: ElementType
  className?: string
  children: ReactNode
  /** lines: every line rises from behind its own edge. words: words drift in from the right. */
  by?: 'lines' | 'words'
  delay?: number
  /** Play at once instead of when scrolled into view. */
  now?: boolean
  id?: string
}

/** Heading that is uncovered line by line. */
export function Mask({ as: Tag = 'h2', className, children, by = 'lines', delay = 0, now, id }: HeadingProps) {
  const ref = useGsap<HTMLElement>((el, media) => {
    media.add(MOTION, () => {
      const split = SplitText.create(el, {
        type: by === 'lines' ? 'lines' : 'lines,words', mask: 'lines', linesClass: 'split-line', autoSplit: true, wordDelimiter: ' ',
        onSplit: (self) => gsap.from(by === 'lines' ? self.lines : self.words, {
          ...(by === 'lines' ? { yPercent: 112, stagger: 0.11, duration: 1.25 } : { xPercent: 40, opacity: 0, stagger: 0.045, duration: 1.1 }),
          ease: 'expo.out', delay,
          scrollTrigger: now ? undefined : { trigger: el, start: 'top 86%', once: true },
        }),
      })
      return () => split.revert()
    })
  }, [])
  return <Tag ref={ref} id={id} className={className}>{children}</Tag>
}

type Wipe = 'up' | 'left' | 'right' | 'iris'
const CLIP: Record<Wipe, string> = { up: 'inset(100% 0% 0% 0%)', left: 'inset(0% 100% 0% 0%)', right: 'inset(0% 0% 0% 100%)', iris: 'inset(18% 26% 18% 26%)' }

/** Frame whose picture is uncovered with a moving edge while the picture itself settles. */
export function Uncover({ children, className, from = 'up', drift = 0, delay = 0 }: { children: ReactNode; className?: string; from?: Wipe; drift?: number; delay?: number }) {
  const ref = useGsap<HTMLDivElement>((el, media) => {
    media.add(MOTION, () => {
      const inner = el.firstElementChild
      gsap.fromTo(el, { clipPath: CLIP[from] }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, delay, ease: 'expo.inOut', scrollTrigger: { trigger: el.parentElement, start: 'top 82%', once: true } })
      gsap.fromTo(inner, { scale: 1.25 }, { scale: drift ? 1.14 : 1, duration: 1.9, delay, ease: 'expo.out', scrollTrigger: { trigger: el.parentElement, start: 'top 82%', once: true } })
      if (drift) gsap.fromTo(inner, { yPercent: -drift }, { yPercent: drift, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } })
    })
  }, [])
  return <div className={cx('h-full w-full')}><div ref={ref} className={cx('h-full w-full overflow-hidden', className)}><div className="h-full w-full will-change-transform">{children}</div></div></div>
}

/** Moves its content at a different speed from the page. Positive values lag behind. */
export function Drift({ children, className, by = 60 }: { children: ReactNode; className?: string; by?: number }) {
  const ref = useGsap<HTMLDivElement>((el, media) => {
    media.add('(min-width: 48rem) and (prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(el, { y: by }, { y: -by, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.6 } })
    })
  }, [])
  return <div ref={ref} className={className}>{children}</div>
}
