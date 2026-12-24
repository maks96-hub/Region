import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { Facts } from '@/components/Facts'
import { Drift, Mask, Uncover } from '@/components/motion'
import { Picture } from '@/components/Picture'
import { ONBOARD, type OnboardArea } from '@/data/onboard'
import { DESKTOP, MOTION, useGsap } from '@/hooks/useGsap'
import { usePageMeta } from '@/hooks/usePageMeta'
import { cx } from '@/lib/format'
import { gsap, scrollToTarget, ScrollTrigger } from '@/lib/motion'
import { usePageTone } from '@/lib/tone'
import { t } from '@/lib/lang'

export default function LifeOnBoard() {
  usePageTone('dark')
  usePageMeta(t('Life on board', 'Жизнь на борту'), t('Restaurants, cabins, spa, theatre, sports and children’s clubs on Azure Voyages ships, with opening hours and what is included.', 'Рестораны, каюты, спа, театр, спорт и детские клубы на кораблях Azure Voyages: часы работы и что входит в цену.'))
  const { hash } = useLocation()
  useEffect(() => { if (!hash) return; const t = setTimeout(() => { ScrollTrigger.refresh(); scrollToTarget(hash) }, 500); return () => clearTimeout(t) }, [hash])
  const [dining, suites, spa, show, sport, family] = ONBOARD as [OnboardArea, OnboardArea, OnboardArea, OnboardArea, OnboardArea, OnboardArea]
  return (
    <>
      <Opening />
      <Spread a={dining} />
      <Sideways a={suites} />
      <Steam a={spa} />
      <Stage a={show} />
      <Spread a={sport} flip />
      <Sideways a={family} light />
    </>
  )
}

/** Six narrow strips that open into the areas of the ship. */
function Opening() {
  const ref = useGsap<HTMLElement>((el, media) => {
    media.add(MOTION, () => {
      gsap.from('[data-strip]', { clipPath: (i: number) => (i % 2 ? 'inset(0% 0% 100% 0%)' : 'inset(100% 0% 0% 0%)'), duration: 1.5, ease: 'expo.inOut', stagger: 0.08, delay: 0.2 })
      gsap.to('[data-strip]', { yPercent: (i: number) => (i % 2 ? 10 : -10), ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true } })
    })
  }, [])
  return (
    <section ref={ref} className="on-dark relative flex h-svh min-h-[38rem] flex-col justify-end overflow-hidden bg-night text-warm">
      <div className="absolute -inset-y-[8%] inset-x-0 flex">
        {ONBOARD.map((a, i) => <a key={a.id} href={`#${a.id}`} onClick={(e) => { e.preventDefault(); scrollToTarget(`#${a.id}`) }} data-strip data-cursor={t('Open', 'Открыть')} aria-label={a.name} className={cx('group relative h-full grow basis-0 overflow-hidden transition-[flex-grow] duration-900 ease-[var(--ease-out)] hover:grow-[2.2]', i > 2 && 'max-sm:hidden')}><Picture name={a.image} sizes="(min-width: 40rem) 34vw, 60vw" priority /><span className="absolute inset-0 bg-night/25 transition-opacity duration-700 group-hover:opacity-0" /></a>)}
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgba(7,20,35,.88)_0%,rgba(7,20,35,.1)_55%,rgba(7,20,35,.45)_100%)]" />
      <div className="shell pointer-events-none relative pb-10 lg:pb-14"><Mask as="h1" now delay={0.7} className="t-hero">{t('Life on board', 'Жизнь на борту')}</Mask><p className="lead mt-5 max-w-[42ch]">{t('What is on the ships, when it is open and what it costs if it is not included.', 'Что есть на кораблях, когда это открыто и сколько стоит то, что не входит в цену.')}</p></div>
    </section>
  )
}

function Text({ a, className }: { a: OnboardArea; className?: string }) {
  return <div className={className}><p className="lead">{a.text}</p><Facts className="mt-8 text-[1rem]" items={a.details.map((d) => [d.label, d.value])} /><p className="mt-5 text-[0.9688rem] opacity-80"><span className="font-semibold">{t('Included:', 'Входит в цену:')}</span> {a.included.charAt(0).toLowerCase() + a.included.slice(1)}</p></div>
}

