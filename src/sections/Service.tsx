import { zoneAt } from '../data/catalog'
import { useStore } from '../lib/store'
import { thickness } from '../lib/temp'

const qa = [
  { q: 'Сколько ждать заказ?', a: 'По городу везём на следующий день, в регионы от двух до шести дней. Точную дату покажем при оформлении.' },
  { q: 'Можно примерить дома?', a: 'Да. Курьер подождёт 20 минут, лишнее отдадите ему сразу. Платите только за то, что оставили.' },
  { q: 'Как вернуть вещь?', a: 'В течение 14 дней, если бирка на месте. Деньги вернутся на ту же карту.' },
  { q: 'Ошибусь с температурой?', a: 'Диапазон на карточке рассчитан на спокойный шаг и одну вещь под низ. Мёрзнете сильнее других? Прибавьте пять градусов запаса.' },
]

export function Service() {
  // под вопросами та погода, которую выбрал посетитель
  const zone = useStore((s) => zoneAt(s.temp))
  return (
    <section className="service" id="service" data-scene={zone.scene} data-dark={zone.dark}>
      <div className="wrap service__in">
        <h2>Доставка, примерка, возврат</h2>
        <div className="faq">
          {qa.map(({ q, a }, i) => (
            <details key={q} name="faq" open={i === 0}>
              <summary>{q}<span className="faq__x" aria-hidden /></summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Footer() {
  const temp = useStore((s) => s.temp)
  const { wght, wdth } = thickness(temp)
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot__row">
          <p className="foot__say">Проект для портфолио. Магазина не существует, заказы никуда не отправляются.</p>
          <nav aria-label="Внизу страницы">
            <a href="#catalog">Каталог</a>
            <a href="#map">Карта</a>
            <a href="#layers">Слои</a>
            <a href="#fabric">Ткани</a>
            <a href="#outfit">Образы</a>
            <a href="#service">Доставка</a>
          </nav>
          <p className="foot__credit">Фотографии: <a href="https://unsplash.com" rel="noreferrer" target="_blank">Unsplash</a></p>
        </div>
        <p className="foot__mark" aria-hidden style={{ fontVariationSettings: `"wght" ${wght}, "wdth" ${wdth}` }}>REGION</p>
      </div>
    </footer>
  )
}
