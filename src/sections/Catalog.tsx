import { useEffect, useLayoutEffect, useRef } from 'react'
import { ProductCard } from '../components/ProductCard'
import { TempSlider } from '../components/TempSlider'
import { fits, items } from '../data/catalog'
import { plural } from '../lib/format'
import { reduced } from '../lib/motion'
import { useStore } from '../lib/store'
import { deg } from '../lib/temp'

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'

export function Catalog() {
  const only = useStore((s) => s.only)
  const setOnly = useStore((s) => s.setOnly)
  const temp = useStore((s) => (s.only ? Math.round(s.temp) : 0))
  const list = only ? items.filter((i) => fits(i, temp)) : items
  const key = list.map((i) => i.slug).join()

  // Сетка плавно перестраивается, когда меняется набор вещей: помним, где стояла
  // каждая карточка, и доводим её до нового места. Движения складываются, поэтому
  // ползунок можно тянуть без остановки, карточки не прыгают.
  const grid = useRef<HTMLDivElement>(null)
  const spots = useRef(new Map<string, [number, number]>())
  useLayoutEffect(() => {
    const el = grid.current!
    const cards = [...el.querySelectorAll<HTMLElement>('.card')]
    const was = spots.current
    const now = new Map(cards.map((c) => [c.dataset.slug!, [c.offsetLeft, c.offsetTop] as [number, number]]))
    spots.current = now
    if (!was.size || reduced()) return
    for (const c of cards) {
      const a = was.get(c.dataset.slug!)
      const b = now.get(c.dataset.slug!)!
      if (!a) c.animate([{ opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1 }], { duration: 420, easing: EASE })
      else if (a[0] !== b[0] || a[1] !== b[1])
        c.animate([{ transform: `translate(${a[0] - b[0]}px, ${a[1] - b[1]}px)` }, { transform: 'none' }], { duration: 560, easing: EASE, composite: 'add' })
    }
  }, [key])
  // при повороте экрана места меняются сами, запоминаем новые без движения
  useEffect(() => {
    const el = grid.current!
    const ro = new ResizeObserver(() => {
      for (const c of el.querySelectorAll<HTMLElement>('.card')) spots.current.set(c.dataset.slug!, [c.offsetLeft, c.offsetTop])
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <section className="catalog" id="catalog">
      <div className="wrap">
        <header className="catalog__head">
          <h2>{only ? `${list.length} ${plural(list.length, 'вещь', 'вещи', 'вещей')} для ${deg(temp)}` : 'Вся одежда'}</h2>
          <div className="catalog__tools">
            <div className="seg" role="group" aria-label="Что показать">
              <button type="button" aria-pressed={!only} onClick={() => setOnly(false)}>Все вещи</button>
              <button type="button" aria-pressed={only} onClick={() => setOnly(true)}>По погоде</button>
            </div>
            {only && <TempSlider id="catalog-temp" />}
          </div>
        </header>
        <div className="grid" ref={grid}>
          {list.map((i) => <ProductCard key={i.slug} item={i} />)}
        </div>
      </div>
    </section>
  )
}
