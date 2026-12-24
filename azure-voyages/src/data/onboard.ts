import { t } from '../lib/lang.ts'

export interface OnboardArea {
  id: string
  name: string
  image: string
  images: string[]
  line: string
  text: string
  details: { label: string; value: string }[]
  included: string
}

export const ONBOARD: OnboardArea[] = [
  {
    id: 'dining', name: t('Fine Dining', 'Рестораны'), image: 'dining-window', images: ['dining-plate', 'dining-wine', 'dining-couple'],
    line: t('Three to six restaurants per ship, and no fixed seating in any of them.', 'От трёх до шести ресторанов на корабле, и ни в одном нет закреплённых мест.'),
    text: t('The Long Room is the main dining room on every ship. Its menu changes daily and follows the coast outside: anchovies in Liguria, cod in Lofoten, poisson cru in Tahiti. The smaller restaurants take reservations from sixty days before you sail, and a third of the tables are kept for the same evening.', 'The Long Room, главный ресторан, есть на каждом корабле. Меню каждый день новое и меняется вместе с берегом: анчоусы в Лигурии, треска на Лофотенах, пуассон-крю на Таити. В небольших ресторанах стол можно забронировать за шестьдесят дней до отправления, а треть столов мы оставляем для брони в тот же вечер.'),
    details: [{ label: t('Dinner', 'Ужин'), value: t('18:00 to 21:30', 'С 18:00 до 21:30') }, { label: t('Dress', 'Одежда'), value: t('Smart casual, two formal evenings on voyages of ten nights or more', 'Свободный городской стиль, в круизах от десяти ночей два парадных вечера') }, { label: t('Special diets', 'Особое питание'), value: t('Tell us 30 days ahead', 'Сообщите за 30 дней') }],
    included: t('All restaurants except Ember on Aurelia (€35). Wine is charged by the glass or bottle.', 'Все рестораны, кроме Ember на Aurelia (35 €). Вино оплачивается бокалами или бутылками.'),
  },
  {
    id: 'suites', name: t('Ocean Suites', 'Каюты и люксы'), image: 'suite-royal-living', images: ['cabin-balcony-chairs', 'suite-royal-bedroom', 'bath-tub'],
    line: t('Eight out of ten cabins have a window or a balcony. On Solenne, all of them do.', 'В восьми каютах из десяти есть окно или балкон. На Solenne в каждой.'),
    text: t('Cabins are cleaned while you are at breakfast and again during dinner. Beds can be made up as one or two, the desks have European, British and American sockets, and the bathroom heating is controlled separately. If you travel with friends, ask for connecting cabins when you book.', 'Каюту убирают, пока вы завтракаете, и ещё раз во время ужина. Кровать можно сделать одной большой или двумя отдельными, у стола есть европейские, британские и американские розетки, а тепло в ванной регулируется отдельно. Если едете с друзьями, попросите при бронировании каюты с общей дверью.'),
    details: [{ label: t('Sizes', 'Площадь'), value: t('17 to 84 m²', 'От 17 до 84 м²') }, { label: t('Room service', 'Еда в каюту'), value: t('06:00 to 23:00, all night in suites', 'С 06:00 до 23:00, в люксах всю ночь') }, { label: t('Check-in', 'Заселение'), value: t('Cabins ready from 14:00', 'Каюты готовы с 14:00') }],
    included: t('Housekeeping twice a day, bathrobes, Wi-Fi for messages and mail.', 'Уборка два раза в день, халаты, Wi-Fi для сообщений и почты.'),
  },
  {
    id: 'spa', name: t('Wellness & Spa', 'Спа и сауна'), image: 'spa-pool', images: ['sauna', 'spa-face', 'spa-bath'],
    line: t('Indoor pool, sauna with a sea window, and treatment rooms open until nine.', 'Крытый бассейн, сауна с окном на море и процедуры до девяти вечера.'),
    text: t('The spa is forward on the upper decks, above the bridge on Aurelia and Thalassa. The thermal area has a Finnish sauna, a steam room and heated stone beds facing the sea. On port days it is almost empty, and treatments cost a fifth less between ten and four.', 'Спа находится ближе к носу на верхних палубах, на Aurelia и Thalassa прямо над мостиком. В термальной зоне финская сауна, паровая и тёплые каменные лежанки лицом к морю. Когда корабль в порту, здесь почти никого нет, а процедуры с десяти до четырёх стоят на пятую часть дешевле.'),
    details: [{ label: t('Open', 'Открыто'), value: t('07:00 to 21:00', 'С 07:00 до 21:00') }, { label: t('Thermal area', 'Термальная зона'), value: t('€29 a day, €120 for the voyage', '29 € в день, 120 € за круиз') }, { label: t('Massage', 'Массаж'), value: t('From €95 for 50 minutes', 'От 95 € за 50 минут') }],
    included: t('Indoor pool, changing rooms and towels. The thermal area is free for Premium and Royal Suites.', 'Крытый бассейн, раздевалки и полотенца. Для премиум- и королевских люксов термальная зона бесплатна.'),
  },
  {
    id: 'entertainment', name: t('Entertainment', 'Театр и музыка'), image: 'theatre-hall', images: ['theatre-dance', 'theatre-stage', 'theatre-lights'],
    line: t('Theatre, live music and lectures. The programme is printed the evening before.', 'Театр, живая музыка и лекции. Программу печатают накануне вечером.'),
    text: t('There is a performance every evening and two on sea days, from string quartets to contemporary dance. Speakers join for a week at a time and stay for questions afterwards. If you would rather have a drink and a view, the Observatory has a pianist from five o’clock.', 'Представление идёт каждый вечер, а в дни без порта их два: от струнного квартета до современного танца. Лекторы проводят на борту неделю и после лекции остаются отвечать на вопросы. Если хочется просто посидеть с бокалом и видом на море, с пяти часов в Observatory Lounge играет пианист.'),
    details: [{ label: t('Theatre', 'Театр'), value: t('19:30 and 21:45', '19:30 и 21:45') }, { label: t('Live music', 'Живая музыка'), value: t('From 17:00 to midnight', 'С 17:00 до полуночи') }, { label: t('Lectures', 'Лекции'), value: t('Sea days at 10:30 and 15:00', 'В дни без порта в 10:30 и 15:00') }],
    included: t('All performances, concerts, films and lectures.', 'Все представления, концерты, фильмы и лекции.'),
  },
  {
    id: 'sports', name: t('Sports & Fitness', 'Спорт'), image: 'gym-window', images: ['gym-room', 'deck-run', 'paddle'],
    line: t('A gym with a view, a promenade for running and kayaks at the stern.', 'Зал с видом на море, палуба для бега и каяки на корме.'),
    text: t('The gym opens at six and is busiest around eight. The promenade deck is open all day for walking, with an hour reserved for runners before breakfast. On Solenne and Halcyon, kayaks and paddleboards go into the water whenever the ship is at anchor and the sea is flat.', 'Зал открывается в шесть, больше всего людей около восьми. По прогулочной палубе можно ходить весь день, а час перед завтраком отведён бегунам. На Solenne и Halcyon каяки и сапборды спускают на воду каждый раз, когда корабль стоит на якоре и море спокойно.'),
    details: [{ label: t('Gym', 'Тренажёрный зал'), value: t('06:00 to 22:00', 'С 06:00 до 22:00') }, { label: t('Runners’ hour', 'Час для бега'), value: t('06:30 to 07:30', 'С 06:30 до 07:30') }, { label: t('Personal training', 'Личный тренер'), value: t('€60 an hour', '60 € в час') }],
    included: t('Gym, group classes, sports court and water sports equipment.', 'Зал, групповые занятия, спортивная площадка и всё для водного спорта.'),
  },
  {
    id: 'family', name: t('Family Activities', 'С детьми'), image: 'family-pool', images: ['family-craft', 'family-float', 'puerto-plata'],
    line: t('Supervised clubs for three age groups on Aurelia and Thalassa.', 'На Aurelia и Thalassa работают детские клубы для трёх возрастов.'),
    text: t('The clubs are run by trained staff and are open on sea days and port days, so parents can go ashore for a morning. Children eat with the club or with you. Halcyon, Solenne and Borealis have no clubs, and we say so when you book with children on those ships.', 'В клубах работают обученные воспитатели, открыты они и в море, и в порту, так что родители могут сойти на берег на полдня. Дети едят вместе с клубом или с вами. На Halcyon, Solenne и Borealis клубов нет, и мы предупреждаем об этом, когда вы бронируете с детьми.'),
    details: [{ label: t('Age groups', 'Возраст'), value: t('3 to 6, 7 to 11, 12 to 17', 'От 3 до 6, от 7 до 11, от 12 до 17 лет') }, { label: t('Clubs', 'Клубы'), value: t('09:00 to 12:30, 14:00 to 17:30, 19:00 to 22:30', 'С 09:00 до 12:30, с 14:00 до 17:30, с 19:00 до 22:30') }, { label: t('Babysitting', 'Няня'), value: t('€18 an hour from 19:00', '18 € в час, с 19:00') }],
    included: t('Clubs, children’s menus and cots.', 'Клубы, детское меню и кроватки.'),
  },
]
