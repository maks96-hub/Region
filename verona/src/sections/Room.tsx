import { useRef, type ReactNode } from 'react'
import { Photo } from '../components/Photo'
import { useDesktop, useReducedMotion } from '../lib/env'
import { gsap, ScrollTrigger, useGSAP } from '../lib/gsap'
import { useMotion } from '../lib/motion'

const alt = {
  counter: 'Marble counter with nine leather stools facing the open kitchen',
  pass: 'Copper heat lamps over the marble pass, cooks behind them',
  banquette: 'Leather banquette and walnut tables against a wall of wooden blocks',
  lamp: 'Small brass lamp and two pepper mills on a set table',
  bar: 'Back bar with lit bottles under an arch',
  window: 'Table for two set by a tall window at dusk',
  cellar: 'Bottles lying on wooden racks in the cellar',
  garden: 'Marble tables and a floor lamp by the courtyard windows',
}
const copy = {
  intro: 'Fifty-two seats on the ground floor of a former bookbinder’s. The kitchen is open on one side, the courtyard is on the other.',
  counter: 'Nine seats face the fire. They go first, so ask for them by name: the counter.',
  light: 'The lamps go down at eight. You will still be able to read the menu.',
  bar: 'The bar opens with the kitchen and closes after it. Come only for a drink if you like, no booking needed.',
  cellar: 'Three hundred and forty wines, most of them grown within an hour of Verona.',
}

export function Room() {
  const desktop = useDesktop()
  const reduced = useReducedMotion()
  return desktop && !reduced ? <Track key="t" /> : <Stack key="s" />
}

/** Широкий экран: вертикальная прокрутка ведёт вдоль зала. */
function Track() {
  const section = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const el = track.current!
      const sec = section.current!
      const dist = () => el.scrollWidth - innerWidth
      const size = () => { sec.style.height = `${dist() + innerHeight}px` }
      size()
      ScrollTrigger.addEventListener('refreshInit', size)
      const run = gsap.to(el, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } })
      gsap.utils.toArray<HTMLElement>('[data-frame]', el).forEach((f) => {
        const img = f.querySelector('img')
        const k = Number(f.dataset.frame) || 9
        gsap.fromTo(img, { xPercent: -k, scale: 1 + k / 42 }, { xPercent: k, scale: 1 + k / 42, ease: 'none', scrollTrigger: { trigger: f, containerAnimation: run, start: 'left right', end: 'right left', scrub: true } })
      })
      gsap.utils.toArray<HTMLElement>('[data-drift]', el).forEach((f) => {
        const d = Number(f.dataset.drift)
        gsap.fromTo(f, { x: d }, { x: -d, ease: 'none', scrollTrigger: { trigger: f, containerAnimation: run, start: 'left right', end: 'right left', scrub: true } })
      })
      return () => ScrollTrigger.removeEventListener('refreshInit', size)
    },
    { scope: section },
  )

  return (
    <section ref={section} id="room" className="relative bg-ink" aria-label="The room">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div ref={track} className="flex h-full w-max will-change-transform">
          <div className="flex h-full w-[46vw] flex-col justify-between py-[14vh] pl-[var(--gutter)] pr-[4vw]">
            <h2 className="t-giant">The room</h2>
            <p className="t-lead max-w-[30ch]">{copy.intro}</p>
          </div>
          <Shot name="room-counter" alt={alt.counter} h="100svh" />
          <div className="flex h-full w-[52svh] flex-col justify-between pb-0 pl-[5svh] pt-[16svh]">
            <Say>{copy.counter}</Say>
            <Shot name="room-pass" alt={alt.pass} h="54svh" />
          </div>
          <div className="ml-[16svh]"><Shot name="room-banquette" alt={alt.banquette} h="80svh" /></div>
          <div className="-ml-[9svh] flex h-full flex-col justify-end" data-drift="60">
            <div className="mb-[7svh] ml-[17svh]"><Say>{copy.light}</Say></div>
            <Shot name="room-lamp" alt={alt.lamp} h="50svh" />
          </div>
          <div className="ml-[15svh]"><Shot name="room-bar" alt={alt.bar} h="100svh" k={6} /></div>
          <div className="flex h-full w-[60svh] flex-col justify-end pb-[13svh] pl-[7svh]"><Say>{copy.bar}</Say></div>
          <div className="ml-[4svh] mt-[12svh]"><Shot name="room-window" alt={alt.window} h="88svh" /></div>
          <div className="flex h-full flex-col justify-start pl-[8svh]" data-drift="50">
            <Shot name="room-cellar" alt={alt.cellar} h="50svh" />
            <div className="mt-[8svh] max-w-[62svh]"><Say>{copy.cellar}</Say></div>
          </div>
          <div className="ml-[14svh]"><Shot name="room-garden" alt={alt.garden} h="100svh" k={6} /></div>
        </div>
      </div>
    </section>
  )
}
const Say = ({ children }: { children: ReactNode }) => <p className="t-h3 max-w-[24ch]">{children}</p>
const RATIOS: Record<string, number> = { 'room-counter': 1.5, 'room-pass': 0.8, 'room-banquette': 0.75, 'room-lamp': 1.5, 'room-bar': 1.35, 'room-window': 0.75, 'room-cellar': 1.5, 'room-garden': 0.8 }
function Shot({ name, alt, h, k = 9 }: { name: string; alt: string; h: string; k?: number }) {
  return (
    <div data-frame={k} style={{ height: h, aspectRatio: String(RATIOS[name] ?? 1) }} className="shrink-0 overflow-hidden">
      <Photo name={name} alt={alt} ratio="fill" className="size-full" sizes={h === '100svh' ? '100vw' : '60vw'} />
    </div>
  )
}

