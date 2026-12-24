/**
 * Очередь подготовки анимаций. То, что уже на экране, готовится сразу, остальное по чуть-чуть в каждом кадре,
 * чтобы страница при открытии не замирала.
 */
const jobs = new Set<() => void>()
let busy = false

function pump() {
  const end = performance.now() + 5
  for (const job of jobs) {
    jobs.delete(job)
    job()
    if (performance.now() > end) break
  }
  if (jobs.size) window.setTimeout(pump, 12)
  else busy = false
}

export function later(el: Element, job: () => void) {
  const r = el.getBoundingClientRect()
  if (r.top < window.innerHeight * 1.2 && r.bottom > -window.innerHeight * 0.2) { job(); return () => {} }
  jobs.add(job)
  if (!busy) { busy = true; window.setTimeout(pump, 60) }
  return () => { jobs.delete(job) }
}

/** Вызывает функцию один раз, когда до блока остаётся примерно полтора экрана прокрутки */
export function nearby(el: Element, f: () => void) {
  const io = new IntersectionObserver(([e]) => { if (e!.isIntersecting) { io.disconnect(); f() } }, { rootMargin: '150% 0px' })
  io.observe(el)
  return () => io.disconnect()
}
