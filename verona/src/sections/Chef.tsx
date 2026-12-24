import { useRef } from 'react'
import { Photo } from '../components/Photo'
import { TransitionLink } from '../components/Transition'
import { useMotion } from '../lib/motion'

const Name = () => (
  <>
    <span className="block" data-split="lines">Matteo</span>
    <span className="block pl-[10vw]" data-split="lines" data-delay="0.12">Corsi</span>
  </>
)

/** Разворот журнала на кремовой бумаге. */
export function Chef() {
  const ref = useRef<HTMLElement>(null)
  useMotion(ref)
  return (
    <section ref={ref} id="kitchen" data-tone="light" className="relative overflow-hidden bg-paper text-ink" aria-label="The chef">
      <div className="grid lg:grid-cols-[minmax(0,46fr)_minmax(0,54fr)]">
        <div data-reveal="up" className="relative h-[108vw] max-h-[92svh] overflow-hidden lg:h-[118svh] lg:max-h-none">
          <Photo name="chef" alt="The chef in kitchen whites, smiling at a finished plate in his hand" ratio="fill" className="size-full" sizes="(min-width: 1024px) 46vw, 100vw" position="50% 18%" />
          {/* то же имя, но кремовое: видно только там, где буквы заходят на снимок */}
          <div aria-hidden="true" className="t-giant absolute left-[67.39%] top-[13svh] hidden whitespace-nowrap text-paper lg:block"><Name /></div>
        </div>
        <div className="relative overflow-hidden px-[var(--gutter)] pt-10 lg:pl-[5vw] lg:pt-[calc(13svh+min(24vw,26rem))]">
          <h2 className="t-giant lg:hidden" data-split="lines">Matteo Corsi</h2>
          <h2 className="t-giant absolute left-[-27.78%] top-[13svh] hidden whitespace-nowrap lg:block"><Name /></h2>
          <p className="t-h3 mt-8 max-w-[22ch] italic lg:mt-[4svh]" data-split="lines">Chef and owner. He grew up in a town where everyone has an opinion about rice.</p>
          <div className="mt-10 gap-10 text-[1.06rem] leading-[1.62] md:columns-2 lg:mt-[6svh]" data-rise>
            <p className="first-letter:float-left first-letter:mr-3 first-letter:mt-[0.06em] first-letter:font-display first-letter:text-[4.9rem] first-letter:leading-[0.76]">
              Isola della Scala lies twenty kilometres south of Verona, flat and wet, planted with Vialone Nano to the edge of the road. His father drove a harvester there. His grandmother cooked for the crew: forty people at noon, one pot.
            </p>
            <p className="mt-4">
              He came to Munich in 2012 to work a single winter and is still here. VÉRONA opened six years later with eleven dishes, four cooks and a second-hand charcoal oven that remains the loudest thing in the kitchen.
            </p>
            <p className="mt-4">
              The menu has grown since, the rule has not changed. If a plate works without something, it goes out without it. Suppliers are called, not emailed. When the radicchio is late, the dish comes off for the night.
            </p>
            <p className="mt-4">
              He is at the pass from Tuesday to Saturday and cooks the staff meal himself. It is usually risotto.
            </p>
          </div>
        </div>
      </div>

      <div className="wrap grid items-end gap-x-[5vw] gap-y-12 pb-[clamp(80px,11vw,190px)] pt-[clamp(64px,9vw,150px)] md:grid-cols-[minmax(0,30fr)_minmax(0,46fr)_minmax(0,24fr)]">
        <div data-depth="9" className="max-md:w-[64%]"><Photo name="chef-tweezers" alt="Leaves being placed on a plate with tweezers" sizes="(min-width: 768px) 30vw, 64vw" /></div>
        <blockquote className="self-center">
          <p className="t-h2" data-split="lines">“I would rather take something off the plate than explain why it is there.”</p>
          <footer className="mt-7" data-rise><TransitionLink to="/menu" className="link link-on">What that looks like in practice</TransitionLink></footer>
        </blockquote>
        <div data-depth="-12" className="max-md:ml-auto max-md:w-[58%]"><Photo name="chef-dish" alt="A shallow bowl with prawns and herbs beside a glass of white wine" sizes="(min-width: 768px) 24vw, 58vw" /></div>
      </div>
    </section>
  )
}