/** One tall photograph, two that drift past it. */
function Spread({ a, flip }: { a: OnboardArea; flip?: boolean }) {
  return (
    <section id={a.id} className="shell py-[15vh]" aria-labelledby={`${a.id}-h`}>
      <div className="grid gap-x-[4vw] gap-y-8 lg:grid-cols-12">
        <div className={cx('lg:col-span-7', flip && 'lg:order-2')}><div className="aspect-[4/3] lg:aspect-[7/8]"><Uncover from={flip ? 'right' : 'left'} drift={5}><Picture name={a.image} sizes="(min-width: 64rem) 54vw, 92vw" /></Uncover></div></div>
        <div className={cx('lg:col-span-5 lg:pt-[12vh]', flip && 'lg:order-1')}><Mask id={`${a.id}-h`} className="t-1">{a.name}</Mask><p className="font-display t-4 mt-5 max-w-[32ch]">{a.line}</p><Text a={a} className="mt-8" /></div>
      </div>
      <div className="mt-8 grid grid-cols-12 items-start gap-4 lg:gap-[4vw]">
        <Drift by={45} className={cx('col-span-6 lg:col-span-4', !flip && 'lg:col-start-2')}><div className="aspect-[4/5]"><Uncover><Picture name={a.images[0]!} sizes="(min-width: 64rem) 31vw, 46vw" /></Uncover></div></Drift>
        <Drift by={-30} className="col-span-6 mt-10 lg:col-span-6 lg:mt-[12vh]"><div className="aspect-[4/5] lg:aspect-[3/2]"><Uncover from="right"><Picture name={a.images[1]!} sizes="(min-width: 64rem) 46vw, 46vw" /></Uncover></div></Drift>
      </div>
    </section>
  )
}

/** Photographs on a strip that slides sideways while the text stays in place. */
function Sideways({ a, light }: { a: OnboardArea; light?: boolean }) {
  const ref = useGsap<HTMLElement>((el, media) => {
    media.add(DESKTOP, () => {
      const strip = el.querySelector<HTMLElement>('[data-strip]')!
      gsap.fromTo(strip, { x: () => window.innerWidth * 0.12 }, { x: () => -(strip.scrollWidth - window.innerWidth * 0.92), ease: 'none', scrollTrigger: { trigger: el, start: 'top 40%', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true } })
    })
  }, [])
  return (
    <section ref={ref} id={a.id} className={cx('relative lg:h-[260svh]', light ? 'bg-sand' : 'on-dark bg-navy text-warm')} aria-labelledby={`${a.id}-h`}>
      <div className="flex flex-col justify-between overflow-hidden py-[10vh] lg:sticky lg:top-0 lg:h-svh lg:pt-24 lg:pb-12">
        <div data-strip className="no-bar flex snap-x gap-4 overflow-x-auto px-5 lg:w-max lg:gap-[2.5vw] lg:overflow-visible lg:px-0">
          {[a.image, ...a.images].map((n, i) => <div key={n} className={cx('aspect-[4/3] w-[78vw] shrink-0 snap-center overflow-hidden lg:aspect-auto lg:h-[50svh]', ['lg:w-[52vw]', 'lg:w-[30vw]', 'lg:w-[44vw]', 'lg:w-[34vw]'][i])}><Picture name={n} sizes="(min-width: 64rem) 52vw, 78vw" /></div>)}
        </div>
        <div className="shell mt-9 grid gap-x-[5vw] gap-y-6 lg:mt-6 lg:grid-cols-[1fr_1.15fr]"><div><Mask id={`${a.id}-h`} by="words" className="t-2">{a.name}</Mask><p className="mt-4 max-w-[52ch]">{a.text}</p></div><div className="self-end"><Facts className="text-[0.9688rem]" items={[...a.details.map((d) => [d.label, d.value] as [string, string]), [t('Included', 'Входит в цену'), a.included]]} /></div></div>
      </div>
    </section>
  )
}

