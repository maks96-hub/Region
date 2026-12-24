import { useRef } from 'react'
import { Photo } from '../components/Photo'
import { TransitionLink } from '../components/Transition'
import { prefersReduced } from '../lib/env'
import { gsap, useGSAP } from '../lib/gsap'

/** Типографический разворот: снимки раскрываются прямо в строке. */
export function Statement() {
  const ref = useRef<HTMLElement>(null)
  useGSAP(
    () => {
      if (prefersReduced()) return
      gsap.utils.toArray<HTMLElement>('[data-line]').forEach((l) => {
        gsap.fromTo(l.children[0], { yPercent: 105 }, { yPercent: 0, duration: 1.4, ease: 'power4.out', scrollTrigger: { trigger: l, start: 'top 98%', once: true } })
      })
      gsap.utils.toArray<HTMLElement>('[data-slot]').forEach((s) => {
        const tl = gsap.timeline({ scrollTrigger: { trigger: s, start: 'top 96%', end: 'top 62%', scrub: 0.8 } })
        tl.from(s, { width: 0, ease: 'power2.out' }, 0).from(s.querySelector('img'), { scale: 1.9, ease: 'power2.out' }, 0)
      })
      gsap.from('[data-side]', { autoAlpha: 0, y: 40, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: '[data-side]', start: 'top 90%', once: true } })
    },
    { scope: ref },
  )
  const slot = 'mx-[0.18em] inline-block h-[0.78em] overflow-hidden align-[-0.04em]'
  return (
    <section ref={ref} className="wrap relative bg-ink pb-[clamp(56px,6vw,110px)] pt-[clamp(60px,7vw,120px)] motion-safe:-mt-[100svh] motion-safe:bg-transparent motion-safe:bg-[linear-gradient(to_bottom,transparent,rgb(12_9_7/0.82)_13svh,var(--color-ink)_24svh)] motion-safe:pt-[15svh]" aria-label="About the menu">
      <p className="font-display text-[clamp(3.1rem,9.3vw,11rem)] leading-[0.94] tracking-[-0.035em] md:whitespace-nowrap">
        <span data-line className="block overflow-hidden pb-[0.26em]"><span className="block">Seasonal</span></span>
        <span data-line className="-mt-[0.26em] block overflow-hidden pb-[0.26em]">
          <span className="block">
            <span data-slot className={`${slot} ml-0 w-[1.7em]`} aria-hidden="true"><Photo name="pasta-hands" alt="" ratio="fill" className="h-full w-[1.7em]" sizes="24vw" position="50% 62%" /></span>
            ingredients.
          </span>
        </span>
        <span data-line className="-mt-[0.26em] block overflow-hidden pb-[0.26em] md:pl-[14vw]"><span className="block">A changing menu.</span></span>
        <span data-line className="-mt-[0.26em] block overflow-hidden pb-[0.26em]">
          <span className="block">
            Dinner
            <span data-slot className={`${slot} w-[1.25em]`} aria-hidden="true"><Photo name="room-lamp" alt="" ratio="fill" className="h-full w-[1.25em]" sizes="20vw" position="54% 50%" /></span>
            from 18:00.
          </span>
        </span>
      </p>
      <div data-side className="mt-[clamp(44px,4.5vw,80px)] grid gap-8 md:ml-[42%] md:max-w-[36rem]">
        <p className="t-lead">
          VÉRONA is a restaurant in Munich with most of its suppliers in Verona. Our menu follows the season, with fresh seafood, handmade pasta and locally sourced produce.
        </p>
        <p><TransitionLink to="/menu" className="link link-on">See what is on tonight</TransitionLink></p>
      </div>
    </section>
  )
}
