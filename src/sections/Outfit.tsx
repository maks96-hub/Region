import { useState } from 'react'
import { Icon } from '../components/Icon'
import { bySlug, img, outfit } from '../data/catalog'
import { rub } from '../lib/format'
import { openItem } from '../lib/motion'
import { useStore } from '../lib/store'

export function Outfit() {
  const add = useStore((s) => s.add)
  const setCartOpen = useStore((s) => s.setCartOpen)
  const [hot, setHot] = useState<string | null>(null)
  const list = outfit.map((o) => ({ ...o, item: bySlug(o.slug)! }))
  const [sizes, setSizes] = useState<Record<string, string>>(() => Object.fromEntries(list.map(({ item }) => [item.slug, item.sizes[1]])))
  const sum = list.reduce((s, o) => s + o.item.price, 0)

  return (
    <section className="outfit" id="outfit">
      <div className="wrap outfit__in">
        <div className="outfit__pic">
          <img src="./img/obraz.webp" alt="Девушка в оливковой куртке, белой футболке, светлых джинсах и чёрной шапке" width={1400} height={2100} loading="lazy" decoding="async" />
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
          <h2>Образ для прохладного вечера</h2>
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
                  <select value={sizes[item.slug]} onChange={(e) => setSizes({ ...sizes, [item.slug]: e.target.value })}>
                    {item.sizes.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </label>
              </li>
            ))}
          </ul>
          <button className="btn btn--main" type="button" onClick={() => { list.forEach(({ item }) => add(item.slug, sizes[item.slug])); setCartOpen(true) }}>
            Купить весь образ за&nbsp;{rub(sum)}
          </button>
        </div>
      </div>
    </section>
  )
}
