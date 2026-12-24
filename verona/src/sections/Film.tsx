import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../lib/env'
import { gsap, useGSAP } from '../lib/gsap'

/** Вечер в ресторане: кадр раскрывается на весь экран, строки сходятся поверх него. */
export function Film() {
  const section = useRef<HTMLElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const reduced = useReducedMotion()
  const [load, setLoad] = useState(false)
  const [playing, setPlaying] = useState(false)
  const wanted = useRef(!reduced)

  useEffect(() => {
    const el = section.current!
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setLoad(true); near.disconnect() } }, { rootMargin: '100% 0px' })
    const seen = new IntersectionObserver(([e]) => {
      const v = video.current
      if (!v) return
      if (e.isIntersecting && wanted.current) v.play().catch(() => {})
      else v.pause()
    }, { threshold: 0.05 })
    near.observe(el)
    seen.observe(el)
    return () => { near.disconnect(); seen.disconnect() }
  }, [load])

  useGSAP(
    () => {
      if (reduced) return
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: section.current, start: 'top top', end: 'bottom bottom', scrub: true } })
      tl.fromTo('[data-frame]', { clipPath: 'inset(24% 30% 24% 30%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.55, ease: 'power1.inOut' }, 0)
        .fromTo('[data-media]', { scale: 1.35 }, { scale: 1, duration: 1 }, 0)
        .fromTo('[data-a]', { xPercent: -7 }, { xPercent: 0, duration: 0.55, ease: 'power1.inOut' }, 0)
        .fromTo('[data-b]', { xPercent: 7 }, { xPercent: 0, duration: 0.55, ease: 'power1.inOut' }, 0)
        .fromTo('[data-shade]', { opacity: 0.6 }, { opacity: 1, duration: 0.4 }, 0.1)
    },
    { scope: section, dependencies: [reduced], revertOnUpdate: true },
  )

  const toggle = () => {
    const v = video.current
    if (!v) return
    wanted.current = v.paused
    if (v.paused) v.play().catch(() => {})
    else v.pause()
  }

  return (
    <section ref={section} className={`relative bg-ink ${reduced ? 'h-[100svh]' : 'h-[230svh]'}`} aria-label="An evening at VÉRONA, film">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div data-frame className="absolute inset-0">
          <div data-media className="absolute inset-0">
            {load ? (
              <video ref={video} className="size-full object-cover" muted loop playsInline preload="auto" poster="/video/evening.jpg" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} aria-label="A cook over a steaming pan, flames at the stove, plates being finished, wine poured, guests at a long table">
                <source src="/video/evening-720.webm" type='video/webm; codecs="av01.0.05M.10"' media="(max-width: 900px)" />
                <source src="/video/evening-720.mp4" type="video/mp4" media="(max-width: 900px)" />
                <source src="/video/evening-1080.webm" type='video/webm; codecs="av01.0.08M.10"' />
                <source src="/video/evening-1080.mp4" type="video/mp4" />
              </video>
            ) : (
              <img src="/video/evening.jpg" alt="" className="size-full object-cover" loading="lazy" />
            )}
          </div>
          <div data-shade className="absolute inset-0 bg-ink/46" />
        </div>
        <h2 className="wrap pointer-events-none absolute inset-0 flex flex-col justify-center gap-[0.12em] text-center text-[clamp(2.7rem,9vw,10rem)] leading-[0.98] tracking-[-0.03em] [text-shadow:0_0_0.5em_rgb(12_9_7/0.5)]">
          <span data-a className="block md:pr-[12vw]">More Than Dining.</span>
          <span data-b className="block md:pl-[12vw]">An Art of Living.</span>
        </h2>
        <button type="button" onClick={toggle} aria-label={playing ? 'Pause the film' : 'Play the film'} className="absolute bottom-[clamp(20px,4vh,40px)] right-[var(--gutter)] grid size-14 place-items-center border border-cream/40 transition-colors duration-300 hover:bg-cream hover:text-ink">
          <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true">{playing ? <path d="M6 4h3.500v16H6zM14.500 4H18v16h-3.500z" /> : <path d="M7 4l13 8-13 8z" />}</svg>
        </button>
      </div>
    </section>
  )
}