/** The picture opens slowly from the middle, like a door to a warm room. */
function Steam({ a }: { a: OnboardArea }) {
  const ref = useGsap<HTMLElement>((_, media) => {
    media.add(MOTION, () => {
      gsap.timeline({ scrollTrigger: { trigger: '[data-door]', start: 'top top', end: 'bottom bottom', scrub: 0.4 } })
        .fromTo('[data-open]', { clipPath: 'inset(16% 32% 16% 32% round 50vw)' }, { clipPath: 'inset(0% 0% 0% 0% round 0vw)', ease: 'power1.inOut', duration: 1 }, 0)
        .fromTo('[data-pic]', { scale: 1.3 }, { scale: 1, ease: 'none', duration: 1 }, 0)
        .fromTo('[data-title]', { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.35 }, 0.65)
    })
  }, [])
  return (
    <section ref={ref} id={a.id} className="bg-ivory" aria-labelledby={`${a.id}-h`}>
      <div data-door className="relative motion-safe:h-[210svh]"><div className="on-dark h-svh overflow-hidden text-warm motion-safe:sticky motion-safe:top-0"><div data-open className="relative h-full overflow-hidden"><div data-pic className="h-full w-full"><Picture name={a.image} sizes="100vw" /></div><div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(7,20,35,.7),rgba(7,20,35,0)_55%)]" /><div data-title className="shell absolute inset-x-0 bottom-0 pb-12"><h2 id={`${a.id}-h`} className="t-1">{a.name}</h2><p className="lead mt-3 max-w-[40ch]">{a.line}</p></div></div></div></div>
      <div className="shell grid gap-x-[6vw] gap-y-10 py-[13vh] lg:grid-cols-[1fr_1.1fr]"><Text a={a} /><div className="grid grid-cols-2 items-start gap-4 lg:gap-6"><div className="aspect-[3/4]"><Uncover><Picture name={a.images[0]!} sizes="(min-width: 64rem) 24vw, 46vw" /></Uncover></div><div className="mt-16 aspect-[3/4]"><Uncover delay={0.15}><Picture name={a.images[1]!} sizes="(min-width: 64rem) 24vw, 46vw" /></Uncover></div></div></div>
    </section>
  )
}

/** Dark house, one picture after another under the spotlight. */
function Stage({ a }: { a: OnboardArea }) {
  const ref = useGsap<HTMLElement>((el, media) => {
    media.add(DESKTOP, () => {
      const frames = gsap.utils.toArray<HTMLElement>('[data-frame]', el)
      gsap.set(frames.slice(1), { clipPath: 'circle(0% at 50% 40%)' })
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.4 } })
      frames.slice(1).forEach((f, i) => tl.to(f, { clipPath: 'circle(80% at 50% 40%)', duration: 1, ease: 'power1.inOut' }, i * 1.15 + 0.25).fromTo(f.firstElementChild, { scale: 1.3 }, { scale: 1, duration: 1.2 }, i * 1.15 + 0.25))
      tl.to({}, { duration: 0.2 })
    })
  }, [])
  return (
    <section ref={ref} id={a.id} className="on-dark relative bg-night text-warm lg:h-[320svh]" aria-labelledby={`${a.id}-h`}>
      <div className="grid gap-y-10 py-[10vh] lg:sticky lg:top-0 lg:h-svh lg:grid-cols-[1.45fr_1fr] lg:py-0">
        <div className="relative aspect-[4/3] overflow-hidden lg:aspect-auto lg:h-full">{[a.image, ...a.images].map((n, i) => <div key={n} data-frame className={cx('absolute inset-0', i > 0 && 'max-lg:hidden')}><div className="h-full w-full"><Picture name={n} sizes="(min-width: 64rem) 60vw, 100vw" /></div></div>)}</div>
        <div className="flex flex-col justify-center px-5 lg:px-[4vw]"><Mask id={`${a.id}-h`} className="t-2">{a.name}</Mask><p className="t-4 font-display mt-4 text-champagne">{a.line}</p><p className="mt-6">{a.text}</p><Facts className="mt-7 text-[0.9688rem]" items={[...a.details.map((d) => [d.label, d.value] as [string, string]), [t('Included', 'Входит в цену'), a.included]]} /></div>
      </div>
    </section>
  )
}
