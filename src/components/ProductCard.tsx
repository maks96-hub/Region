import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { img, ONE, type Item } from '../data/catalog'
import { rub } from '../lib/format'
import { openItem } from '../lib/motion'
import { useStore } from '../lib/store'
import { deg } from '../lib/temp'
import { Icon } from './Icon'

const TILT = 7 // наибольший наклон карточки, градусы

/** какой ширины фото на экране, чтобы браузер выбрал подходящий файл */
const WIDTHS = {
  one: ['(max-width: 700px) 94vw, 48vw', '(max-width: 700px) 46vw, (max-width: 1080px) 31vw, 330px', '(max-width: 700px) 31vw, 220px'],
  big: ['(max-width: 700px) 94vw, 48vw', '(max-width: 700px) 94vw, 48vw', '(max-width: 700px) 62vw, 450px'],
}

/** Карточка наклоняется за мышью в 3D, по снимку скользит блик */
const tilt = (e: PointerEvent<HTMLElement>) => {
  if (e.pointerType !== 'mouse') return
  const el = e.currentTarget
  const b = el.getBoundingClientRect()
  const x = (e.clientX - b.left) / b.width - 0.5
  const y = (e.clientY - b.top) / b.height - 0.5
  el.style.rotate = `${(-y).toFixed(3)} ${x.toFixed(3)} 0 ${(Math.hypot(x, y) * 2 * TILT).toFixed(2)}deg`
  el.style.setProperty('--mx', `${((x + 0.5) * 100).toFixed(1)}%`)
  el.style.setProperty('--my', `${((y + 0.5) * 100).toFixed(1)}%`)
}

export function ProductCard({ item, big }: { item: Item; big?: boolean }) {
  const add = useStore((s) => s.add)
  const [pick, setPick] = useState(false)
  const [done, setDone] = useState(false)
  const one = item.sizes[0] === ONE
  const dens = useStore((s) => s.dens)
  const sizes = useRef<HTMLDivElement>(null)
  // фокус на первый размер без прокрутки: карточка остаётся под указателем
  useEffect(() => {
    if (pick) sizes.current?.querySelector('button')?.focus({ preventScroll: true })
  }, [pick])

  const put = (size: string) => {
    add(item.slug, size)
    setPick(false)
    setDone(true)
    setTimeout(() => setDone(false), 1600)
  }
  const leave = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return
    e.currentTarget.style.rotate = ''
    setPick(false)
  }

  return (
    <article className={`card${big ? ' card--big' : ''}`} data-slug={item.slug}>
      <div className="card__pic" onPointerMove={tilt} onPointerLeave={leave}>
        <a
          href={`#item-${item.slug}`}
          aria-label={`${item.name}, ${rub(item.price)}`}
          onClick={(e) => {
            e.preventDefault()
            openItem(item.slug, e.currentTarget.querySelector('img'))
          }}
        >
          <img
            src={img(item.slug, true)} srcSet={`${img(item.slug, true)} 560w, ${img(item.slug)} 1200w`}
            sizes={WIDTHS[big ? 'big' : 'one'][dens]}
            alt={item.alt} width={560} height={700} loading="lazy" decoding="async"
          />
        </a>
        {pick ? (
          <div className="card__sizes glass" ref={sizes} data-n={item.sizes.length} role="group" aria-label={`Размер: ${item.name}`}>
            {item.sizes.map((s) => (
              <button key={s} type="button" onClick={() => put(s)} onKeyDown={(e) => e.key === 'Escape' && setPick(false)}>{s}</button>
            ))}
          </div>
        ) : (
          <button
            className={`round glass card__add${done ? ' is-done' : ''}`} type="button"
            aria-label={done ? 'Добавлено в корзину' : one ? `В корзину: ${item.name}` : `Выбрать размер: ${item.name}`}
            onClick={() => (one ? put(ONE) : setPick(true))}
          >
            <Icon name={done ? 'check' : 'plus'} size={20} />
          </button>
        )}
      </div>
      <h3>{item.name}</h3>
      <p className="card__row"><span>{rub(item.price)}</span><span>{deg(item.from)}…{deg(item.to)}</span></p>
    </article>
  )
}
