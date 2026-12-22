import { useState } from 'react'
import { Cut } from '../components/Cut'
import { Icon } from '../components/Icon'
import { bySlug, img, ONE, outfits } from '../data/catalog'
import { rub } from '../lib/format'
import { openItem } from '../lib/motion'
import { useStore } from '../lib/store'
import { deg } from '../lib/temp'

export function Outfit() {
  const add = useStore((s) => s.add)
  const setCartOpen = useStore((s) => s.setCartOpen)
  const [n, setN] = useState(1)
  const [hot, setHot] = useState<string | null>(null)
  const [sizes, setSizes] = useState<Record<string, string>>({})
  const look = outfits[n]
  const list = look.spots.map((o) => ({ ...o, item: bySlug(o.slug)! }))
  const sizeOf = (slug: string) => sizes[slug] ?? bySlug(slug)!.sizes[1] ?? ONE
  const sum = list.reduce((s, o) => s + o.item.price, 0)

  return (
    <section className="outfit" id="outfit" style={{ '--ground': look.bg } as React.CSSProperties}>
      <Cut set="outfit" />
      <div className="wrap outfit__in">
        <div className="outfit__pic">
          {outfits.map((o, i) => (
            <img key={o.id} data-on={i === n} src={`./img/${o.photo}.webp`} alt={i === n ? o.alt : ''} aria-hidden={i !== n} width={o.w} height={o.h} loading="lazy" decoding="async" />
          ))}
          {list.map((o) => (
            <button
              key={o.slug} className="spot" type="button" style={{ left: `${o.x}%`, top: `${o.y}%` }} data-hot={hot === o.slug}
              aria-label={`${o.item.name}, ${rub(o.item.price)}`}
              onPointerEnter={() => setHot(o.slug)} onPointerLeave={() => setHot(null)} onFocus={() => setHot(o.slug)} onBlur={() => setHot(null)}
              onClick={() => openItem(o.slug)}
            >
              <Icon name="plus" size={18} />
            </button>
          ))}
        </div>
        <div className="outfit__buy">
          <div className="seg" role="group" aria-label="Для какой погоды образ">
            {outfits.map((o, i) => <button key={o.id} type="button" aria-pressed={i === n} onClick={() => setN(i)}>{deg(o.t)}</button>)}
          </div>
          <h2>{look.title}</h2>
          <ul>
            {list.map(({ item }) => (
              <li key={item.slug} data-hot={hot === item.slug} onPointerEnter={() => setHot(item.slug)} onPointerLeave={() => setHot(null)}>
                <img src={img(item.slug, true)} alt="" width={560} height={700} loading="lazy" decoding="async" />
                <div>
                  <h3>{item.name}</h3>
                  <p>{rub(item.price)}</p>
                </div>
                <label>
                  <span className="sr">Размер: {item.name}</span>
                  <select value={sizeOf(item.slug)} onChange={(e) => setSizes({ ...sizes, [item.slug]: e.target.value })}>
                    {item.sizes.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </label>
              </li>
            ))}
          </ul>
          <button className="btn btn--main" type="button" onClick={() => { list.forEach(({ item }) => add(item.slug, sizeOf(item.slug))); setCartOpen(true) }}>
            Купить весь образ за&nbsp;{rub(sum)}
          </button>
        </div>
      </div>
    </section>
  )
}
