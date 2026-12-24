import type { ReactNode } from 'react'
import { gsap } from '@/lib/motion'
import { MOTION, useGsap } from '@/hooks/useGsap'
import { t } from '@/lib/lang'
import { Mask } from './motion'
import { Picture } from './Picture'

/** Opening photograph of an inner page. The picture lags behind the page while it scrolls away. */
export function PhotoHero({ image, title, children, position, below }: { image: string; title: ReactNode; children?: ReactNode; position?: string; below?: ReactNode }) {
  const ref = useGsap<HTMLElement>((el, media) => {
    media.add(MOTION, () => {
      gsap.fromTo('[data-photo]', { scale: 1.2 }, { scale: 1, duration: 2.4, ease: 'expo.out', delay: 0.15 })
      gsap.to('[data-lag]', { yPercent: 22, ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true } })
      gsap.from('[data-after]', { autoAlpha: 0, y: 24, duration: 1.1, ease: 'expo.out', delay: 0.85 })
    })
  }, [])
  return (
    <section ref={ref} className="on-dark relative flex min-h-[86svh] flex-col justify-end overflow-hidden bg-night text-warm lg:min-h-svh">
      <div data-lag className="absolute inset-0"><div data-photo className="h-full w-full"><Picture name={image} sizes="100vw" priority position={position} /></div></div>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,20,35,.55)_0%,rgba(7,20,35,.05)_30%,rgba(7,20,35,.1)_50%,rgba(7,20,35,.8)_100%)]" />
      <div className="shell relative pt-40 pb-10 lg:pb-14">
        <Mask as="h1" now delay={0.35} className={t('t-hero max-w-[12ch]', 't-hero max-w-[16ch]')}>{title}</Mask>
        <div data-after>{children}</div>
        {below}
      </div>
    </section>
  )
}
