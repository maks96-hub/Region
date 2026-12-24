import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { SplitText } from 'gsap/SplitText'
import { SAILINGS } from '@/data/sailings'
import { itinerary } from '@/data/itineraries'
import { asset } from '@/lib/asset'
import { dateLong, price } from '@/lib/format'
import { finePointer, gsap, reducedMotion } from '@/lib/motion'
import { MOTION, useGsap } from '@/hooks/useGsap'

type Net = Navigator & { connection?: { saveData?: boolean } }

/** Full-screen film of a ship at sunset. The frame opens from the horizon line and later shrinks into the page. */
export function Hero() {
  const video = useRef<HTMLVideoElement>(null)
  const [portrait] = useState(() => window.innerHeight > window.innerWidth)
  const [film] = useState(() => !reducedMotion() && !(navigator as Net).connection?.saveData)
  const [paused, setPaused] = useState(false)
  const next = SAILINGS[0]!
  const route = itinerary(next.itinerary)!

  const ref = useGsap<HTMLElement>((el, media) => {
    media.add(MOTION, () => {
      const frame = el.querySelector('[data-frame]'), cam = el.querySelector('[data-cam]')
      const split = SplitText.create(el.querySelectorAll('[data-line]'), { type: 'chars', mask: 'chars', charsClass: 'hero-char' })
      gsap.timeline({ defaults: { ease: 'expo.out' } })
        .fromTo('[data-horizon]', { scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: 'power3.inOut' }, 0.1)
        .fromTo('[data-gate]', { clipPath: 'inset(50% 0% 50% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut' }, 0.75)
        .to('[data-horizon]', { autoAlpha: 0, duration: 0.4 }, 1.1)
        .fromTo(cam, { scale: 1.32 }, { scale: 1.06, duration: 3.2 }, 0.75)
        .from(split.chars, { yPercent: 115, rotate: 5, duration: 1.4, stagger: 0.028 }, 1.25)
        .from('[data-fade]', { autoAlpha: 0, y: 26, duration: 1.2, stagger: 0.1 }, 1.9)
      // Leaving the hero: the film shrinks into a frame while the two lines of the title part.
      gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.5 } })
        .fromTo(frame, { clipPath: 'inset(0% 0% 0% 0% round 0px)' }, { clipPath: portrait ? 'inset(9% 5% 9% 5% round 2px)' : 'inset(11% 13% 11% 13% round 2px)', ease: 'power1.inOut', duration: 1 }, 0)
        .to('[data-push]', { scale: 1.16, ease: 'none', duration: 1 }, 0)
        .to('[data-l1]', { xPercent: -14, yPercent: -30, ease: 'none', duration: 1 }, 0)
        .to('[data-l2]', { xPercent: 13, yPercent: -30, ease: 'none', duration: 1 }, 0)
        .to('[data-low]', { autoAlpha: 0, y: -50, duration: 0.35, ease: 'power1.in' }, 0)
        .to('[data-title]', { autoAlpha: 0, duration: 0.28 }, 0.66)
      if (finePointer()) {
        const x = gsap.quickTo('[data-sway]', 'x', { duration: 1.6, ease: 'power2' }), y = gsap.quickTo('[data-sway]', 'y', { duration: 1.6, ease: 'power2' })
        const move = (e: PointerEvent) => { x((e.clientX / window.innerWidth - 0.5) * -26); y((e.clientY / window.innerHeight - 0.5) * -16) }
        el.addEventListener('pointermove', move)
        return () => { el.removeEventListener('pointermove', move); split.revert() }
      }
      return () => split.revert()
    })
  }, [])

  // Decode only while the film can be seen.
  useEffect(() => {
    const v = video.current
    if (!v) return
    const o = new IntersectionObserver(([e]) => { if (e!.isIntersecting && !paused) void v.play().catch(() => undefined); else v.pause() }, { threshold: 0.05 })
    o.observe(v)
    return () => o.disconnect()
  }, [paused])

  const poster = asset(portrait ? 'video/hero-poster-portrait.webp' : 'video/hero-poster.webp')
  return (
    <section ref={ref} className="on-dark relative h-[165svh] bg-night text-warm" aria-label="Introduction">
      <div className="sticky top-0 h-svh overflow-hidden bg-warm">
        <div data-gate className="absolute inset-0 bg-night">
          <div data-frame className="absolute inset-0 overflow-hidden">
            <div data-push className="absolute inset-0 origin-[62%_60%]"><div data-cam className="absolute inset-0 scale-[1.06]"><div data-sway className="absolute -inset-4">
              {film ? (
                <video ref={video} className="h-full w-full object-cover object-[62%_50%]" poster={poster} muted loop playsInline autoPlay preload="auto" aria-hidden="true">
                  {portrait ? <source src={asset('video/hero-portrait.mp4')} type="video/mp4" /> : window.innerWidth > 1000 ? <><source src={asset('video/hero-1080-av1.mp4')} type='video/mp4; codecs="av01.0.08M.10"' /><source src={asset('video/hero-1080.mp4')} type="video/mp4" /></> : <source src={asset('video/hero-720.mp4')} type="video/mp4" />}
                </video>
              ) : <img src={poster} alt="A white cruise ship on a golden evening sea" className="h-full w-full object-cover object-[62%_50%]" />}
            </div></div></div>
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,20,35,.55)_0%,rgba(7,20,35,.12)_24%,rgba(7,20,35,.5)_52%,rgba(7,20,35,.88)_100%)] md:bg-[linear-gradient(180deg,rgba(7,20,35,.5)_0%,rgba(7,20,35,.05)_26%,rgba(7,20,35,.12)_52%,rgba(7,20,35,.78)_100%)]" />
          </div>
        </div>
        <div data-horizon className="absolute inset-x-0 top-1/2 h-px origin-left scale-x-0 bg-gold" />
        <div className="shell relative flex h-full flex-col justify-end pt-28 pb-7 lg:pb-9">
          <h1 data-title className="t-hero" aria-label="Beyond the Horizon">
            <span data-l1 className="block"><span data-line aria-hidden="true" className="block">Beyond</span></span>
            <span data-l2 className="block sm:pl-[12vw]"><span data-line aria-hidden="true" className="block">the Horizon</span></span>
          </h1>
          <div data-low className="mt-7 lg:mt-9">
            <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-7">
              <p data-fade className="lead max-w-[35ch] text-warm/95">Cruises of 4 to 13 nights on five ships, from the Norwegian fjords to the lagoons of Tahiti.</p>
              <div data-fade className="flex w-full flex-wrap gap-3 sm:w-auto"><Link to="/voyages" className="btn btn-gold grow sm:grow-0">Explore voyages</Link><Link to="/fleet" className="btn btn-ghost grow sm:grow-0">View our fleet</Link></div>
            </div>
            <div data-fade className="hair mt-7 flex items-center justify-between gap-6 border-t pt-5 text-[0.9375rem] text-silver lg:mt-9">
              <Link to={`/voyages/${route.slug}`} className="group min-w-0"><span className="text-warm">Next departure {dateLong(next.departs)}</span><span className="max-sm:block"><span className="max-sm:hidden">: </span><span className="inline-link">{route.name}</span>, from {price(next.from)}</span></Link>
              <div className="flex shrink-0 items-center gap-6">
                {film && <button type="button" className="hidden text-silver transition-colors hover:text-warm sm:block" onClick={() => setPaused(!paused)}>{paused ? 'Play film' : 'Pause film'}</button>}
                <span aria-hidden="true" className="relative block h-12 w-px overflow-hidden bg-warm/25"><span className="absolute inset-x-0 top-1/4 h-1/2 bg-champagne" style={{ animation: 'buoy 2.4s var(--ease-inout) infinite' }} /></span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
