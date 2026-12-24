import { useRef } from 'react'
import { Picture } from '@/components/Picture'
import { gsap } from '@/lib/motion'
import { MOTION, useGsap } from '@/hooks/useGsap'
import { t } from '@/lib/lang'

const HOURS = [
  { time: 6.5, image: 'deck-run', title: t('Before breakfast', 'До завтрака'), text: t('The promenade deck belongs to runners from 06:30 to 07:30. Three circuits are two kilometres.', 'С 06:30 до 07:30 прогулочная палуба отдана бегунам. Три круга составляют два километра.') },
  { time: 10.5, image: 'library', title: t('A morning at sea', 'Утро в море'), text: t('A lecture in the theatre, or a chair in the library with the charts of today’s route on the table.', 'Лекция в театре или кресло в библиотеке, где на столе лежат карты сегодняшнего пути.') },
  { time: 13, image: 'deck-lounge', title: t('Lunch outside', 'Обед на палубе'), text: t('The aft deck has the most shelter. The kitchen serves until half past two.', 'Меньше всего ветра на корме. Кухня работает до половины третьего.') },
  { time: 18.67, image: 'bow-sunset', title: t('Course south-west', 'Курс на юго-запад'), text: t('The daily programme gives the time of sunset and says which side of the ship to stand on.', 'В программе дня написано, во сколько закат и у какого борта его смотреть.') },
]
const clock = (h: number) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`

/** A sea day seen through a porthole. The clock runs with the scroll. */
export function DayAtSea() {
  const time = useRef<HTMLSpanElement>(null)
  const ref = useGsap<HTMLElement>((el, media) => {
    media.add(MOTION, () => {
      const layers = gsap.utils.toArray<HTMLElement>('[data-layer]'), notes = gsap.utils.toArray<HTMLElement>('[data-note]'), hour = { h: 5.4 }
      const show = () => { if (time.current) time.current.textContent = clock(hour.h) }
      gsap.set(layers, { clipPath: 'circle(0% at 50% 50%)' })
      gsap.set(notes, { autoAlpha: 0, y: 40 })
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.5 }, defaults: { ease: 'none' } })
      tl.to('[data-port]', { scale: 2.6, duration: 1.1, ease: 'power2.in' }, 0).to('[data-lead]', { autoAlpha: 0, y: -60, duration: 0.45 }, 0.1)
      HOURS.forEach((s, i) => {
        const t = 0.55 + i * 1.3
        tl.to(layers[i]!, { clipPath: 'circle(76% at 50% 50%)', duration: 0.95, ease: 'power1.inOut' }, t)
          .fromTo(layers[i]!.firstElementChild, { scale: 1.35 }, { scale: 1, duration: 1.9, ease: 'power1.out' }, t)
          .to(hour, { h: s.time, duration: 0.9, onUpdate: show }, t)
          .to(notes[i]!, { autoAlpha: 1, y: 0, duration: 0.35 }, t + 0.55)
        if (i < HOURS.length - 1) tl.to(notes[i]!, { autoAlpha: 0, y: -40, duration: 0.3 }, t + 1.3)
      })
      tl.fromTo('[data-clock]', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 0.6).to({}, { duration: 0.45 })
    })
  }, [])
  return (
    <section ref={ref} className="on-dark relative bg-night text-warm motion-safe:h-[560svh]" aria-labelledby="sea-day">
      <div className="top-0 overflow-hidden motion-safe:sticky motion-safe:h-svh">
        <div data-port className="absolute inset-0 will-change-transform"><Picture name="porthole" sizes="100vw" /></div>
        {HOURS.map((h) => <div key={h.image} data-layer className="motion-safe:absolute motion-safe:inset-0 motion-reduce:hidden"><div className="h-full w-full"><Picture name={h.image} sizes="100vw" /></div><div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(7,20,35,.8)_0%,rgba(7,20,35,.12)_46%,rgba(7,20,35,.12)_100%)]" /></div>)}
        <div data-lead className="shell relative flex h-full flex-col justify-between pt-28 pb-14 motion-reduce:min-h-svh"><h2 id="sea-day" className="t-1 max-w-[8ch]">{t('A day at sea', 'День в море')}</h2><p className="lead max-w-[32ch] self-end text-silver">{t('Most routes have one or two days without a port. This is roughly how they go.', 'На большинстве маршрутов есть один или два дня без порта. Проходят они примерно так.')}</p></div>
        <div data-clock aria-hidden="true" className="absolute top-24 right-[clamp(1.25rem,4.6vw,5.5rem)] motion-reduce:hidden lg:top-28"><span ref={time} className="t-1 num">05:24</span></div>
        <div className="shell inset-x-0 bottom-0 pb-12 motion-safe:absolute lg:pb-16">
          <div className="grid motion-reduce:gap-8">{HOURS.map((h) => <div key={h.title} data-note className="motion-safe:col-start-1 motion-safe:row-start-1"><h3 className="t-2">{h.title}</h3><p className="lead mt-3 max-w-[42ch] text-warm/90">{h.text}</p></div>)}</div>
        </div>
      </div>
    </section>
  )
}
