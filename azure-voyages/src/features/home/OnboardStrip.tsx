import { Link } from 'react-router-dom'
import { Picture } from '@/components/Picture'
import { ONBOARD } from '@/data/onboard'
import { gsap } from '@/lib/motion'
import { DESKTOP, useGsap } from '@/hooks/useGsap'
import { cx } from '@/lib/format'
import { t } from '@/lib/lang'

const SHAPE = ['lg:w-[52vw] lg:h-[70svh]', 'lg:w-[34vw] lg:h-[54svh] lg:mt-[10svh]', 'lg:w-[46vw] lg:h-[62svh]', 'lg:w-[56vw] lg:h-[52svh] lg:mt-[14svh]', 'lg:w-[38vw] lg:h-[66svh]', 'lg:w-[48vw] lg:h-[58svh] lg:mt-[8svh]']

/** Six areas of the ship on one long sheet that is pulled sideways by the scroll. */
export function OnboardStrip() {
  const ref = useGsap<HTMLElement>((el, media) => {
    media.add(DESKTOP, () => {
      const track = el.querySelector<HTMLElement>('[data-track]')!
      const distance = () => track.scrollWidth - window.innerWidth
      const size = () => { el.style.height = `${window.innerHeight + distance()}px` }
      size()
      const pull = gsap.to(track, { x: () => -distance(), ease: 'none', scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.4, invalidateOnRefresh: true, onRefreshInit: size } })
      gsap.utils.toArray<HTMLElement>('[data-slide]').forEach((s) => {
        gsap.fromTo(s.querySelector('[data-inner]'), { xPercent: -9 }, { xPercent: 9, ease: 'none', scrollTrigger: { trigger: s, containerAnimation: pull, start: 'left right', end: 'right left', scrub: true } })
        gsap.from(s.querySelector('[data-text]'), { x: 120, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: s, containerAnimation: pull, start: 'left 72%', toggleActions: 'play none none reverse' } })
      })
      return () => { el.style.height = '' }
    })
  }, [])
  return (
    <section ref={ref} className="relative bg-ivory" aria-labelledby="onboard">
      <div className="lg:sticky lg:top-0 lg:h-svh lg:overflow-hidden">
        <div data-track className="no-bar flex snap-x snap-mandatory gap-5 overflow-x-auto px-[clamp(1.25rem,4.6vw,5.5rem)] py-20 lg:h-full lg:w-max lg:snap-none lg:items-start lg:gap-[5vw] lg:overflow-visible lg:py-[11svh]">
          <div className="flex w-[78vw] shrink-0 snap-center flex-col justify-between sm:w-[46vw] lg:h-[78svh] lg:w-[30vw]">
            <h2 id="onboard" className="t-1">{t('Life on board', 'Жизнь на борту')}</h2>
            <div className="mt-10"><p className="lead max-w-[30ch]">{t('Restaurants, a spa, a theatre and a gym with a view. Most of it is included in the fare, and we say so where it is not.', 'Рестораны, спа, театр и зал с видом на море. Почти всё это входит в цену, а где не входит, мы так и пишем.')}</p><Link to="/life-on-board" className="btn mt-8">{t('See what is on board', 'Что есть на борту')}</Link></div>
          </div>
          {ONBOARD.map((a, i) => (
            <Link key={a.id} data-slide to={`/life-on-board#${a.id}`} className="group w-[82vw] shrink-0 snap-center sm:w-[60vw] lg:w-auto" data-cursor={t('Open', 'Открыть')}>
              <div className={cx('aspect-[4/5] overflow-hidden sm:aspect-[4/3] lg:aspect-auto', SHAPE[i])}><div data-inner className="h-full w-full lg:-mx-[9%] lg:w-[118%]"><Picture name={a.image} sizes="(min-width: 64rem) 60vw, 82vw" imgClassName="transition-[transform,opacity] duration-[1400ms] ease-[var(--ease-out)] group-hover:scale-[1.05]" /></div></div>
              <div data-text className="mt-5 lg:max-w-[34vw]"><h3 className="t-3">{a.name}</h3><p className="mt-1 text-muted">{a.line}</p></div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
