import { useState } from 'react'
import { img, type Item } from '../data/catalog'
import { rub } from '../lib/format'
import { openItem } from '../lib/motion'
import { useStore } from '../lib/store'
import { deg } from '../lib/temp'
import { Icon } from './Icon'

export function ProductCard({ item }: { item: Item }) {
  const add = useStore((s) => s.add)
  const [pick, setPick] = useState(false)
  const [done, setDone] = useState(false)

  const put = (size: string) => {
    add(item.slug, size)
    setPick(false)
    setDone(true)
    setTimeout(() => setDone(false), 1600)
  }

  return (
    <article className="card" data-slug={item.slug}>
      <div className="card__pic" onPointerLeave={(e) => e.pointerType === 'mouse' && setPick(false)}>
        <a
          href={`#item-${item.slug}`}
          aria-label={`${item.name}, ${rub(item.price)}`}
          onClick={(e) => {
            e.preventDefault()
            openItem(item.slug, e.currentTarget.querySelector('img'))
          }}
        >
          <img src={img(item.slug, true)} alt={item.alt} width={560} height={700} loading="lazy" decoding="async" />
        </a>
        {pick ? (
          <div className="card__sizes glass" role="group" aria-label={`Размер: ${item.name}`}>
            {item.sizes.map((s, i) => (
              <button key={s} type="button" autoFocus={i === 0} onClick={() => put(s)} onKeyDown={(e) => e.key === 'Escape' && setPick(false)}>{s}</button>
            ))}
          </div>
        ) : (
          <button className={`round glass card__add${done ? ' is-done' : ''}`} type="button" aria-label={done ? 'Добавлено в корзину' : `Выбрать размер: ${item.name}`} onClick={() => setPick(true)}>
            <Icon name={done ? 'check' : 'plus'} size={20} />
          </button>
        )}
      </div>
      <h3>{item.name}</h3>
      <p>{rub(item.price)}</p>
      <p className="card__t">{deg(item.from)} … {deg(item.to)}</p>
    </article>
  )
}
