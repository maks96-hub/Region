import { useEffect, useRef } from 'react'
import { cartCount, useStore } from '../lib/store'
import { plural } from '../lib/format'
import { Icon } from './Icon'

const links = [
  ['#catalog', 'Каталог'],
  ['#map', 'Карта'],
  ['#layers', 'Слои'],
  ['#fabric', 'Ткани'],
  ['#outfit', 'Образы'],
  ['#service', 'Доставка'],
]

export function Nav() {
  const n = useStore((s) => cartCount(s.cart))
  const setCartOpen = useStore((s) => s.setCartOpen)
  const menu = useRef<HTMLDivElement>(null)
  const bag = useRef<HTMLButtonElement>(null)
  const prev = useRef(n)
  useEffect(() => {
    if (n > prev.current) bag.current?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.16)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.3,1.6,.5,1)' })
    prev.current = n
  }, [n])

  return (
    <header className="nav">
      <a className="nav__mark glass" href="#top" aria-label="REGION, наверх">REGION</a>
      <nav className="nav__links glass" aria-label="Разделы">
        {links.map(([h, t]) => <a key={h} href={h}>{t}</a>)}
      </nav>
      <div className="nav__end">
        <button className="round glass nav__burger" type="button" popoverTarget="menu" aria-label="Меню"><Icon name="menu" /></button>
        <button ref={bag} className="round glass nav__bag" type="button" aria-label={n ? `Корзина: ${n} ${plural(n, 'вещь', 'вещи', 'вещей')}` : 'Корзина пуста'} onClick={() => setCartOpen(true)}>
          <Icon name="bag" />
          {n > 0 && <span className="nav__n" aria-hidden>{n}</span>}
        </button>
      </div>
      <div id="menu" popover="auto" className="menu glass" ref={menu}>
        {links.map(([h, t]) => <a key={h} href={h} onClick={() => menu.current?.hidePopover()}>{t}</a>)}
      </div>
    </header>
  )
}
