import type { Cabin, CabinId } from './types.ts'
import { t } from '../lib/lang.ts'

const m2 = (n: number) => t(`${n} m²`, `${n} м²`)

export const CABINS: Cabin[] = [
  {
    id: 'interior', name: t('Interior Cabin', 'Внутренняя каюта'), image: 'cabin-interior', gallery: ['bath-gold', 'cabin-detail-linen'],
    line: t('No window, no draught, completely dark at night. The best value on board.', 'Без окна и сквозняков, ночью совсем темно. Самая выгодная цена на корабле.'),
    intro: t('Interior cabins are in the middle of the ship, where there is least movement. They have the same bed, bathroom and service as an ocean view cabin. If you plan to be in port or on deck all day, this is the sensible choice.', 'Внутренние каюты находятся посередине корабля, где меньше всего качает. Кровать, ванная и обслуживание те же, что в каюте с окном. Если вы весь день на берегу или на палубе, это разумный выбор.'),
    area: m2(17), balcony: null, guests: t('1 to 3', 'до 3'), beds: t('Queen bed or two singles, one fold-down berth', 'Большая кровать или две односпальные, одно откидное место'),
    amenities: [t('Rain shower', 'Тропический душ'), t('Hairdryer', 'Фен'), t('Minibar', 'Мини-бар'), t('Safe', 'Сейф'), t('Desk with USB-C and EU, UK and US sockets', 'Стол с USB-C и розетками ЕС, Великобритании и США'), t('43-inch television', 'Телевизор 43 дюйма')],
    included: [t('Daily housekeeping', 'Уборка каждый день'), t('Room service from 06:00 to 23:00', 'Еда в каюту с 06:00 до 23:00'), t('Bathrobes on request', 'Халаты по просьбе')],
    factor: 1, suits: t('Solo travellers, light sleepers and anyone who would rather spend the money ashore.', 'Для тех, кто едет один, чутко спит или хочет потратить больше на берегу.'),
  },
  {
    id: 'ocean-view', name: t('Ocean View Cabin', 'Каюта с окном'), image: 'cabin-ocean', gallery: ['cabin-ship-window', 'bath-marble', 'porthole'],
    line: t('A large fixed window and a wide bed facing the light.', 'Большое окно и широкая кровать, повёрнутая к свету.'),
    intro: t('The window does not open, but it is nearly two metres wide, and the bed is placed so you can see the horizon without getting up. Most of these cabins are on the lower decks forward, close to the waterline and very quiet.', 'Окно не открывается, зато его ширина почти два метра, а кровать стоит так, что горизонт видно лёжа. Большинство этих кают на нижних палубах ближе к носу, у самой воды, и в них очень тихо.'),
    area: m2(20), balcony: null, guests: t('1 to 3', 'до 3'), beds: t('Queen bed or two singles, one sofa bed', 'Большая кровать или две односпальные, один диван-кровать'),
    amenities: [t('Picture window with blackout curtain', 'Большое окно с плотной шторой'), t('Rain shower', 'Тропический душ'), t('Sofa', 'Диван'), t('Minibar', 'Мини-бар'), t('Safe', 'Сейф'), t('Espresso machine', 'Кофемашина'), t('43-inch television', 'Телевизор 43 дюйма')],
    included: [t('Daily housekeeping', 'Уборка каждый день'), t('Room service from 06:00 to 23:00', 'Еда в каюту с 06:00 до 23:00'), t('Bathrobes and slippers', 'Халаты и тапочки')],
    factor: 1.24, suits: t('Northern routes, where a balcony gets less use.', 'Для северных маршрутов, где балкон нужен реже.'),
  },
  {
    id: 'balcony', name: t('Balcony Suite', 'Люкс с балконом'), image: 'cabin-balcony', gallery: ['cabin-balcony-chairs', 'bath-grey', 'cabin-breakfast'],
    line: t('Sliding glass doors, two chairs outside and the sea below.', 'Раздвижные стеклянные двери, два кресла снаружи и море внизу.'),
    intro: t('Almost six out of ten cabins in the fleet are balcony suites. The balcony is deep enough for breakfast at a table, and the doors can stay open at night because the air conditioning switches itself off.', 'Почти шесть кают из десяти на наших кораблях это люксы с балконом. Балкон достаточно глубокий, чтобы завтракать за столом. Двери ночью можно не закрывать: кондиционер выключится сам.'),
    area: m2(26), balcony: m2(6), guests: t('1 to 4', 'до 4'), beds: t('King bed or two singles, one sofa bed, one fold-down berth', 'Кровать king-size или две односпальные, диван-кровать и одно откидное место'),
    amenities: [t('Private balcony with table and two chairs', 'Свой балкон со столом и двумя креслами'), t('Rain shower or bath', 'Тропический душ или ванна'), t('Sofa', 'Диван'), t('Espresso machine', 'Кофемашина'), t('Minibar, refilled daily', 'Мини-бар, пополняется каждый день'), t('Safe', 'Сейф'), t('50-inch television', 'Телевизор 50 дюймов')],
    included: [t('Breakfast on the balcony', 'Завтрак на балконе'), t('Daily housekeeping, twice', 'Уборка два раза в день'), t('24-hour room service', 'Еда в каюту круглые сутки'), t('Bathrobes and slippers', 'Халаты и тапочки')],
    factor: 1.62, suits: t('Warm routes, sea days and scenic sailing.', 'Для тёплых маршрутов, дней в море и проходов вдоль берега.'),
  },
  {
    id: 'premium', name: t('Premium Suite', 'Премиум-люкс'), image: 'cabin-premium', gallery: ['suite-loft', 'bath-tub', 'cabin-premium-2'],
    line: t('A separate sitting area, a bath and a balcony twice the usual length.', 'Отдельная гостиная зона, ванна и балкон вдвое длиннее обычного.'),
    intro: t('Premium suites are on the upper decks amidships. The sitting area can be closed off with a curtain, which is useful if one of you gets up early. The suite host looks after eight suites and can book restaurants, the spa and shore trips for you.', 'Премиум-люксы находятся на верхних палубах посередине корабля. Гостиную зону можно закрыть шторой, это удобно, если один из вас рано встаёт. Персональный помощник ведёт восемь люксов: он забронирует для вас рестораны, спа и экскурсии.'),
    area: m2(42), balcony: m2(12), guests: t('1 to 4', 'до 4'), beds: t('King bed, one double sofa bed', 'Кровать king-size, двуспальный диван-кровать'),
    amenities: [t('Balcony with dining table and two loungers', 'Балкон с обеденным столом и двумя шезлонгами'), t('Bath and separate shower', 'Ванна и отдельный душ'), t('Dressing area', 'Гардеробная'), t('Espresso machine', 'Кофемашина'), t('Minibar and spirits', 'Мини-бар и крепкие напитки'), t('Sound system', 'Аудиосистема'), t('55-inch television', 'Телевизор 55 дюймов')],
    included: [t('Priority boarding', 'Посадка без очереди'), t('Suite host', 'Персональный помощник'), t('Laundry, one bag every two days', 'Стирка: одна сумка раз в два дня'), t('Access to the thermal area of the spa', 'Вход в термальную зону спа'), t('All restaurants without supplement', 'Все рестораны без доплаты')],
    factor: 2.45, suits: t('Longer voyages and families of four.', 'Для долгих круизов и семей из четырёх человек.'),
  },
  {
    id: 'royal', name: t('Royal Suite', 'Королевский люкс'), image: 'suite-royal-living', gallery: ['suite-royal-bedroom', 'bath-wood', 'dining-window'],
    line: t('Two rooms at the stern, with the wake below and a whirlpool by the window.', 'Две комнаты на корме, внизу след корабля, у окна джакузи.'),
    intro: t('There are thirty-six Royal Suites in the fleet and none on Borealis. Each has a living room, a separate bedroom and a balcony across the stern or the corner of the ship. Dinner can be served in the suite from any restaurant menu.', 'На всех кораблях вместе тридцать шесть королевских люксов, на Borealis их нет. В каждом есть гостиная, отдельная спальня и балкон во всю корму или на углу корабля. Ужин подадут прямо в люкс, из меню любого ресторана.'),
    area: m2(84), balcony: m2(28), guests: t('1 to 5', 'до 5'), beds: t('King bed, one double sofa bed, one single', 'Кровать king-size, двуспальный диван-кровать, одна односпальная кровать'),
    amenities: [t('Living room with dining table for six', 'Гостиная с обеденным столом на шесть человек'), t('Bedroom with whirlpool bath', 'Спальня с джакузи'), t('Second bathroom', 'Вторая ванная комната'), t('Balcony with loungers and dining table', 'Балкон с шезлонгами и обеденным столом'), t('Pantry with espresso machine and wine fridge', 'Мини-кухня с кофемашиной и винным шкафом'), t('Two 65-inch televisions', 'Два телевизора по 65 дюймов')],
    included: [t('Private transfer to and from the ship', 'Личный трансфер на корабль и обратно'), t('Suite host', 'Персональный помощник'), t('Laundry and pressing', 'Стирка и глажка'), t('Unlimited thermal area of the spa', 'Термальная зона спа без ограничений'), t('All restaurants without supplement', 'Все рестораны без доплаты'), t('Drinks package', 'Пакет напитков'), t('Fast Wi-Fi', 'Быстрый Wi-Fi')],
    factor: 5.1, suits: t('Anniversaries, larger families and guests who prefer to stay in.', 'Для юбилеев, больших семей и тех, кто любит оставаться у себя.'),
  },
]

export const cabin = (id: CabinId | string): Cabin | undefined => CABINS.find((c) => c.id === id)
export const CABIN_ORDER: CabinId[] = ['interior', 'ocean-view', 'balcony', 'premium', 'royal']