/** Телефон и планшет: снимки разного формата стыкуются по вертикали, без полей и сетки карточек. */
function Stack() {
  const ref = useRef<HTMLElement>(null)
  useMotion(ref)
  return (
    <section ref={ref} id="room" className="bg-ink" aria-label="The room">
      <div className="wrap pb-10 pt-24">
        <h2 className="t-giant" data-split="lines">The room</h2>
        <p className="t-lead mt-6 max-w-[34ch]" data-rise>{copy.intro}</p>
      </div>
      <div data-reveal="left"><Photo name="room-counter" alt={alt.counter} ratio={1.2} sizes="100vw" position="35% 50%" /></div>
      <div className="grid grid-cols-[1fr_44%] items-end">
        <p className="t-h3 px-[var(--gutter)] pb-6 pt-10" data-rise>{copy.counter}</p>
        <div data-reveal><Photo name="room-pass" alt={alt.pass} sizes="44vw" /></div>
      </div>
      <div className="mt-20 grid grid-cols-[62%_1fr]">
        <div data-reveal><Photo name="room-banquette" alt={alt.banquette} sizes="62vw" /></div>
        <div className="self-end pl-4 md:pl-8" data-depth="14"><Photo name="room-lamp" alt={alt.lamp} ratio={0.72} sizes="70vw" position="72% 50%" /></div>
      </div>
      <p className="t-h3 wrap ml-auto max-w-[24ch] pb-14 pt-8" data-rise>{copy.light}</p>
      <div data-reveal="right"><Photo name="room-bar" alt={alt.bar} ratio={0.95} sizes="140vw" position="45% 50%" /></div>
      <p className="t-h3 wrap max-w-[26ch] pb-16 pt-8" data-rise>{copy.bar}</p>
      <div className="grid grid-cols-[1fr_1fr] items-start">
        <div className="pt-28" data-depth="9"><Photo name="room-window" alt={alt.window} sizes="50vw" /></div>
        <div data-reveal><Photo name="room-garden" alt={alt.garden} ratio={0.62} sizes="60vw" position="30% 50%" /></div>
      </div>
      <p className="t-h3 wrap max-w-[24ch] pb-20 pt-10" data-rise>{copy.cellar}</p>
    </section>
  )
}
