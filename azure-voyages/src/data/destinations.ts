import type { Destination, DestinationId } from './types.ts'
import { t } from '../lib/lang.ts'

export const DESTINATIONS: Destination[] = [
  {
    id: 'mediterranean', name: t('Mediterranean', 'Средиземное море'), image: 'positano', gallery: ['valletta', 'dubrovnik', 'naples'],
    line: t('Barcelona, Rome, Sicily, Malta and the Adriatic, with a port on most days.', 'Барселона, Рим, Сицилия, Мальта и Адриатика. Порт почти каждый день.'),
    intro: t('Our Mediterranean season runs from April to October on two ships. Aurelia sails round trips from Barcelona along the French and Italian coasts. Thalassa leaves from Trieste for Dalmatia, Corfu and Malta. The distances between ports are short, so most days start with breakfast already alongside.', 'Наш сезон в Средиземном море длится с апреля по октябрь, работают два корабля. Aurelia ходит кругом из Барселоны вдоль берегов Франции и Италии. Thalassa отправляется из Триеста в Далмацию, на Корфу и Мальту. Расстояния между портами короткие, поэтому к завтраку корабль обычно уже стоит у причала.'),
    season: t('April to October', 'С апреля по октябрь'), weather: t('17 °C in April, 30 °C in August', '17 °C в апреле, 30 °C в августе'),
    facts: [{ label: t('Departure ports', 'Порты отправления'), value: t('Barcelona, Trieste', 'Барселона, Триест') }, { label: t('Ships', 'Корабли'), value: t('Aurelia, Thalassa', 'Aurelia, Thalassa') }],
    notes: [
      { title: t('When to go', 'Когда ехать'), text: t('May, June and the second half of September are the easiest months for walking in cities. In July and August, start early and swim in the afternoon.', 'По городам легче всего ходить в мае, июне и второй половине сентября. В июле и августе выходите пораньше, а после обеда купайтесь.') },
      { title: t('Seven nights or ten', 'Семь ночей или десять'), text: t('The shorter route covers the big cities. The longer one adds Sicily and Malta and has two days at sea.', 'Короткий маршрут проходит по большим городам. В длинном есть ещё Сицилия, Мальта и два дня в море.') },
      { title: t('Getting there', 'Как добраться'), text: t('Barcelona airport is twenty-five minutes from the port by taxi. For Trieste, many guests fly to Venice and take the train.', 'От аэропорта Барселоны до порта двадцать пять минут на такси. В Триест многие летят через Венецию и дальше едут поездом.') },
    ],
  },
  {
    id: 'caribbean', name: t('Caribbean', 'Карибское море'), image: 'caribbean-aerial', gallery: ['grenada', 'bonaire', 'samana'],
    line: t('Winter sailings from San Juan and Barbados to islands that most ships skip.', 'Зимние круизы из Сан-Хуана и с Барбадоса на острова, которые большинство кораблей пропускает.'),
    intro: t('From November to March Aurelia sails from San Juan and Solenne from Bridgetown. We spend more time in the south, in Grenada, Bonaire and Curaçao, where the weather is drier and the piers are less crowded than in the north.', 'С ноября по март Aurelia ходит из Сан-Хуана, а Solenne из Бриджтауна. Мы проводим больше времени на юге: на Гренаде, Бонэйре и Кюрасао суше, а у причалов свободнее, чем на севере.'),
    season: t('November to March', 'С ноября по март'), weather: t('27 to 30 °C, with short showers', 'От 27 до 30 °C, короткие ливни'),
    facts: [{ label: t('Departure ports', 'Порты отправления'), value: t('San Juan, Bridgetown', 'Сан-Хуан, Бриджтаун') }, { label: t('Ships', 'Корабли'), value: t('Aurelia, Solenne', 'Aurelia, Solenne') }],
    notes: [
      { title: t('When to go', 'Когда ехать'), text: t('January to March is the dry season. Samaná Bay has humpback whales from mid-January until late March.', 'С января по март сухой сезон. С середины января до конца марта в залив Самана приходят горбатые киты.') },
      { title: t('In the water', 'В воде'), text: t('Bonaire is a marine park you can enter from the shore. In Barbados, the wrecks of Carlisle Bay lie in less than ten metres.', 'Бонэйр весь окружён морским парком, зайти в воду можно прямо с берега. У Барбадоса, в заливе Карлайл, затонувшие суда лежат на глубине меньше десяти метров.') },
      { title: t('Which ship', 'Какой корабль выбрать'), text: t('Aurelia has more to do on board and is the better choice with children. Solenne is quieter and stays in port later.', 'На Aurelia больше занятий, с детьми лучше брать её. На Solenne тише, и из портов корабль уходит позже.') },
    ],
  },
  {
    id: 'norwegian-fjords', name: t('Norwegian Fjords', 'Норвежские фьорды'), image: 'fjord-reine', gallery: ['geiranger', 'bergen', 'alesund'],
    line: t('Geiranger and Flåm in summer, Lofoten and the northern lights in winter.', 'Летом Гейрангер и Флом, зимой Лофотены и северное сияние.'),
    intro: t('Borealis was built for this coast. In summer she leaves from Hamburg for the western fjords, and twice as far north to Lofoten and Tromsø. From January to early March she is based in Tromsø and sails in the dark on purpose.', 'Borealis строили для этого берега. Летом корабль ходит из Гамбурга к западным фьордам и дважды за сезон дальше на север, на Лофотены и в Тромсё. С января до начала марта он работает из Тромсё: в это время там темно, и это нам и нужно.'),
    season: t('January to March and May to September', 'С января по март и с мая по сентябрь'), weather: t('12 to 20 °C in summer, −8 to 2 °C in winter', 'От 12 до 20 °C летом, от −8 до 2 °C зимой'),
    facts: [{ label: t('Departure ports', 'Порты отправления'), value: t('Hamburg, Tromsø', 'Гамбург, Тромсё') }, { label: t('Ship', 'Корабль'), value: t('Borealis', 'Borealis') }],
    notes: [
      { title: t('When to go', 'Когда ехать'), text: t('May for waterfalls, June and July for the midnight sun, late August for warm colours and fewer visitors. January and February have the longest nights.', 'Май для водопадов, июнь и июль для белых ночей. В конце августа тёплые краски и меньше людей. Самые длинные ночи в январе и феврале.') },
      { title: t('What to bring', 'Что взять'), text: t('Layers and a good raincoat. Bergen has rain on more than 200 days a year.', 'Одежду слоями и хороший дождевик. В Бергене дождь идёт больше 200 дней в году.') },
      { title: t('On deck', 'На палубе'), text: t('The best hour of the fjord voyages is often the arrival. The daily programme says when to be outside and on which side.', 'Часто лучший час круиза по фьордам приходится на вход в порт. В программе дня написано, когда выходить на палубу и на какой борт.') },
    ],
  },
  {
    id: 'greek-islands', name: t('Greek Islands', 'Греческие острова'), image: 'santorini-domes', gallery: ['mykonos', 'rhodes', 'santorini-terrace'],
    line: t('Santorini, Mykonos and Rhodes with late departures, plus Ephesus and Istanbul.', 'Санторини, Миконос и Родос с поздним отходом, а ещё Эфес и Стамбул.'),
    intro: t('Solenne sails from Athens between June and September. She stays in the islands until late in the evening, which changes the day: you can go ashore after the heat, have dinner in town and take the last tender back.', 'Solenne ходит из Афин с июня по сентябрь. Корабль стоит у островов до позднего вечера, и день складывается иначе: можно сойти на берег, когда спадёт жара, поужинать в городе и вернуться последним катером.'),
    season: t('June to September', 'С июня по сентябрь'), weather: t('26 to 33 °C, windy in August', 'От 26 до 33 °C, в августе ветрено'),
    facts: [{ label: t('Departure port', 'Порт отправления'), value: t('Piraeus (Athens)', 'Пирей (Афины)') }, { label: t('Ship', 'Корабль'), value: t('Solenne', 'Solenne') }],
    notes: [
      { title: t('When to go', 'Когда ехать'), text: t('June has long days and cooler water. September is warm, with calmer wind and fewer people.', 'В июне длинные дни и вода прохладнее. В сентябре тепло, ветер тише, людей меньше.') },
      { title: t('The wind', 'Ветер'), text: t('The meltemi blows from the north in July and August. It keeps the temperature bearable and sometimes changes the order of the ports.', 'В июле и августе с севера дует мельтеми. С ним легче переносить жару, но иногда из-за него меняется порядок портов.') },
      { title: t('Add Istanbul', 'Добавьте Стамбул'), text: t('The nine-night route goes through the Dardanelles and stays in Istanbul for two days.', 'Маршрут на девять ночей идёт через Дарданеллы, в Стамбуле корабль стоит два дня.') },
    ],
  },
  {
    id: 'french-riviera', name: t('French Riviera', 'Французская Ривьера'), image: 'riviera-coast', gallery: ['villefranche', 'monaco', 'portofino'],
    line: t('From Nice to Portofino, Corsica and Monaco, for four nights or seven.', 'Из Ниццы в Портофино, на Корсику и в Монако, на четыре или семь ночей.'),
    intro: t('Solenne starts and ends her season here, in spring and again in October. The four-night voyage is the shortest we offer. The seven-night route adds Corsica, Rome and Marseille and finishes with a night in Port Hercule.', 'Здесь Solenne начинает и заканчивает сезон: весной и ещё раз в октябре. Круиз на четыре ночи самый короткий у нас. В маршрут на семь ночей входят ещё Корсика, Рим и Марсель, а последнюю ночь корабль стоит в порту Эркюль.'),
    season: t('April to June and October', 'С апреля по июнь и октябрь'), weather: t('16 to 24 °C', 'От 16 до 24 °C'),
    facts: [{ label: t('Departure port', 'Порт отправления'), value: t('Nice (Villefranche)', 'Ницца (Вильфранш)') }, { label: t('Ship', 'Корабль'), value: t('Solenne', 'Solenne') }],
    notes: [
      { title: t('When to go', 'Когда ехать'), text: t('Late April and May for gardens and open tables, October for warm sea and quiet streets.', 'Конец апреля и май хороши для садов и столиков на улице, октябрь для тёплого моря и тихих улиц.') },
      { title: t('Small harbours', 'Маленькие гавани'), text: t('Villefranche and Portofino are tender ports. With 540 guests the boats are rarely full.', 'В Вильфранше и Портофино на берег везут катера. На корабле 540 гостей, поэтому они редко бывают полными.') },
      { title: t('Before or after', 'До или после круиза'), text: t('Nice airport is twenty minutes from the tender pier. We can book two nights in the old town.', 'От аэропорта Ниццы до причала двадцать минут. Мы можем забронировать две ночи в старом городе.') },
    ],
  },
  {
    id: 'arabian-gulf', name: t('Arabian Gulf', 'Персидский залив'), image: 'dubai-dusk', gallery: ['abu-dhabi', 'doha', 'doha-night'],
    line: t('A warm week in winter: Dubai, Abu Dhabi and Doha, with nights in port.', 'Тёплая неделя зимой: Дубай, Абу-Даби и Доха, с ночёвками в порту.'),
    intro: t('Thalassa is based in Dubai from December to March. The three cities are close together, so the week is about evenings: museums that open until nine, souks after sunset and two nights alongside.', 'С декабря по март Thalassa работает из Дубая. Три города близко друг к другу, поэтому главное здесь вечера: музеи открыты до девяти, рынки оживают после заката, а две ночи корабль стоит у причала.'),
    season: t('December to March', 'С декабря по март'), weather: t('20 to 27 °C, cooler after dark', 'От 20 до 27 °C, вечером прохладнее'),
    facts: [{ label: t('Departure port', 'Порт отправления'), value: t('Dubai', 'Дубай') }, { label: t('Ship', 'Корабль'), value: t('Thalassa', 'Thalassa') }],
    notes: [
      { title: t('When to go', 'Когда ехать'), text: t('December to February for mild days. March is warmer and good for the pool deck.', 'С декабря по февраль дни мягкие. В марте теплее, хорошо у бассейна.') },
      { title: t('What to wear', 'Что надеть'), text: t('Light clothes that cover shoulders and knees for mosques and government buildings. On board there is no difference to other routes.', 'Лёгкую одежду, которая закрывает плечи и колени: она нужна в мечетях и государственных зданиях. На борту всё как на других маршрутах.') },
      { title: t('Getting there', 'Как добраться'), text: t('Dubai has direct flights from most European capitals. The port is half an hour from the airport.', 'В Дубай летают прямые рейсы из большинства столиц Европы. От аэропорта до порта полчаса.') },
    ],
  },
  {
    id: 'northern-europe', name: t('Northern Europe', 'Северная Европа'), image: 'copenhagen', gallery: ['stockholm', 'riga', 'hamburg'],
    line: t('Baltic capitals and North Sea cities on round trips from Copenhagen.', 'Столицы Балтики и города Северного моря, туда и обратно из Копенгагена.'),
    intro: t('Halcyon spends the summer in Copenhagen. One route goes east to Gdańsk, Riga, Tallinn, Helsinki and Stockholm. The other goes west to Edinburgh, Bruges, Amsterdam and Hamburg and comes back through the Kiel Canal.', 'Лето Halcyon проводит в Копенгагене. Один маршрут идёт на восток: Гданьск, Рига, Таллин, Хельсинки и Стокгольм. Другой на запад: Эдинбург, Брюгге, Амстердам и Гамбург, а обратно через Кильский канал.'),
    season: t('May to September', 'С мая по сентябрь'), weather: t('14 to 23 °C, light until 22:30 in June', 'От 14 до 23 °C, в июне светло до 22:30'),
    facts: [{ label: t('Departure port', 'Порт отправления'), value: t('Copenhagen', 'Копенгаген') }, { label: t('Ship', 'Корабль'), value: t('Halcyon', 'Halcyon') }],
    notes: [
      { title: t('When to go', 'Когда ехать'), text: t('June and July have the longest evenings. September is quieter and has better light.', 'Самые длинные вечера в июне и июле. В сентябре спокойнее и красивее свет.') },
      { title: t('City days', 'Дни в городах'), text: t('All ports have good public transport, and most old towns are within walking distance of the ship.', 'Во всех портах хороший общественный транспорт, а до старого города от корабля чаще всего можно дойти пешком.') },
      { title: t('Two weeks', 'Две недели'), text: t('Both routes start and end in Copenhagen, so they can be combined into seventeen nights.', 'Оба маршрута начинаются и заканчиваются в Копенгагене, поэтому их можно соединить в один круиз на семнадцать ночей.') },
    ],
  },
  {
    id: 'south-pacific', name: t('South Pacific', 'Южные моря'), image: 'bora-bora', gallery: ['moorea', 'milford-sound', 'sydney'],
    line: t('Bora Bora and Rangiroa from Papeete, New Zealand from Sydney.', 'Бора-Бора и Рангироа из Папеэте, Новая Зеландия из Сиднея.'),
    intro: t('In the northern winter Halcyon crosses to the other side of the world. The January and February voyages stay among the Society Islands. From late February she sails from Sydney to the fiords and cities of New Zealand.', 'На зиму Halcyon уходит на другую сторону света. В январе и феврале корабль ходит между островами Общества, а с конца февраля из Сиднея к фьордам и городам Новой Зеландии.'),
    season: t('January to April', 'С января по апрель'), weather: t('28 °C in Polynesia, 14 to 23 °C in New Zealand', '28 °C в Полинезии, от 14 до 23 °C в Новой Зеландии'),
    facts: [{ label: t('Departure ports', 'Порты отправления'), value: t('Papeete, Sydney', 'Папеэте, Сидней') }, { label: t('Ship', 'Корабль'), value: t('Halcyon', 'Halcyon') }],
    notes: [
      { title: t('When to go', 'Когда ехать'), text: t('January and February are warm and humid in Polynesia, with calm lagoons between showers. March is late summer in New Zealand.', 'В январе и феврале в Полинезии тепло и влажно, между ливнями лагуны спокойны. Март в Новой Зеландии это конец лета.') },
      { title: t('The crossing', 'Переход'), text: t('The Tasman Sea has a reputation. Halcyon was built for it, and cabins amidships move least.', 'О Тасмановом море говорят разное. Halcyon строили как раз для таких вод, а меньше всего качает в каютах посередине корабля.') },
      { title: t('Getting there', 'Как добраться'), text: t('Plan at least one night in Papeete or Sydney before you board. Long flights do run late.', 'Заложите хотя бы одну ночь в Папеэте или Сиднее до посадки. Дальние рейсы часто опаздывают.') },
    ],
  },
]

export const destination = (id: DestinationId | string): Destination | undefined => DESTINATIONS.find((d) => d.id === id)
