import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { CustomEase } from 'gsap/CustomEase'

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase)
  CustomEase.create('out', '0.22,1,0.36,1')
  CustomEase.create('io', '0.76,0,0.24,1')
  gsap.defaults({ ease: 'out', duration: 1 })
  // once: true не используем: если страница открыта сразу посередине, такие триггеры удаляют себя во время расчёта и роняют ScrollTrigger
  ScrollTrigger.config({ ignoreMobileResize: true })
}

export { gsap, ScrollTrigger, SplitText }
export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
