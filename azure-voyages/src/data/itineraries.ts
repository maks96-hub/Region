import type { Itinerary, Stop } from './types.ts'
import { t } from '../lib/lang.ts'

const sea = (note = t('At sea', 'В море')): Stop => ({ port: null, note })
const at = (port: string, arrive?: string, depart?: string, note?: string): Stop => ({ port, arrive, depart, note })

/** Brunsbüttel to Kiel. The map draws this leg through the canal instead of around Skagen. */
const KIEL_CANAL: [number, number][] = [[9.5, 53.72], [9.16, 53.89], [9.3, 54.05], [9.4, 54.2], [9.67, 54.3], [9.95, 54.36], [10.15, 54.38], [10.25, 54.5]]

export const ITINERARIES: Itinerary[] = [
  {
    slug: 'western-mediterranean', name: t('Western Mediterranean from Barcelona', 'Запад Средиземного моря из Барселоны'), destination: 'mediterranean', ship: 'aurelia',
    summary: t('Seven nights from Barcelona, with stops in Marseille, Genoa, Rome, Naples and Palma.', 'Семь ночей из Барселоны с заходами в Марсель, Геную, Рим, Неаполь и Пальму.'),
    detail: t('A port almost every day and one day at sea in the middle of the week. Most guests on this route are visiting the Mediterranean by ship for the first time, and it is also the easiest one to join with children: Barcelona has direct flights from most of Europe, and the crossings are short.', 'Порт почти каждый день и один день в море посередине недели. Этот маршрут чаще всего выбирают для первого круиза по Средиземному морю. С детьми он тоже самый удобный: в Барселону летают прямые рейсы из большинства городов Европы, а переходы между портами короткие.'),
    image: 'naples', gallery: ['sagrada', 'barcelona', 'palma'], basePrice: 1190,
    days: [at('barcelona', undefined, '18:00', t('Boarding from 12:30', 'Посадка с 12:30')), at('marseille', '08:00', '18:00'), at('genoa', '08:00', '18:00'), at('civitavecchia', '07:00', '19:30'), at('naples', '07:00', '18:30'), sea(), at('palma', '08:00', '18:00'), at('barcelona', '07:00', undefined, t('Leave the ship by 09:30', 'Сойти с корабля нужно до 09:30'))],
    goodToKnow: [t('Civitavecchia is an hour from Rome by train. The stop is twelve hours long for that reason.', 'От Чивитавеккьи до Рима час на поезде. Поэтому стоянка здесь длится двенадцать часов.'), t('A third or fourth guest in the same cabin pays 60% of the fare.', 'Третий и четвёртый гость в той же каюте платят 60% цены.'), t('The July and August departures usually sell their balcony suites first.', 'В июле и августе первыми обычно раскупают люксы с балконом.')],
  },
  {
    slug: 'sicily-and-malta', name: t('Sicily, Malta and the Tyrrhenian coast', 'Сицилия, Мальта и Тирренское море'), destination: 'mediterranean', ship: 'aurelia',
    summary: t('Ten nights from Barcelona to Naples, Taormina and Valletta, returning by way of Rome, the Cinque Terre and Marseille.', 'Десять ночей из Барселоны в Неаполь, Таормину и Валлетту, обратно через Рим, Чинкве-Терре и Марсель.'),
    detail: t('The longer of the two Barcelona routes goes south before it turns for home. The two sea days fall on either side of Sicily and Malta, so the busy ports are never more than three in a row.', 'Более длинный из двух маршрутов из Барселоны: сначала на юг, потом домой. Два дня в море стоят до и после Сицилии и Мальты, поэтому подряд никогда не бывает больше трёх больших портов.'),
    image: 'taormina', gallery: ['valletta', 'cinque-terre-night', 'rome'], basePrice: 1690,
    days: [at('barcelona', undefined, '18:00', t('Boarding from 12:30', 'Посадка с 12:30')), sea(), at('naples', '08:00', '19:00'), at('taormina', '09:00', '19:00'), at('valletta', '08:00', '18:00'), sea(), at('civitavecchia', '07:00', '19:00'), at('la-spezia', '08:00', '19:00'), at('marseille', '09:00', '17:00'), at('palma', '09:00', '19:00'), at('barcelona', '07:00', undefined, t('Leave the ship by 09:30', 'Сойти с корабля нужно до 09:30'))],
    goodToKnow: [t('Taormina is a tender port. In strong wind the ship calls at Messina instead.', 'В Таормине на берег везут катера. При сильном ветре корабль вместо неё заходит в Мессину.'), t('Two formal evenings, both on sea days.', 'Два вечера в парадной одежде, оба в дни без порта.'), t('Can be combined with the seven-night route without changing cabin.', 'Можно соединить с маршрутом на семь ночей и остаться в той же каюте.')],
  },
  {
    slug: 'adriatic-and-ionian', name: t('Adriatic and Ionian from Trieste', 'Адриатика и Ионическое море из Триеста'), destination: 'mediterranean', ship: 'thalassa',
    summary: t('Ten nights from Trieste through the Dalmatian islands to Kotor, Corfu and Malta, with overnight stays in Valletta and Dubrovnik.', 'Десять ночей из Триеста вдоль островов Далмации в Котор, на Корфу и Мальту, с ночёвками в Валлетте и Дубровнике.'),
    detail: t('Thalassa is short enough to turn directly in front of the old town of Kotor, at the end of the bay. Two overnight stays leave time for dinner ashore in Valletta and for the walls of Dubrovnik before the day visitors arrive.', 'Корабль достаточно короткий, чтобы развернуться прямо перед старым городом Котора в конце залива. Две ночные стоянки оставляют время на ужин в Валлетте и на стены Дубровника до приезда дневных туристов.'),
    image: 'dubrovnik', gallery: ['kotor', 'hvar', 'corfu'], basePrice: 1840,
    days: [at('trieste', undefined, '18:00', t('Boarding from 13:00', 'Посадка с 13:00')), at('hvar', '10:00', '20:00'), at('kotor', '08:00', '17:00'), at('corfu', '09:00', '19:00'), at('valletta', '15:00', undefined, t('Overnight in port', 'Ночь в порту')), at('valletta', undefined, '16:00'), sea(), at('dubrovnik', '09:00', undefined, t('Overnight in port', 'Ночь в порту')), at('dubrovnik', undefined, '15:00'), sea(t('At sea, northbound along the Croatian coast', 'В море, на север вдоль берегов Хорватии')), at('trieste', '07:00', undefined, t('Leave the ship by 09:30', 'Сойти с корабля нужно до 09:30'))],
    goodToKnow: [t('The sail into Kotor starts at about 06:30. Coffee is served on the open deck forward.', 'Вход в залив Котора начинается около 06:30. На носовой палубе в это время подают кофе.'), t('Venice is two hours from Trieste by train, and we can arrange a hotel before the voyage.', 'От Триеста до Венеции два часа на поезде. Мы можем забронировать отель перед круизом.'), t('Hvar and Kotor are tender ports.', 'В Хваре и Которе на берег везут катера.')],
  },
  {
    slug: 'cyclades-and-ephesus', name: t('Cyclades, Rhodes and Ephesus', 'Киклады, Родос и Эфес'), destination: 'greek-islands', ship: 'solenne',
    summary: t('Seven nights from Athens to Mykonos, Santorini, Rhodes, Bodrum and Ephesus, with late departures.', 'Семь ночей из Афин на Миконос, Санторини, Родос, в Бодрум и Эфес, с поздними отходами из портов.'),
    detail: t('No sea days and long stays. Solenne leaves Mykonos at eleven at night and Santorini after sunset, when most other ships have already gone. Rhodes is an overnight stop.', 'Ни одного дня без порта и длинные стоянки. Solenne уходит с Миконоса в одиннадцать вечера, а с Санторини после заката, когда большинства других кораблей уже нет. На Родосе корабль остаётся на ночь.'),
    image: 'santorini', gallery: ['mykonos', 'rhodes', 'santorini-terrace'], basePrice: 2380,
    days: [at('piraeus', undefined, '19:00', t('Boarding from 13:00', 'Посадка с 13:00')), at('mykonos', '08:00', '23:00'), at('santorini', '08:00', '21:30'), at('rhodes', '12:00', undefined, t('Overnight in port', 'Ночь в порту')), at('rhodes', undefined, '18:00'), at('bodrum', '08:00', '22:00'), at('kusadasi', '08:00', '18:00'), at('piraeus', '06:30', undefined, t('Leave the ship by 09:00', 'Сойти с корабля нужно до 09:00'))],
    goodToKnow: [t('Santorini and Mykonos can be windy in July and August. The order of ports may change to suit.', 'В июле и августе на Санторини и Миконосе бывает ветрено. Порядок портов может измениться.'), t('The Ephesus visit is included in the fare on this route.', 'Экскурсия в Эфес на этом маршруте входит в цену.'), t('Solenne has no interior cabins. If you stay ashore for dinner, the last tender leaves thirty minutes before the ship.', 'На Solenne нет внутренних кают. Если остаётесь ужинать на берегу, последний катер уходит за тридцать минут до отхода корабля.')],
  },
  {
    slug: 'athens-and-istanbul', name: t('Athens, Istanbul and the Aegean', 'Афины, Стамбул и Эгейское море'), destination: 'greek-islands', ship: 'solenne',
    summary: t('Nine nights from Athens by way of Santorini, Rhodes and Ephesus, with two days in Istanbul.', 'Девять ночей из Афин через Санторини, Родос и Эфес, два дня в Стамбуле.'),
    detail: t('The passage through the Dardanelles takes most of a morning, and the ship arrives in Istanbul from the Sea of Marmara with the old city on the port side. You have the afternoon, the evening and the whole of the next day before departure.', 'Проход через Дарданеллы занимает почти всё утро. К Стамбулу корабль подходит со стороны Мраморного моря, старый город остаётся по левому борту. У вас есть полдня, вечер и весь следующий день до отхода.'),
    image: 'istanbul', gallery: ['santorini-terrace', 'ephesus', 'mykonos'], basePrice: 2790,
    days: [at('piraeus', undefined, '19:00', t('Boarding from 13:00', 'Посадка с 13:00')), at('santorini', '08:00', '20:00'), at('rhodes', '09:00', '19:00'), at('kusadasi', '08:00', '18:00'), sea(t('At sea and through the Dardanelles', 'В море, проход через Дарданеллы')), at('istanbul', '08:00', undefined, t('Overnight in port', 'Ночь в порту')), at('istanbul', undefined, '18:00'), sea(), at('mykonos', '08:00', '20:00'), at('piraeus', '06:30', undefined, t('Leave the ship by 09:00', 'Сойти с корабля нужно до 09:00'))],
    goodToKnow: [t('Some nationalities need a visa for Türkiye. Check before you travel.', 'Гражданам некоторых стран нужна виза в Турцию. Проверьте это до поездки.'), t('The two sea days have talks on Troy and on Byzantine Istanbul.', 'В два дня без порта проходят лекции о Трое и о византийском Стамбуле.'), t('There are no interior cabins on this route.', 'Внутренних кают на этом маршруте нет.')],
  },
  {
    slug: 'riviera-and-corsica', name: t('Riviera, Corsica and Liguria', 'Ривьера, Корсика и Лигурия'), destination: 'french-riviera', ship: 'solenne',
    summary: t('Seven nights from Nice to Ajaccio, Rome, the Cinque Terre, Portofino, Marseille and Monaco.', 'Семь ночей из Ниццы в Аяччо, Рим, Чинкве-Терре, Портофино, Марсель и Монако.'),
    detail: t('Every crossing is short, so the ship is usually in port by eight and rarely moves before evening. The last night is spent alongside in Port Hercule.', 'Все переходы короткие: обычно корабль уже в восемь стоит в порту и редко уходит раньше вечера. Последнюю ночь он проводит у причала в порту Эркюль.'),
    image: 'villefranche', gallery: ['ajaccio', 'monaco', 'portofino'], basePrice: 2260,
    days: [at('nice', undefined, '19:00', t('Boarding from 13:00 by tender', 'Посадка с 13:00, на борт везут катера')), at('ajaccio', '08:00', '20:00'), at('civitavecchia', '08:00', '19:00'), at('la-spezia', '08:00', '20:00'), at('portofino', '08:00', '18:00'), at('marseille', '09:00', '20:00'), at('monaco', '09:00', undefined, t('Overnight in port', 'Ночь в порту')), at('nice', '06:30', undefined, t('Leave the ship by 09:30', 'Сойти с корабля нужно до 09:30'))],
    goodToKnow: [t('No departure in the week of the Monaco Grand Prix.', 'На неделе Гран-при Монако отправлений нет.'), t('Portofino is a tender port. In swell the ship calls at Santa Margherita Ligure.', 'В Портофино на берег везут катера. Если море неспокойно, корабль заходит в Санта-Маргериту-Лигуре.'), t('The lowest fare already has a window, because Solenne has no interior cabins.', 'Даже в самой дешёвой каюте есть окно: внутренних кают на Solenne нет.')],
  },
  {
    slug: 'four-nights-on-the-riviera', name: t('Four nights on the Riviera', 'Четыре ночи на Ривьере'), destination: 'french-riviera', ship: 'solenne',
    summary: t('A long weekend from Nice to Portofino, the Cinque Terre and Monaco.', 'Длинные выходные из Ниццы: Портофино, Чинкве-Терре и Монако.'),
    detail: t('Our shortest voyage. It works well as a first trip on Solenne or as an addition to a week in Provence. You sail from Villefranche in the evening and are at anchor off Portofino for breakfast.', 'Наш самый короткий круиз. Он подойдёт для первого знакомства с Solenne или как продолжение недели в Провансе. Вечером вы уходите из Вильфранша, а к завтраку корабль стоит на якоре у Портофино.'),
    image: 'portofino', gallery: ['cinque-terre-night', 'monaco', 'villefranche'], basePrice: 1280,
    days: [at('nice', undefined, '19:00', t('Boarding from 13:00 by tender', 'Посадка с 13:00, на борт везут катера')), at('portofino', '08:00', '20:00'), at('la-spezia', '08:00', '20:00'), at('monaco', '09:00', '23:00'), at('nice', '06:30', undefined, t('Leave the ship by 09:30', 'Сойти с корабля нужно до 09:30'))],
    goodToKnow: [t('One suitcase is plenty. There is no formal evening.', 'Хватит одного чемодана. Вечеров в парадной одежде нет.'), t('This is our shortest voyage, and a good way to find out whether you like being at sea.', 'За четыре ночи легко понять, нравится ли вам жить на корабле.')],
  },
  {
    slug: 'windward-and-dutch-caribbean', name: t('Barbados, Grenada and the ABC islands', 'Барбадос, Гренада и острова ABC'), destination: 'caribbean', ship: 'aurelia',
    summary: t('Ten nights from San Juan to Barbados, Grenada, Bonaire, Curaçao and the Dominican Republic.', 'Десять ночей из Сан-Хуана на Барбадос, Гренаду, Бонэйр, Кюрасао и в Доминикану.'),
    detail: t('The route follows the trade winds south to the Windward Islands, then west along the Venezuelan basin. Bonaire and Curaçao lie below the hurricane belt and stay dry when the northern islands have showers.', 'Маршрут идёт за пассатами на юг, к Наветренным островам, затем на запад вдоль берегов Венесуэлы. Бонэйр и Кюрасао лежат южнее пояса ураганов, и там сухо, даже когда на северных островах идут дожди.'),
    image: 'grenada', gallery: ['bonaire', 'barbados', 'curacao'], basePrice: 1760,
    days: [at('san-juan', undefined, '20:00', t('Boarding from 13:00', 'Посадка с 13:00')), sea(), at('bridgetown', '08:00', '20:00'), at('st-georges', '08:00', '18:00'), sea(), at('kralendijk', '08:00', '18:00'), at('willemstad', '08:00', '18:00'), sea(), at('samana', '08:00', '18:00'), at('puerto-plata', '08:00', '15:00'), at('san-juan', '07:00', undefined, t('Leave the ship by 09:30', 'Сойти с корабля нужно до 09:30'))],
    goodToKnow: [t('Humpback whales are in Samaná Bay from mid-January to late March.', 'Горбатые киты бывают в заливе Самана с середины января до конца марта.'), t('Most nationalities need an ESTA or a visa to join the ship in Puerto Rico.', 'Чтобы сесть на корабль в Пуэрто-Рико, гражданам большинства стран нужна виза США или разрешение ESTA.'), t('Two diving companies in Bonaire hold places for our guests. Bring your certificate.', 'Два дайв-центра на Бонэйре держат места для наших гостей. Возьмите с собой сертификат.')],
  },
  {
    slug: 'bahamas-and-hispaniola', name: t('Bahamas and the Dominican coast', 'Багамы и берег Доминиканы'), destination: 'caribbean', ship: 'aurelia',
    summary: t('Seven nights from San Juan to Puerto Plata, Nassau and Samaná, with an overnight stay in Nassau.', 'Семь ночей из Сан-Хуана в Пуэрто-Плату, Нассау и Саману, с ночёвкой в Нассау.'),
    detail: t('Three ports, two days at sea and one overnight stay. This is the quietest week on Aurelia’s winter schedule and a good choice if the ship itself is the reason you are going.', 'Три порта, два дня в море и одна ночная стоянка. Это самая спокойная неделя в зимнем расписании Aurelia: её стоит выбрать, если вы едете ради самого корабля.'),
    image: 'samana', gallery: ['nassau', 'puerto-plata', 'san-juan'], basePrice: 1140,
    days: [at('san-juan', undefined, '20:00', t('Boarding from 13:00', 'Посадка с 13:00')), at('puerto-plata', '12:00', '19:00'), sea(), at('nassau', '09:00', undefined, t('Overnight in port', 'Ночь в порту')), at('nassau', undefined, '16:00'), sea(), at('samana', '08:00', '17:00'), at('san-juan', '07:00', undefined, t('Leave the ship by 09:30', 'Сойти с корабля нужно до 09:30'))],
    goodToKnow: [t('Combines with the ten-night route from San Juan without changing cabin.', 'Можно соединить с маршрутом на десять ночей из Сан-Хуана и остаться в той же каюте.'), t('Most nationalities need an ESTA or a visa to join the ship in Puerto Rico.', 'Чтобы сесть на корабль в Пуэрто-Рико, гражданам большинства стран нужна виза США или разрешение ESTA.')],
  },
  {
    slug: 'grenada-and-curacao', name: t('Grenada, Bonaire and Curaçao', 'Гренада, Бонэйр и Кюрасао'), destination: 'caribbean', ship: 'solenne',
    summary: t('Seven nights from Bridgetown on our smallest warm-water ship, with two days at sea on the way back.', 'Семь ночей из Бриджтауна на самом маленьком корабле для тёплых морей, два дня в море на обратном пути.'),
    detail: t('Solenne carries 540 guests, so nobody waits for a tender and the beaches do not fill when the ship arrives. The return leg to Barbados runs against the trade winds and takes a day and a half.', 'На Solenne 540 гостей, поэтому катеров никто не ждёт, а пляжи не заполняются с приходом корабля. Обратно на Барбадос корабль полтора дня идёт против пассата.'),
    image: 'curacao', gallery: ['grenada-hills', 'bonaire', 'barbados'], basePrice: 2190,
    days: [at('bridgetown', undefined, '21:00', t('Boarding from 14:00', 'Посадка с 14:00')), at('st-georges', '08:00', '22:00'), sea(), at('kralendijk', '08:00', '22:00'), at('willemstad', '08:00', '17:00'), sea(), sea(), at('bridgetown', '07:00', undefined, t('Leave the ship by 10:00', 'Сойти с корабля нужно до 10:00'))],
    goodToKnow: [t('Snorkelling equipment is free to borrow for the whole voyage.', 'Маски, трубки и ласты можно бесплатно взять на весь круиз.'), t('Expect some movement on days six and seven.', 'На шестой и седьмой день корабль может покачивать.'), t('Outside cabins only: Solenne was built without interior ones.', 'Только каюты с окном: внутренних на Solenne нет.')],
  },
  {
    slug: 'fjords-from-hamburg', name: t('Norwegian fjords from Hamburg', 'Норвежские фьорды из Гамбурга'), destination: 'norwegian-fjords', ship: 'borealis',
    summary: t('Nine nights from Hamburg to Stavanger, Flåm, Geiranger, Ålesund and Bergen.', 'Девять ночей из Гамбурга в Ставангер, Флом, Гейрангер, Олесунн и Берген.'),
    detail: t('Borealis is 152 metres long and can go to the head of the narrow fjords, where larger ships have to turn earlier. The five Norwegian ports come one after another in the middle of the voyage, with a day at sea before and after.', 'Длина Borealis 152 метра, поэтому корабль доходит до самого конца узких фьордов, где большим кораблям приходится разворачиваться раньше. Пять норвежских портов идут подряд в середине круиза, до и после них по дню в море.'),
    image: 'geiranger', gallery: ['bergen', 'flam', 'alesund'], basePrice: 2090,
    days: [at('hamburg', undefined, '17:00', t('Boarding from 12:00', 'Посадка с 12:00')), sea(), at('stavanger', '08:00', '17:00'), at('flam', '09:00', '18:00'), at('geiranger', '10:00', '20:00'), at('alesund', '08:00', '18:00'), at('bergen', '09:00', undefined, t('Overnight in port', 'Ночь в порту')), at('bergen', undefined, '18:00'), sea(), at('hamburg', '08:00', undefined, t('Leave the ship by 10:00', 'Сойти с корабля нужно до 10:00'))],
    goodToKnow: [t('In May and early June the waterfalls are at their fullest.', 'В мае и начале июня водопады самые полноводные.'), t('Places on the Flåm railway are limited. We hold them until six weeks before departure.', 'Мест на Фломской железной дороге мало. Мы держим их за гостями до шести недель перед отправлением.'), t('Pack layers. It can be 8 °C in the morning and 20 °C by lunch.', 'Одевайтесь слоями: утром бывает 8 °C, а к обеду 20 °C.')],
  },
  {
    slug: 'lofoten-and-tromso', name: t('Lofoten and Tromsø in midsummer', 'Лофотены и Тромсё в белые ночи'), destination: 'norwegian-fjords', ship: 'borealis',
    summary: t('Twelve nights from Hamburg across the Arctic Circle to Lofoten and Tromsø, returning through Geirangerfjord.', 'Двенадцать ночей из Гамбурга за полярный круг, на Лофотены и в Тромсё, обратно через Гейрангер-фьорд.'),
    detail: t('North of the Arctic Circle the sun does not set between late May and the middle of July. The ship spends three days there, then turns south for Geiranger and Ålesund.', 'За полярным кругом солнце не садится с конца мая до середины июля. Корабль проводит там три дня, затем поворачивает на юг, к Гейрангеру и Олесунну.'),
    image: 'svolvaer', gallery: ['lofoten-harbour', 'leknes', 'bergen'], basePrice: 2990,
    days: [at('hamburg', undefined, '17:00', t('Boarding from 12:00', 'Посадка с 12:00')), sea(), at('bergen', '09:00', '18:00'), sea(t('At sea, crossing the Arctic Circle in the evening', 'В море, вечером корабль пересекает полярный круг')), at('leknes', '10:00', '20:00'), at('svolvaer', '08:00', '18:00'), at('tromso', '08:00', '18:00'), sea(), at('geiranger', '13:00', '22:00'), at('alesund', '08:00', '18:00'), sea(), sea(t('At sea, entering the Elbe at night', 'В море, ночью корабль входит в Эльбу')), at('hamburg', '08:00', undefined, t('Leave the ship by 10:00', 'Сойти с корабля нужно до 10:00'))],
    goodToKnow: [t('Cabin curtains are fully blackout. You will need them.', 'Шторы в каютах совсем не пропускают свет. Они вам понадобятся.'), t('The four sea days include a course in coastal navigation with one of the officers.', 'В четыре дня без порта один из офицеров ведёт курс прибрежной навигации.'), t('June and July departures sell out first.', 'Быстрее всего раскупают отправления в июне и июле.')],
  },
  {
    slug: 'northern-lights', name: t('Northern lights from Tromsø', 'Северное сияние из Тромсё'), destination: 'norwegian-fjords', ship: 'borealis',
    summary: t('Seven winter nights from Tromsø to Alta, Svolvær and Leknes, in the darkest months of the year.', 'Семь зимних ночей из Тромсё в Алту, Свольвер и Лекнес, в самые тёмные месяцы года.'),
    detail: t('The ship stays north of the Arctic Circle for the whole week. Nobody can promise the northern lights, but seven nights and an overnight stay inland at Alta give you a good number of chances. If you wish, the bridge will ring your cabin when they appear.', 'Всю неделю корабль остаётся за полярным кругом. Северное сияние не может обещать никто, но семь ночей и ночёвка в Алте, вдали от океана, дают много шансов. По вашей просьбе с мостика позвонят в каюту, когда сияние появится.'),
    image: 'alta', gallery: ['tromso', 'leknes', 'lofoten-mist'], basePrice: 1890,
    days: [at('tromso', undefined, '20:00', t('Boarding from 13:00', 'Посадка с 13:00')), at('alta', '10:00', undefined, t('Overnight in port', 'Ночь в порту')), at('alta', undefined, '16:00'), sea(), at('svolvaer', '09:00', '19:00'), at('leknes', '08:00', '17:00'), at('tromso', '14:00', undefined, t('Overnight in port', 'Ночь в порту')), at('tromso', undefined, undefined, t('Leave the ship by 10:00', 'Сойти с корабля нужно до 10:00'))],
    goodToKnow: [t('If no lights are recorded during the voyage, we offer 25% off a second winter sailing.', 'Если за весь круиз сияния не было ни разу, на второй зимний круиз мы даём скидку 25%.'), t('Thermal suits are lent free of charge for shore trips.', 'Для экскурсий на берегу бесплатно выдаём тёплые комбинезоны.'), t('Daylight lasts from three hours in January to about eleven in early March.', 'Светлая часть дня длится от трёх часов в январе до одиннадцати в начале марта.')],
  },
  {
    slug: 'baltic-capitals', name: t('Baltic cities from Copenhagen', 'Города Балтики из Копенгагена'), destination: 'northern-europe', ship: 'halcyon',
    summary: t('Nine nights from Copenhagen to Gdańsk, Riga, Tallinn, Helsinki and Stockholm.', 'Девять ночей из Копенгагена в Гданьск, Ригу, Таллин, Хельсинки и Стокгольм.'),
    detail: t('Five cities in seven days, all of them compact enough to see on foot. Tallinn and Helsinki are only eighty kilometres apart, so the ship is alongside early on both days.', 'Пять городов за семь дней, и каждый можно обойти пешком. Между Таллином и Хельсинки всего восемьдесят километров, поэтому оба дня корабль рано встаёт к причалу.'),
    image: 'stockholm', gallery: ['riga', 'gdansk', 'helsinki'], basePrice: 1520,
    days: [at('copenhagen', undefined, '18:00', t('Boarding from 12:30', 'Посадка с 12:30')), at('gdansk', '13:00', '23:00'), sea(), at('riga', '08:00', '18:00'), at('tallinn', '10:00', '20:00'), at('helsinki', '07:00', '17:00'), at('stockholm', '10:00', undefined, t('Overnight in port', 'Ночь в порту')), at('stockholm', undefined, '15:00'), sea(), at('copenhagen', '08:00', undefined, t('Leave the ship by 10:00', 'Сойти с корабля нужно до 10:00'))],
    goodToKnow: [t('Leaving Stockholm in the afternoon means four hours of archipelago in daylight.', 'Из Стокгольма корабль уходит днём: четыре часа пути через шхеры пройдут при свете.'), t('Latvia, Estonia and Finland use the euro. Poland, Sweden and Denmark have their own currencies, and cards are accepted almost everywhere.', 'В Латвии, Эстонии и Финляндии платят евро. В Польше, Швеции и Дании свои деньги, но карты принимают почти везде.'), t('Gdańsk is reached from the port of Gdynia.', 'В Гданьск едут из порта Гдыни.')],
  },
  {
    slug: 'north-sea-cities', name: t('North Sea cities from Copenhagen', 'Города Северного моря из Копенгагена'), destination: 'northern-europe', ship: 'halcyon',
    summary: t('Eight nights from Copenhagen to Edinburgh, Bruges, Amsterdam and Hamburg.', 'Восемь ночей из Копенгагена в Эдинбург, Брюгге, Амстердам и Гамбург.'),
    detail: t('A city route with two long approaches: the North Sea Canal into Amsterdam and 110 kilometres of the Elbe up to Hamburg. The return to Copenhagen goes through the Kiel Canal, a slow half day between meadows and bridges.', 'Городской маршрут с двумя долгими подходами: по Нордзе-каналу в Амстердам и 110 километров по Эльбе до Гамбурга. Обратно в Копенгаген корабль полдня медленно идёт Кильским каналом, между лугами и под мостами.'),
    image: 'hamburg', gallery: ['edinburgh', 'bruges', 'amsterdam'], basePrice: 1390,
    days: [at('copenhagen', undefined, '18:00', t('Boarding from 12:30', 'Посадка с 12:30')), sea(), at('edinburgh', '08:00', '20:00'), sea(), at('zeebrugge', '08:00', '18:00'), at('amsterdam', '08:00', '23:00'), at('hamburg', '17:00', undefined, t('Overnight in port', 'Ночь в порту')), at('hamburg', undefined, '12:00', t('Afternoon in the Kiel Canal', 'После обеда проход Кильским каналом')), { port: 'copenhagen', arrive: '11:00', note: t('Leave the ship by 13:00', 'Сойти с корабля нужно до 13:00'), via: KIEL_CANAL }],
    goodToKnow: [t('The North Sea can be rough in September. Midship cabins on lower decks move least.', 'В сентябре Северное море бывает неспокойным. Меньше всего качает в каютах посередине корабля на нижних палубах.'), t('The Edinburgh stop moves to Newhaven by tender when Rosyth is full.', 'Если в Росайте нет места, корабль встаёт у Ньюхейвена и гостей в Эдинбург везут катера.')],
  },
  {
    slug: 'arabian-gulf', name: t('Dubai, Abu Dhabi and Doha', 'Дубай, Абу-Даби и Доха'), destination: 'arabian-gulf', ship: 'thalassa',
    summary: t('Seven winter nights from Dubai to Abu Dhabi and Doha, with overnight stays in two of the three cities.', 'Семь зимних ночей из Дубая в Абу-Даби и Доху, с ночёвками в двух из трёх городов.'),
    detail: t('The distances are short and the ship is in port for five of the seven days. Evenings are the best time to be outside, so departures are late and two nights are spent alongside.', 'Расстояния короткие, и пять дней из семи корабль стоит в порту. Приятнее всего на улице вечером, поэтому отходы поздние, а две ночи корабль проводит у причала.'),
    image: 'dubai', gallery: ['doha', 'abu-dhabi', 'doha-night'], basePrice: 980,
    days: [at('dubai', undefined, undefined, t('Boarding from 14:00. Overnight in port', 'Посадка с 14:00. Ночь в порту')), at('dubai', undefined, '23:00'), at('abu-dhabi', '08:00', '23:00'), sea(), at('doha', '08:00', undefined, t('Overnight in port', 'Ночь в порту')), at('doha', undefined, '20:00'), sea(), at('dubai', '07:00', undefined, t('Leave the ship by 10:00', 'Сойти с корабля нужно до 10:00'))],
    goodToKnow: [t('Daytime temperatures are between 22 and 27 °C from December to March.', 'С декабря по март днём от 22 до 27 °C.'), t('During Ramadan some restaurants ashore open only after sunset. Service on board does not change.', 'В Рамадан часть ресторанов на берегу открывается только после заката. На борту всё работает как обычно.'), t('Alcohol is served on board throughout the voyage.', 'Алкоголь на борту подают весь круиз.')],
  },
  {
    slug: 'society-islands', name: t('Society Islands and Rangiroa', 'Острова Общества и Рангироа'), destination: 'south-pacific', ship: 'halcyon',
    summary: t('Ten nights from Papeete to Moorea, Raiatea, Bora Bora and the atoll of Rangiroa.', 'Десять ночей из Папеэте на Муреа, Раиатеа, Бора-Бора и атолл Рангироа.'),
    detail: t('The islands are close together and the ship does not hurry. There are three nights at anchor, including two in the lagoon at Bora Bora, and time to swim from the ship’s own platform at the stern when conditions allow.', 'Острова лежат близко, и корабль не спешит. Три ночи он стоит на якоре, две из них в лагуне Бора-Бора. В тихую погоду можно купаться прямо с платформы на корме.'),
    image: 'bora-bora', gallery: ['moorea', 'overwater-deck', 'rangiroa'], basePrice: 2640,
    days: [at('papeete', undefined, undefined, t('Boarding from 15:00. Overnight in port', 'Посадка с 15:00. Ночь в порту')), at('moorea', '09:00', undefined, t('Overnight at anchor', 'Ночь на якоре')), at('moorea', undefined, '18:00'), at('raiatea', '08:00', '18:00'), at('bora-bora', '08:00', undefined, t('Overnight at anchor', 'Ночь на якоре')), at('bora-bora', undefined, undefined, t('Overnight at anchor', 'Ночь на якоре')), at('bora-bora', undefined, '17:00'), sea(), at('rangiroa', '08:00', '18:00'), at('papeete', '14:00', undefined, t('Overnight in port', 'Ночь в порту')), at('papeete', undefined, undefined, t('Leave the ship by 10:00', 'Сойти с корабля нужно до 10:00'))],
    goodToKnow: [t('Flights from Europe to Papeete take about 22 hours with one stop. We recommend arriving a day early.', 'Перелёт из Европы в Папеэте занимает около 22 часов с одной пересадкой. Советуем прилететь на день раньше.'), t('Moorea, Bora Bora and Rangiroa are tender ports.', 'На Муреа, Бора-Бора и Рангироа на берег везут катера.'), t('January and February are warm and humid, with short, heavy showers.', 'В январе и феврале тепло и влажно, бывают короткие сильные ливни.')],
  },
  {
    slug: 'new-zealand-from-sydney', name: t('New Zealand from Sydney', 'Новая Зеландия из Сиднея'), destination: 'south-pacific', ship: 'halcyon',
    summary: t('Thirteen nights from Sydney to Milford Sound, Dunedin, Nelson and Auckland, with an overnight stay in Auckland.', 'Тринадцать ночей из Сиднея в Милфорд-Саунд, Данидин, Нельсон и Окленд, с ночёвкой в Окленде.'),
    detail: t('The Tasman Sea takes two days in each direction, and this is a voyage for people who like that. In between are the fiords at dawn, two South Island ports and two days in Auckland.', 'Тасманово море занимает по два дня в каждую сторону, и этот круиз для тех, кому это нравится. Между ними фьорды на рассвете, два порта Южного острова и два дня в Окленде.'),
    image: 'milford-sound', gallery: ['wharariki', 'dunedin', 'sydney'], basePrice: 2980,
    days: [at('sydney', undefined, '18:00', t('Boarding from 12:30', 'Посадка с 12:30')), sea(), sea(), at('milford-sound', '07:00', '10:00', t('Scenic sailing', 'Проход по фьорду без остановки')), at('dunedin', '10:00', '20:00'), sea(), at('nelson', '08:00', '19:00'), sea(), at('auckland', '07:00', undefined, t('Overnight in port', 'Ночь в порту')), at('auckland', undefined, '18:00'), sea(), sea(), sea(), at('sydney', '06:30', undefined, t('Leave the ship by 09:30', 'Сойти с корабля нужно до 09:30'))],
    goodToKnow: [t('Both countries need an electronic travel authority for most visitors. Apply at least a week ahead.', 'Большинству гостей нужно электронное разрешение на въезд в обе страны. Подайте заявку хотя бы за неделю.'), t('Food, wood and outdoor boots are inspected on entry to New Zealand.', 'На въезде в Новую Зеландию проверяют еду, изделия из дерева и походную обувь.'), t('A geologist travels with the ship as far as Dunedin.', 'До Данидина с кораблём идёт геолог.')],
  },
]

export const itinerary = (slug: string) => ITINERARIES.find((i) => i.slug === slug)
export const nights = (i: Itinerary) => i.days.length - 1

/** Ports in visiting order without consecutive repeats. */
export function portSequence(i: Itinerary): string[] {
  const out: string[] = []
  for (const d of i.days) if (d.port && out[out.length - 1] !== d.port) out.push(d.port)
  return out
}

/** Distinct ports, for search. */
export const portsOf = (i: Itinerary) => [...new Set(portSequence(i))]
export const departurePort = (i: Itinerary) => i.days[0]!.port!
