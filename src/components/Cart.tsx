import { useState, type FormEvent } from 'react'
import { bySlug, img, ONE } from '../data/catalog'
import { rub } from '../lib/format'
import { cartSum, useStore } from '../lib/store'
import { Icon } from './Icon'
import { Sheet } from './Sheet'

type Step = 'cart' | 'form' | 'done'

export function Cart() {
  const { cart, setQty, clear, cartOpen, setCartOpen } = useStore()
  const [step, setStep] = useState<Step>('cart')
  const [err, setErr] = useState<Record<string, string>>({})
  const sum = cartSum(cart)

  const close = () => {
    setCartOpen(false)
    setTimeout(() => setStep('cart'), 400)
  }
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const d = new FormData(form)
    const bad: Record<string, string> = {}
    if (String(d.get('name')).trim().length < 2) bad.name = 'Напишите имя'
    if (String(d.get('phone')).replace(/\D/g, '').length < 9) bad.phone = 'Проверьте номер: не хватает цифр'
    if (String(d.get('address')).trim().length < 6) bad.address = 'Напишите город, улицу и дом'
    setErr(bad)
    const first = Object.keys(bad)[0]
    if (first) return (form.elements.namedItem(first) as HTMLElement).focus()
    // Здесь подключается настоящая оплата или отправка заказа. Сейчас данные никуда не уходят.
    clear()
    setStep('done')
  }

  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className="field">
      <label htmlFor={`f-${name}`}>{label}</label>
      <input id={`f-${name}`} name={name} aria-invalid={!!err[name]} aria-describedby={err[name] ? `e-${name}` : undefined} {...props} />
      {err[name] && <p id={`e-${name}`} className="field__err">{err[name]}</p>}
    </div>
  )

  return (
    <Sheet open={cartOpen} onClose={close} label="Корзина" className="cart">
      <div className="cart__in">
        <header>
          <h2>{step === 'cart' ? 'Корзина' : step === 'form' ? 'Куда привезти' : 'Готово'}</h2>
          <button className="round" type="button" aria-label="Закрыть корзину" onClick={close}><Icon name="close" size={20} /></button>
        </header>

        {step === 'cart' && (cart.length === 0 ? (
          <div className="cart__empty">
            <p>Пока пусто. Начните с погоды: выберите градусы, и каталог покажет подходящее.</p>
            <a className="btn btn--soft" href="#catalog" onClick={close}>Открыть каталог</a>
          </div>
        ) : (
          <>
            <ul className="cart__list">
              {cart.map((l) => {
                const i = bySlug(l.slug)!
                return (
                  <li key={l.slug + l.size}>
                    <img src={img(l.slug, true)} alt="" width={560} height={700} />
                    <div>
                      <h3>{i.name}</h3>
                      <p>{l.size === ONE ? ONE : `Размер ${l.size}`}</p>
                      <div className="qty">
                        <button type="button" aria-label={l.qty === 1 ? `Убрать: ${i.name}` : `Меньше: ${i.name}`} onClick={() => setQty(l.slug, l.size, l.qty - 1)}><Icon name="minus" size={16} /></button>
                        <span aria-live="polite">{l.qty}</span>
                        <button type="button" aria-label={`Больше: ${i.name}`} onClick={() => setQty(l.slug, l.size, l.qty + 1)}><Icon name="plus" size={16} /></button>
                      </div>
                    </div>
                    <p className="cart__price">{rub(i.price * l.qty)}</p>
                  </li>
                )
              })}
            </ul>
            <footer>
              <p className="cart__sum"><span>Итого</span><span>{rub(sum)}</span></p>
              <button className="btn btn--main" type="button" onClick={() => setStep('form')}>Оформить заказ</button>
            </footer>
          </>
        ))}

        {step === 'form' && (
          <form className="cart__form" noValidate onSubmit={submit}>
            {field('name', 'Имя', { autoComplete: 'name', autoFocus: true })}
            {field('phone', 'Телефон', { type: 'tel', autoComplete: 'tel', inputMode: 'tel' })}
            {field('address', 'Адрес', { autoComplete: 'street-address' })}
            <footer>
              <p className="cart__sum"><span>К оплате</span><span>{rub(sum)}</span></p>
              <button className="btn btn--main" type="submit">Отправить заказ</button>
              <button className="btn btn--soft" type="button" onClick={() => setStep('cart')}>Вернуться к вещам</button>
            </footer>
          </form>
        )}

        {step === 'done' && (
          <div className="cart__empty">
            <p>Так выглядит конец покупки. Это портфолио-проект, поэтому заказ не отправлен, а введённые данные не сохранены.</p>
            <button className="btn btn--main" type="button" onClick={close}>Закрыть</button>
          </div>
        )}
      </div>
    </Sheet>
  )
}
