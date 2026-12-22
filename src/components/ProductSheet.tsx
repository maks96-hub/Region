import { useEffect, useLayoutEffect, useState, type CSSProperties } from 'react'
import { bySlug, img, ONE } from '../data/catalog'
import { rub } from '../lib/format'
import { closeItem as close } from '../lib/motion'
import { useStore } from '../lib/store'
import { deg, T_MAX, T_MIN } from '../lib/temp'
import { Icon } from './Icon'

const at = (t: number) => (t - T_MIN) / (T_MAX - T_MIN)

export function ProductSheet() {
  const slug = useStore((s) => s.item)
  const setItem = useStore((s) => s.setItem)
  const add = useStore((s) => s.add)
  const setCartOpen = useStore((s) => s.setCartOpen)
  const temp = useStore((s) => s.temp)
  const [size, setSize] = useState<string | null>(null)
  const [ask, setAsk] = useState(false)
  const [ref, setRef] = useState<HTMLDialogElement | null>(null)
  const item = slug ? bySlug(slug) : undefined

  // showModal должен сработать сразу, иначе плавный переход фото не увидит окно
  useLayoutEffect(() => {
    if (item && ref && !ref.open) ref.showModal()
  }, [item, ref])
  useEffect(() => {
    setSize(item?.sizes[0] === ONE ? ONE : null)
    setAsk(false)
  }, [slug, item])

  if (!item) return null
  const buy = () => {
    if (!size) return setAsk(true)
    add(item.slug, size)
    setItem(null)
    setCartOpen(true)
  }

  return (
    <dialog ref={setRef} className="item" aria-labelledby="item-name" onCancel={(e) => { e.preventDefault(); close() }} onClick={(e) => e.target === ref && close()}>
      <div className="item__in">
        <div className="item__pic">
          <img src={img(item.slug)} alt={item.alt} width={1200} height={1500} style={{ viewTransitionName: 'pic' }} />
        </div>
        <div className="item__text">
          <h2 id="item-name">{item.name}</h2>
          <p className="item__price">{rub(item.price)}</p>
          <p>{item.note}</p>

          <div className="range" style={{ '--a': at(item.from), '--b': at(item.to), '--k': at(temp) } as CSSProperties}>
            <p>Удобно от&nbsp;{deg(item.from)} до&nbsp;{deg(item.to)}</p>
            <div className="range__bar" aria-hidden><i /><b /></div>
          </div>

          {item.sizes[0] === ONE ? <p>Один размер подходит всем.</p> : <fieldset className="sizes" data-ask={ask}>
            <legend>{ask ? 'Сначала выберите размер' : 'Размер'}</legend>
            {item.sizes.map((s) => (
              <label key={s}>
                <input type="radio" name="size" value={s} checked={size === s} onChange={() => { setSize(s); setAsk(false) }} />
                <span>{s}</span>
              </label>
            ))}
          </fieldset>}

          <button className="btn btn--main" type="button" onClick={buy}>Добавить в корзину</button>
          <p className="item__fabric">{item.fabric}</p>
        </div>
        <button className="round item__close" type="button" aria-label="Закрыть" onClick={close}><Icon name="close" size={20} /></button>
      </div>
    </dialog>
  )
}
