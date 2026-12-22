import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { Icon } from '../components/Icon'
import { ProductCard } from '../components/ProductCard'
import { TempSlider } from '../components/TempSlider'
import { bySlug, cats, fits, items, zoneAt, zones, type Cat, type Item, type Zone } from '../data/catalog'
import { plural } from '../lib/format'
import { reduced } from '../lib/motion'
import { useStore } from '../lib/store'
import { deg, thickness } from '../lib/temp'

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'
const things = (n: number) => `${n} ${plural(n, 'вещь', 'вещи', 'вещей')}`

/** Какой живой фон стоит под разделом, когда погода не выбрана */
const under: Record<Cat, Zone> = { outer: zones[1], knit: zones[0], top: zones[3], dress: zones[4], pants: zones[3], shoes: zones[2], acc: zones[4] }

/** Сетка плавно перестраивается, когда меняется набор вещей: помним, где стояла каждая
 *  карточка, и доводим её до нового места. Движения складываются, поэтому ползунок
 *  можно тянуть без остановки, карточки не прыгают. */
function Results({ list }: { list: Item[] }) {
  const key = list.map((i) => i.slug).join()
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
  return <div className="grid" ref={grid}>{list.map((i) => <ProductCard key={i.slug} item={i} />)}</div>
}

function ZoneBlock({ zone: z, children }: { zone: Zone; children?: ReactNode }) {
  const { wght, wdth } = thickness((z.from + z.to) / 2)
  return (
    <section className="zone" id={z.id} data-scene={z.scene} data-dark={z.dark}>
      <div className="wrap">
        {children}
        <header className="zone__head">
          <h2>
            <span className="zone__deg" style={{ fontVariationSettings: `"wght" ${wght}, "wdth" ${wdth}` }}>{deg(z.from)}<i>до</i>{deg(z.to)}</span>
            <span className="zone__name">{z.name}</span>
          </h2>
          <p>{z.text}</p>
        </header>
        <div className="grid">
          {z.slugs.map((s) => <ProductCard key={s} item={bySlug(s)!} big={z.big.includes(s)} />)}
        </div>
      </div>
    </section>
  )
}

export function Catalog() {
  const { only, setOnly, cat, setCat } = useStore()
  const temp = useStore((s) => (s.only ? Math.round(s.temp) : 0))
  const root = useRef<HTMLElement>(null)
  const flat = only || !!cat
  const list = flat ? items.filter((i) => (!cat || i.cat === cat) && (!only || fits(i, temp))) : []
  const title = cats.find((c) => c[0] === cat)?.[1]
  const ground = only ? zoneAt(temp) : cat ? under[cat] : zones[0]

  // набор вещей сменился: показываем его с начала
  const change = (go: () => void) => {
    go()
    requestAnimationFrame(() => {
      const el = root.current!
      if (el.getBoundingClientRect().top < -40) el.scrollIntoView({ behavior: 'instant' as ScrollBehavior, block: 'start' })
    })
  }

  return (
    <section className="catalog" id="catalog" ref={root}>
      {flat ? (
        <div className="zone zone--flat" data-scene={ground.scene} data-dark={ground.dark}>
          <div className="wrap">
            <header className="catalog__head">
              <h2>{!cat ? `${things(list.length)} для ${deg(temp)}` : only ? `${title} для ${deg(temp)}` : title}</h2>
              {only ? <TempSlider id="catalog-temp" /> : <p>{things(list.length)}</p>}
            </header>
            {list.length ? <Results list={list} /> : (
              <div className="catalog__none">
                <p>Для {deg(temp)} в этом разделе ничего нет. Сдвиньте градусы или посмотрите все вещи для этой погоды.</p>
                <button className="btn btn--main" type="button" onClick={() => setCat(null)}>Все вещи для {deg(temp)}</button>
              </div>
            )}
          </div>
        </div>
      ) : (
        zones.map((z, i) => (
          <ZoneBlock key={z.id} zone={z}>
            {i === 0 && (
              <div className="catalog__top">
                <h2>{things(items.length)} на&nbsp;любую погоду</h2>
                <nav aria-label="Погода в каталоге">
                  {zones.map((o) => <a key={o.id} className="btn btn--s btn--dark" href={`#${o.id}`}>{o.name}</a>)}
                </nav>
              </div>
            )}
          </ZoneBlock>
        ))
      )}
      <div className="bar">
        <div className="bar__in glass" role="group" aria-label="Что показать">
          <button type="button" aria-pressed={only} onClick={() => change(() => setOnly(!only))}><Icon name="sun" size={18} />По погоде</button>
          <span className="bar__line" aria-hidden />
          <button type="button" aria-pressed={!cat} onClick={() => change(() => setCat(null))}>Всё</button>
          {cats.map(([id, name]) => (
            <button key={id} type="button" aria-pressed={cat === id} onClick={(e) => { e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest' }); change(() => setCat(id)) }}>{name}</button>
          ))}
        </div>
      </div>
    </section>
  )
}
