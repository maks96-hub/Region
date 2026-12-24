import { type RefObject } from 'react'
import { SplitText } from 'gsap/SplitText'
import { gsap, ScrollTrigger, useGSAP } from './gsap'
import { prefersReduced } from './env'

gsap.registerPlugin(SplitText)

/**
 * Единый слой движения. Разметка описывает намерение, анимация собирается здесь:
 *  data-split="lines|words"  текст выходит из-под маски
 *  data-reveal               фото раскрывается шторкой и отъезжает
 *  data-depth="12"           элемент смещается по глубине при прокрутке, % своей высоты
 *  data-rise                 блок мягко поднимается
 */
export function useMotion(scope: RefObject<HTMLElement | null>, deps: unknown[] = []) {
  useGSAP(
    () => {
      const root = scope.current
      if (!root || prefersReduced()) return
      const q = <T extends HTMLElement>(s: string) => gsap.utils.toArray<T>(s, root)

      q('[data-reveal]').forEach((el) => {
        const img = el.querySelector('img')
        const from = el.dataset.reveal || 'up'
        const clip = from === 'left' ? 'inset(0% 100% 0% 0%)' : from === 'right' ? 'inset(0% 0% 0% 100%)' : 'inset(100% 0% 0% 0%)'
        gsap.fromTo(el, { clipPath: clip }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'power4.inOut', scrollTrigger: { trigger: el, start: 'top 88%', once: true } })
        if (img) gsap.fromTo(img, { scale: 1.28 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } })
      })
      q('[data-depth]').forEach((el) => {
        const d = Number(el.dataset.depth) || 10
        gsap.fromTo(el, { yPercent: d }, { yPercent: -d, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } })
      })
      q('[data-rise]').forEach((el) => {
        gsap.from(el, { y: 36, autoAlpha: 0, duration: 1.2, ease: 'power3.out', delay: Number(el.dataset.rise) || 0, scrollTrigger: { trigger: el, start: 'top 90%', once: true } })
      })

      let alive = true
      document.fonts.ready.then(() => {
        if (!alive) return
        q('[data-split]').forEach((el) => {
          const type = el.dataset.split === 'words' ? 'words' : 'lines'
          SplitText.create(el, {
            type: type === 'words' ? 'words,lines' : 'lines',
            mask: type === 'words' ? 'words' : 'lines',
            autoSplit: true,
            aria: 'auto',
            onSplit: (s) =>
              gsap.from(type === 'words' ? s.words : s.lines, {
                yPercent: 112,
                duration: 1.25,
                ease: 'power4.out',
                stagger: type === 'words' ? 0.035 : 0.085,
                delay: Number(el.dataset.delay) || 0,
                scrollTrigger: { trigger: el, start: 'top 88%', once: true },
              }),
          })
        })
        ScrollTrigger.refresh()
      })
      return () => { alive = false }
    },
    { scope, dependencies: deps, revertOnUpdate: true },
  )
}
