import { Link } from 'react-router-dom'
import { Mask } from '@/components/motion'
import { Picture } from '@/components/Picture'
import { SHIPS } from '@/data/ships'
import { cabin } from '@/data/cabins'
import type { Ship } from '@/data/types'
import { SKY } from '@/features/home/sky'
import { MOTION, useGsap } from '@/hooks/useGsap'
import { usePageMeta } from '@/hooks/usePageMeta'
import { cx, inList, listOf, num, plural } from '@/lib/format'
import { gsap } from '@/lib/motion'
import { usePageTone } from '@/lib/tone'
import { t } from '@/lib/lang'

export default function Fleet() {
  usePageTone('light')
  usePageMeta(t('Our fleet', 'Наш флот'), t('Five ships for 480 to 2,180 guests. Compare size, restaurants, entertainment and cabin types.', 'Пять кораблей, от 480 до 2 180 гостей. Сравните размер, рестораны, программу и типы кают.'))
  return (
    <>
      <section className="shell pt-40 pb-[8vh] lg:pt-52">
        <div className="flex flex-wrap items-end justify-between gap-8"><Mask as="h1" now delay={0.2} className="t-hero">{t('Our fleet', 'Наш флот')}</Mask><p className="lead max-w-[36ch] pb-2">{t('Every ship was chosen for the waters she sails in. The large ones have more restaurants, the small ones reach more harbours.', 'Каждый корабль подобран под свои воды. На больших лайнерах больше ресторанов, маленькие заходят в узкие гавани.')}</p></div>
      </section>
      <ToScale />
      {SHIPS.map((s, i) => <ShipPage key={s.id} s={s} flip={i % 2 === 1} />)}
    </>
  )
}

/** Side views drawn to the same scale. */
function ToScale() {
  const ref = useGsap<HTMLElement>((_, media) => {
    media.add(MOTION, () => { gsap.from('[data-hull]', { xPercent: -16, opacity: 0, duration: 1.8, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: '[data-hull]', start: 'top 92%', once: true } }) })
  }, [])
  const max = SHIPS[0]!.length
  return (
    <section ref={ref} className="shell overflow-hidden pb-[14vh]" aria-label={t('The ships to scale', 'Корабли в одном масштабе')}>
      <ul>
        {SHIPS.map((s) => (
          <li key={s.id} className="border-t border-line last:border-b">
            <Link to={`/fleet/${s.id}`} className="group grid items-end gap-x-8 gap-y-2 py-4 sm:grid-cols-[11rem_1fr_7rem]">
              <span className="t-4 transition-transform duration-500 ease-[var(--ease-out)] group-hover:translate-x-2">{s.name}</span>
              <span className="order-3 block sm:order-none"><span data-hull className="block" style={{ width: `${(s.length / max) * 100}%` }}><Picture name={`profile-${s.id}`} sizes="70vw" natural alt={t(`Side view of ${s.name}`, `${s.name}, вид сбоку`)} className="!bg-transparent" /></span></span>
              <span className="num text-[0.9375rem] text-muted sm:text-right">{s.length} {t('m', 'м')}<br />{plural(s.guests, 'guest')}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function ShipPage({ s, flip }: { s: Ship; flip: boolean }) {
  const ref = useGsap<HTMLElement>((el, media) => {
    media.add(MOTION, () => {
      gsap.fromTo('[data-name]', { xPercent: flip ? 14 : -14 }, { xPercent: flip ? -6 : 6, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } })
      gsap.fromTo('[data-ship]', { xPercent: flip ? -5 : 5, scale: 1.12 }, { xPercent: flip ? 3 : -3, scale: 1.07, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.4 } })
    })
  }, [])
  return (
    <section ref={ref} className="bg-warm" aria-labelledby={`${s.id}-name`}>
      <Link to={`/fleet/${s.id}`} className="relative block h-[56svh] min-h-[22rem] overflow-hidden lg:h-[92svh]" style={{ background: SKY[s.id] }} data-cursor={t('View', 'Смотреть')} tabIndex={-1} aria-hidden="true">
        <span data-name className="absolute inset-x-0 top-[6%] text-center font-display text-[24vw] leading-none whitespace-nowrap text-warm lg:top-[2%] lg:text-[21vw]">{s.name.replace('Azure ', '')}</span>
        <span data-ship className="absolute inset-0 block"><Picture name={`${s.image}-cut`} sizes="(min-aspect-ratio: 16/9) 106vw, 188vh" className="!bg-transparent" position="50% 100%" alt="" /></span>
      </Link>
      <div className={cx('shell grid gap-x-[6vw] gap-y-10 py-[9vh] lg:grid-cols-2', flip && 'lg:[&>*:first-child]:order-2')}>
        <div><h2 id={`${s.id}-name`} className="t-2">{s.name}</h2><p className="lead mt-5 max-w-[42ch]">{s.line}</p><p className="mt-4 max-w-[54ch] text-muted">{s.intro}</p><Link to={`/fleet/${s.id}`} className="btn mt-8">{t('View ship', 'О корабле')}</Link></div>
        <dl className="num self-start">
          {([[t('Guests', 'Гости'), t(`${num(s.guests)}, with ${num(s.crew)} crew`, `${num(s.guests)}, экипаж ${num(s.crew)}`)], [t('Decks', 'Палубы'), `${s.decks}`], [t('Restaurants', 'Рестораны'), listOf(s.restaurants.map((r) => r.name))], [t('Entertainment', 'Программа'), listOf(inList(s.entertainment.map((e) => e.name)))], [t('Cabins', 'Каюты'), listOf(inList(s.cabinTypes.map((c) => cabin(c.id)!.name)))], [t('Sails in', 'Где ходит'), s.regions]] as const).map(([k, v]) => <div key={k} className="hair grid grid-cols-[8rem_1fr] gap-4 border-t py-3.5 last:border-b"><dt className="text-muted">{k}</dt><dd>{v}</dd></div>)}
        </dl>
      </div>
    </section>
  )
}
