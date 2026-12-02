import './site.css';
import { LAYOUTS, BUILDING, buildApartments, roomArea, roomName } from './data.js';
import { PHOTOS } from './photos.js';
import { t, tn, addDict, setLang, getLang, LANGS, applyStatic, money, num, area } from './i18n.js';

// ---------------------------------------------------------------------------
// Тексты лендинга: [русский, румынский, английский]
// ---------------------------------------------------------------------------
addDict({
  'nav.arch': ['О проекте', 'Despre proiect', 'About'],
  'nav.interiors': ['Отделка', 'Finisaje', 'Finishes'],
  'nav.residences': ['Квартиры', 'Apartamente', 'Apartments'],
  'nav.location': ['Расположение', 'Amplasare', 'Location'],
  'nav.mortgage': ['Ипотека', 'Credit', 'Mortgage'],
  'nav.contact': ['Контакты', 'Contact', 'Contact'],
  'cta.3d': ['Дом в 3D', 'Casa în 3D', 'Explore in 3D'],
  'hero.tag': ['Жилой комплекс бизнес-класса · Кишинёв, Ботаника', 'Complex locativ de clasă business · Chișinău, Botanica', 'Business-class residential complex · Chișinău, Botanica'],
  'hero.lead': ['10 этажей, 36 квартир от 49 до 109 м². Чистовая отделка, подземный паркинг, сдача — IV квартал 2027 года.', '10 etaje, 36 de apartamente de la 49 la 109 m². Finisaj complet, parcare subterană, dare în exploatare — trimestrul IV 2027.', '10 floors, 36 apartments from 49 to 109 m². Fully finished, underground parking, completion in Q4 2027.'],
  'hero.choose': ['Выбрать квартиру в 3D', 'Alegeți apartamentul în 3D', 'Choose an apartment in 3D'],
  'hero.plans': ['Планировки и цены', 'Planuri și prețuri', 'Layouts & prices'],
  'hero.live': ['Интерактивная 3D-модель дома: выбор квартиры на фасаде', 'Model 3D interactiv: alegerea apartamentului pe fațadă', 'Interactive 3D model: choose an apartment on the facade'],
  'hero.scroll': ['Листайте', 'Derulați', 'Scroll'],
  'intro.n': ['О проекте', 'Despre proiect', 'About the project'],
  'intro.text': ['Altair Residence — 10-этажный жилой дом на 36 квартир в секторе Ботаника, в 15 минутах от центра Кишинёва.', 'Altair Residence este o clădire locativă cu 10 etaje și 36 de apartamente în sectorul Botanica, la 15 minute de centrul Chișinăului.', 'Altair Residence is a 10-storey building with 36 apartments in the Botanica district, 15 minutes from central Chișinău.'],
  'intro.p': ['Монолитный железобетонный каркас, наружные стены из керамического блока с облицовкой клинкерным кирпичом. Квартиры сдаются с чистовой отделкой. На первом этаже — коммерческие помещения, во дворе — детская и спортивная площадки.', 'Structură monolită din beton armat, pereți exteriori din bloc ceramic placat cu cărămidă clinker. Apartamentele se predau cu finisaj complet. La parter — spații comerciale, în curte — locuri de joacă și teren de sport.', 'Monolithic reinforced-concrete frame; exterior walls of ceramic block faced with clinker brick. Apartments are delivered fully finished. Retail units on the ground floor; playground and sports area in the courtyard.'],
  'fig.apts': ['квартир', 'apartamente', 'apartments'],
  'fig.court': ['площадь благоустроенного двора', 'suprafața curții amenajate', 'landscaped courtyard'],
  'fig.ceil': ['высота потолков', 'înălțimea tavanelor', 'ceiling height'],
  'fig.done': ['ввод в эксплуатацию', 'dare în exploatare', 'completion'],
  'ch1.n': ['01 — Архитектура', '01 — Arhitectură', '01 — Architecture'],
  'ch1.h': ['Дом в 10 этажей', 'Clădire cu 10 etaje', 'A 10-storey building'],
  'ch1.p1': ['Четыре квартиры на этаже, два лифта, отдельная колясочная. Окна квартир выходят во двор, на парк или на город.', 'Patru apartamente pe etaj, două ascensoare, cameră separată pentru cărucioare. Ferestrele dau spre curte, parc sau oraș.', 'Four apartments per floor, two lifts and a separate pram room. Windows face the courtyard, the park or the city.'],
  'ch1.p2': ['У каждой квартиры есть балкон или лоджия. Первый этаж занимают магазины и офис продаж, на крыше — общая терраса для жителей.', 'Fiecare apartament are balcon sau logie. La parter se află magazine și oficiul de vânzări, pe acoperiș — o terasă comună pentru locatari.', 'Every apartment has a balcony or loggia. The ground floor houses shops and the sales office; the roof has a shared terrace for residents.'],
  'cap.facade': ['Фасад со стороны улицы', 'Fațada dinspre stradă', 'Street facade'],
  'cap.court': ['Фасад со стороны двора', 'Fațada dinspre curte', 'Courtyard facade'],
  'cap.building': ['Торцевой фасад', 'Fațada laterală', 'Side facade'],
  'eve.h': ['Архитектурная подсветка', 'Iluminat arhitectural', 'Architectural lighting'],
  'eve.p': ['Фасад, входные группы и двор освещаются в тёмное время суток. Территория под видеонаблюдением, доступ во двор — по ключу.', 'Fațada, intrările și curtea sunt iluminate pe timp de noapte. Teritoriul este supravegheat video, accesul în curte — cu cheie.', 'The facade, entrances and courtyard are lit after dark. The grounds are under CCTV; courtyard access is by key.'],
  'eve.btn': ['Посмотреть дом вечером в 3D', 'Vedeți casa seara în 3D', 'See the building at night in 3D'],
  'ch2.n': ['02 — Характеристики', '02 — Caracteristici', '02 — Specifications'],
  'ch2.h': ['Технические характеристики дома', 'Caracteristicile tehnice ale clădirii', 'Building specifications'],
  'spec.frame': ['Конструктив', 'Structură', 'Structure'],
  'spec.frameV': ['Монолитный железобетонный каркас', 'Cadru monolit din beton armat', 'Monolithic reinforced-concrete frame'],
  'spec.walls': ['Наружные стены', 'Pereți exteriori', 'Exterior walls'],
  'spec.wallsV': ['Керамический блок, утеплитель, клинкерный кирпич', 'Bloc ceramic, termoizolație, cărămidă clinker', 'Ceramic block, insulation, clinker brick'],
  'spec.windows': ['Окна', 'Ferestre', 'Windows'],
  'spec.windowsV': ['Алюминиевый профиль, двухкамерный стеклопакет', 'Profil din aluminiu, geam termopan cu două camere', 'Aluminium frames, triple glazing'],
  'spec.ceilV': ['2,7 м', '2,7 m', '2.7 m'],
  'spec.lifts': ['Лифты', 'Ascensoare', 'Lifts'],
  'spec.liftsV': ['2 бесшумных лифта, грузоподъёмность 630 и 1000 кг', '2 ascensoare silențioase, 630 și 1000 kg', '2 quiet lifts, 630 and 1,000 kg'],
  'spec.heat': ['Отопление', 'Încălzire', 'Heating'],
  'spec.heatV': ['Индивидуальный газовый котёл в каждой квартире', 'Centrală termică individuală pe gaz în fiecare apartament', 'Individual gas boiler in every apartment'],
  'spec.finish': ['Отделка', 'Finisaj', 'Finishing'],
  'spec.finishV': ['Чистовая: ламинат, плитка, сантехника, межкомнатные двери', 'Complet: laminat, faianță, obiecte sanitare, uși interioare', 'Full: laminate, tiles, sanitaryware, interior doors'],
  'spec.parking': ['Паркинг', 'Parcare', 'Parking'],
  'spec.parkingV': ['Подземный, 40 машино-мест', 'Subterană, 40 de locuri', 'Underground, 40 spaces'],
  'spec.storage': ['Кладовые', 'Boxe', 'Storage'],
  'spec.storageV': ['В подвальном этаже, от 3 м²', 'La subsol, de la 3 m²', 'In the basement, from 3 m²'],
  'spec.security': ['Безопасность', 'Securitate', 'Security'],
  'spec.securityV': ['Видеонаблюдение, домофон, закрытый двор', 'Supraveghere video, interfon, curte închisă', 'CCTV, intercom, gated courtyard'],
  'ch3.n': ['03 — Интерьеры', '03 — Interioare', '03 — Interiors'],
  'ch3.h': ['Квартиры с отделкой', 'Apartamente finisate', 'Finished apartments'],
  'ch3.p': ['Пример интерьеров в квартирах с чистовой отделкой. Каждую квартиру можно осмотреть в 3D-модели.', 'Exemple de interioare în apartamentele cu finisaj complet. Fiecare apartament poate fi vizualizat în modelul 3D.', 'Sample interiors of fully finished apartments. Every apartment can be viewed in the 3D model.'],
  'g.living': ['Гостиная', 'Living', 'Living room'],
  'g.living.p': ['Гостиная в 2-комнатной квартире, 19 м²', 'Living în apartament cu 2 camere, 19 m²', 'Living room in a two-room apartment, 19 m²'],
  'g.kitchen': ['Кухня', 'Bucătărie', 'Kitchen'],
  'g.kitchen.p': ['Кухня 14,6 м² с окном', 'Bucătărie de 14,6 m² cu fereastră', 'Kitchen, 14.6 m², with a window'],
  'g.dining': ['Кухня-гостиная', 'Bucătărie-living', 'Kitchen-living room'],
  'g.dining.p': ['Объединённая зона в студии и 1-комнатной квартире', 'Zonă comună în garsonieră și apartamentul cu 1 cameră', 'Open-plan area in studios and one-room apartments'],
  'g.bedroom': ['Спальня', 'Dormitor', 'Bedroom'],
  'g.bedroom.p': ['Спальня 20 м² с гардеробом', 'Dormitor de 20 m² cu dulap', 'Bedroom, 20 m², with a wardrobe'],
  'g.bedroom2': ['Вторая спальня', 'Al doilea dormitor', 'Second bedroom'],
  'g.bedroom2.p': ['Спальня в 3-комнатной квартире, 17,9 м²', 'Dormitor în apartamentul cu 3 camere, 17,9 m²', 'Bedroom in a three-room apartment, 17.9 m²'],
  'g.bath': ['Ванная', 'Baie', 'Bathroom'],
  'g.bath.p': ['Ванная комната с душевой и плиткой', 'Baie cu duș și faianță', 'Bathroom with a shower and tiling'],
  'int.open': ['Смотреть в 3D', 'Vedeți în 3D', 'View in 3D'],
  'ch4.n': ['04 — Квартиры', '04 — Apartamente', '04 — Apartments'],
  'ch4.h': ['Планировки и цены', 'Planuri și prețuri', 'Layouts & prices'],
  'res.type': ['Тип', 'Tip', 'Type'],
  'res.area': ['Площадь', 'Suprafață', 'Area'],
  'res.price': ['Цена от', 'Preț de la', 'From'],
  'res.free': ['Свободно', 'Disponibile', 'Available'],
  'res.of': ['{a} из {b}', '{a} din {b}', '{a} of {b}'],
  'res.view': ['Смотреть в 3D', 'Vedeți în 3D', 'View in 3D'],
  'res.floors': ['{a}–{b} этажи', 'etajele {a}–{b}', 'floors {a}–{b}'],
  'ch5.n': ['05 — Расположение', '05 — Amplasare', '05 — Location'],
  'ch5.h': ['Всё необходимое рядом', 'Totul este aproape', 'Everything nearby'],
  'ch5.p': ['Дом расположен в секторе Ботаника, на тихой улице рядом с парком. До центра города — 15 минут на машине, до аэропорта — 20 минут.', 'Clădirea se află în sectorul Botanica, pe o stradă liniștită lângă parc. Până în centrul orașului — 15 minute cu mașina, până la aeroport — 20 de minute.', 'The building stands on a quiet street in the Botanica district, next to the park. The city centre is 15 minutes by car, the airport 20 minutes.'],
  'place.bus': ['Остановка общественного транспорта', 'Stația de transport public', 'Public transport stop'],
  'place.kg': ['Детский сад', 'Grădiniță', 'Kindergarten'],
  'place.school': ['Школа', 'Școală', 'School'],
  'place.shop': ['Супермаркет', 'Supermarket', 'Supermarket'],
  'place.park': ['Парк', 'Parc', 'Park'],
  'place.med': ['Поликлиника', 'Policlinică', 'Medical centre'],
  'place.mall': ['Торговый центр', 'Centru comercial', 'Shopping centre'],
  'place.center': ['Центр города', 'Centrul orașului', 'City centre'],
  'dist.m': ['{n} м', '{n} m', '{n} m'],
  'dist.km': ['{n} км', '{n} km', '{n} km'],
  'dist.walk': ['{n} мин пешком', '{n} min pe jos', '{n} min walk'],
  'dist.car': ['{n} мин на машине', '{n} min cu mașina', '{n} min by car'],
  'map.park': ['Парк', 'Parc', 'Park'],
  'map.min': ['{n} мин', '{n} min', '{n} min'],
  'ch6.n': ['06 — Ипотека', '06 — Credit ipotecar', '06 — Mortgage'],
  'ch6.h': ['Расчёт ежемесячного платежа', 'Calculul ratei lunare', 'Monthly payment calculator'],
  'calc.perMonth': ['в месяц', 'pe lună', 'per month'],
  'calc.price': ['Стоимость квартиры', 'Prețul apartamentului', 'Property price'],
  'calc.down': ['Первоначальный взнос', 'Avans', 'Down payment'],
  'calc.term': ['Срок', 'Termen', 'Term'],
  'calc.loan': ['Сумма кредита', 'Suma creditului', 'Loan amount'],
  'calc.over': ['Переплата', 'Total dobândă', 'Total interest'],
  'calc.income': ['Рекомендуемый доход', 'Venit recomandat', 'Recommended income'],
  'calc.cta': ['Получить консультацию', 'Solicitați o consultație', 'Request a consultation'],
  'calc.note': ['Расчёт носит информационный характер и не является публичной офертой.', 'Calculul are caracter informativ și nu constituie ofertă publică.', 'This calculation is for information only and is not a public offer.'],
  'prog.state': ['Государственная программа', 'Program de stat', 'State programme'],
  'prog.dev': ['От застройщика', 'De la dezvoltator', 'Developer offer'],
  'prog.std': ['Стандартная', 'Standard', 'Standard'],
  'ch7.n': ['07 — Ход строительства', '07 — Mersul construcției', '07 — Construction progress'],
  'ch7.h': ['Строительство по графику', 'Construcție conform graficului', 'Construction on schedule'],
  'ch7.total': ['общая готовность', 'grad general de finalizare', 'overall progress'],
  'st.1': ['Фундамент', 'Fundația', 'Foundations'],
  'st.2': ['Монолитный каркас', 'Structura monolită', 'Concrete frame'],
  'st.3': ['Фасад и окна', 'Fațada și ferestrele', 'Facade & windows'],
  'st.4': ['Инженерные сети', 'Rețele inginerești', 'Building services'],
  'st.5': ['Отделка квартир', 'Finisarea apartamentelor', 'Interior finishing'],
  'st.6': ['Благоустройство', 'Amenajarea curții', 'Landscaping'],
  'st.done': ['завершено', 'finalizat', 'completed'],
  q: ['{q} кв. {y}', 'Trim. {q} {y}', 'Q{n} {y}'],
  'ct.n': ['Офис продаж', 'Oficiul de vânzări', 'Sales office'],
  'ct.h': ['Контакты', 'Contacte', 'Contacts'],
  'ct.p': ['Офис продаж расположен на первом этаже дома. Менеджеры проведут показ шоурума и ответят на вопросы по покупке и ипотеке.', 'Oficiul de vânzări se află la parterul clădirii. Managerii vă vor prezenta showroom-ul și vor răspunde la întrebări despre achiziție și credit.', 'The sales office is on the ground floor of the building. Our managers will show you the showroom and answer questions about purchase and mortgages.'],
  'ct.address': ['Адрес', 'Adresa', 'Address'],
  'ct.phone': ['Телефон', 'Telefon', 'Phone'],
  'ct.hours': ['Часы работы', 'Program', 'Opening hours'],
  'ct.hoursV': ['Пн–Сб 9:00–19:00, Вс 10:00–16:00', 'Lu–Sâ 9:00–19:00, Du 10:00–16:00', 'Mon–Sat 9:00–19:00, Sun 10:00–16:00'],
  'form.name': ['Имя', 'Nume', 'Name'],
  'form.namePh': ['Ваше имя', 'Numele dvs.', 'Your name'],
  'form.phone': ['Телефон', 'Telefon', 'Phone'],
  'form.type': ['Интересует', 'Mă interesează', 'Interested in'],
  'form.agree': ['Согласен на обработку персональных данных', 'Sunt de acord cu prelucrarea datelor personale', 'I agree to the processing of my personal data'],
  'form.send': ['Отправить заявку', 'Trimiteți cererea', 'Send request'],
  'form.err': ['Проверьте имя, телефон и согласие на обработку данных.', 'Verificați numele, telefonul și acordul privind datele.', 'Please check your name, phone and consent.'],
  'form.ok': ['Спасибо, {name}! Это демо-версия — заявка никуда не отправлена; в рабочем проекте здесь подключается CRM.', 'Mulțumim, {name}! Aceasta este o versiune demo — cererea nu a fost trimisă; în proiectul real aici se conectează un CRM.', 'Thank you, {name}! This is a demo — nothing was sent; in production this connects to a CRM.'],
  'foot.note': ['Демонстрационный проект для портфолио. Дом, адрес, цены, сроки и контакты вымышлены. Фотографии интерьеров и фасадов — Unsplash (лицензия Unsplash), используются как иллюстрации.', 'Proiect demonstrativ pentru portofoliu. Clădirea, adresa, prețurile, termenele și contactele sunt fictive. Fotografiile interioarelor și fațadelor — Unsplash (licența Unsplash), folosite ca ilustrații.', 'A portfolio demo project. The building, address, prices, dates and contacts are fictional. Interior and facade photos are from Unsplash (Unsplash License), used as illustrations.'],
  'foot.open': ['Открыть 3D-модель', 'Deschideți modelul 3D', 'Open the 3D model'],
  'pl.years': [
    { one: 'год', few: 'года', many: 'лет', other: 'года' },
    { one: 'an', few: 'ani', other: 'de ani' },
    { one: 'year', other: 'years' },
  ],
});

const $ = (id) => document.getElementById(id);
const site = $('site');
const apts = buildApartments();
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const app = () => window.__app;

// ---------------------------------------------------------------------------
// Режимы: сайт ↔ 3D
// ---------------------------------------------------------------------------
let siteScroll = 0;
function enter3D(hash, { evening = false } = {}) {
  const a = app();
  if (!a) return;
  siteScroll = site.scrollTop;
  document.body.classList.remove('site-mode', 'menu-open');
  window.__pause3d = false;
  a.applyHero();
  a.syncView();
  if (evening) a.setEvening(true);
  history.pushState({ depth: (history.state?.depth || 0) + 1 }, '', hash);
  a.route(hash === '#3d' ? '' : hash);
  if (hash === '#3d') a.showGuide();
}
function exitTo3DSite() {
  document.body.classList.add('site-mode');
  app()?.applyHero();
  app()?.syncView();
  site.scrollTop = siteScroll;
  updatePause();
}
window.__site = {
  exit() {
    history.pushState({ depth: (history.state?.depth || 0) + 1 }, '', location.pathname + location.search);
    exitTo3DSite();
  },
};
addEventListener('popstate', () => {
  if (!location.hash) exitTo3DSite();
  else if (document.body.classList.contains('site-mode')) {
    document.body.classList.remove('site-mode');
    app()?.applyHero();
    window.__pause3d = false;
  }
});
function initialMode() {
  const h = location.hash;
  if (h === '#3d' || h.startsWith('#kv-')) {
    document.body.classList.remove('site-mode');
    app()?.applyHero();
    app()?.syncView();
  }
}

document.addEventListener('click', (e) => {
  const o = e.target.closest('[data-open3d]');
  if (o) {
    e.preventDefault();
    enter3D(o.dataset.open3d);
    return;
  }
  const s = e.target.closest('[data-scroll]');
  if (s && site.contains(s)) {
    e.preventDefault();
    const target = $(s.dataset.scroll);
    if (target) site.scrollTo({ top: s.dataset.scroll === 'hero' ? 0 : target.offsetTop - 64, behavior: 'smooth' });
    document.body.classList.remove('menu-open');
  }
});
$('eveBtn').addEventListener('click', () => enter3D('#3d', { evening: true }));
$('xBurger').addEventListener('click', () => document.body.classList.toggle('menu-open'));

// ---------------------------------------------------------------------------
// Шапка, язык, пауза 3D ниже первого экрана
// ---------------------------------------------------------------------------
function updatePause() {
  window.__pause3d = document.body.classList.contains('site-mode') && site.scrollTop > innerHeight * 1.02;
}
site.addEventListener(
  'scroll',
  () => {
    $('xHead').classList.toggle('solid', site.scrollTop > innerHeight * 0.6);
    updatePause();
  },
  { passive: true }
);
function renderLang() {
  $('xLang').innerHTML = LANGS.map(([code, label, full]) => `<button class="${code === getLang() ? 'on' : ''}" data-lang="${code}" title="${full}">${label}</button>`).join('');
}
$('xLang').addEventListener('click', (e) => {
  const b = e.target.closest('[data-lang]');
  if (b) setLang(b.dataset.lang);
});

// ---------------------------------------------------------------------------
// Фотографии (Unsplash, встроены в сборку)
// ---------------------------------------------------------------------------
const tourApt = apts.find((a) => a.layout.id === 'k3' && a.floor === 6) || apts.find((a) => a.layout.id === 'k3');
function applyPhotos() {
  document.querySelectorAll('[data-shot]').forEach((el) => {
    const url = PHOTOS[el.dataset.shot];
    if (!url) return;
    el.style.backgroundImage = `url(${url})`;
    el.classList.add('ready');
  });
}

// ---------------------------------------------------------------------------
// Блоки, зависящие от языка
// ---------------------------------------------------------------------------
function renderFigures() {
  $('figures').innerHTML = [
    ['36', t('fig.apts')],
    [`${num(1200)} ${t('unit.m2')}`, t('fig.court')],
    [`${num(2.7, 1)} ${t('unit.m')}`, t('fig.ceil')],
    [BUILDING.delivery, t('fig.done')],
  ]
    .map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`)
    .join('');
}

const SPECS = [
  ['spec.frame', 'spec.frameV'],
  ['spec.walls', 'spec.wallsV'],
  ['spec.windows', 'spec.windowsV'],
  ['spec.ceiling', 'spec.ceilV'],
  ['spec.lifts', 'spec.liftsV'],
  ['spec.heat', 'spec.heatV'],
  ['spec.finish', 'spec.finishV'],
  ['spec.parking', 'spec.parkingV'],
  ['spec.storage', 'spec.storageV'],
  ['spec.security', 'spec.securityV'],
];
function renderSpecs() {
  $('specsList').innerHTML = SPECS.map(([k, v]) => `<div><dt>${t(k)}</dt><dd>${t(v)}</dd></div>`).join('');
}

// фото → какая комната открывается в 3D
const ROOMS = [
  ['living', 'living'],
  ['kitchen', 'kitchen'],
  ['dining', 'living'],
  ['bedroom', 'bedroom'],
  ['bedroom2', 'kids'],
  ['bath', 'bath'],
];
function renderGallery() {
  $('gallery').innerHTML = ROOMS.map(
    ([id, room], i) => `<figure class="x-slide">
      <div class="x-img ready" data-shot="${id}" style="background-image:url(${PHOTOS[id]})"></div>
      <figcaption><span class="x-slide-n">0${i + 1}</span><b>${t('g.' + id)}</b><span>${t('g.' + id + '.p')}</span><button class="x-link" data-open3d="#kv-${tourApt.number}/${room}">${t('int.open')} →</button></figcaption>
    </figure>`
  ).join('');
}
const gal = $('gallery');
const slideW = () => (gal.querySelector('.x-slide')?.getBoundingClientRect().width || 400) + 24;
$('galPrev').addEventListener('click', () => gal.scrollBy({ left: -slideW(), behavior: 'smooth' }));
$('galNext').addEventListener('click', () => gal.scrollBy({ left: slideW(), behavior: 'smooth' }));
gal.addEventListener(
  'scroll',
  () => {
    const i = Math.min(ROOMS.length, Math.round(gal.scrollLeft / slideW()) + 1);
    $('galCount').textContent = `0${i} / 0${ROOMS.length}`;
  },
  { passive: true }
);

// план квартиры рисуется из тех же данных, что и 3D
function planSVG(L) {
  const maxZ = Math.max(...L.rooms_.map((r) => r.rect[3]));
  const pad = 0.5;
  const rooms = L.rooms_
    .map((r) => {
      const [x0, z0, x1, z1] = r.rect;
      const w = x1 - x0;
      const d = z1 - z0;
      const label = w > 1.7 && d > 1.3 ? `<text x="${x0 + w / 2}" y="${z0 + d / 2}" class="pn">${esc(roomName(r))}</text><text x="${x0 + w / 2}" y="${z0 + d / 2 + 0.45}" class="pa">${num(roomArea(r), 1)}</text>` : '';
      return `<rect x="${x0}" y="${z0}" width="${w}" height="${d}" class="${r.type === 'balcony' ? 'pbal' : 'proom'}"/>${label}`;
    })
    .join('');
  const line = (o, cls) => (o.axis === 'z' ? `<line x1="${o.from}" y1="${o.at}" x2="${o.to}" y2="${o.at}" class="${cls}"/>` : `<line x1="${o.at}" y1="${o.from}" x2="${o.at}" y2="${o.to}" class="${cls}"/>`);
  const ops = L.openings.map((o) => line(o, o.type === 'window' || o.type === 'balconyDoor' ? 'pwin' : 'pdoor')).join('');
  return `<svg viewBox="${-pad} ${-pad} ${L.W + pad * 2} ${maxZ + pad * 2}" role="img" aria-label="${esc(L.title)}">${rooms}${ops}</svg>`;
}
const ORDER = ['st', 'k1', 'k2', 'k3'];
let curPlan = 'k2';
function renderResidences() {
  const rows = ORDER.map((id) => {
    const list = apts.filter((a) => a.layout.id === id);
    const fr = list.filter((a) => a.status === 'free');
    const from = Math.min(...(fr.length ? fr : list).map((a) => a.price));
    return { id, L: LAYOUTS[id], list, fr, from, demo: (fr[0] || list[0]).number };
  });
  $('resTable').innerHTML = `<div class="x-tr x-th"><span>${t('res.type')}</span><span>${t('res.area')}</span><span>${t('res.price')}</span><span>${t('res.free')}</span></div>${rows
    .map(
      (r) => `<button class="x-tr ${r.id === curPlan ? 'on' : ''}" data-plan="${r.id}">
        <span class="x-td-type">${esc(t('tab.' + r.id))}</span>
        <span>${area(r.list[0].area)}</span>
        <span>${money(r.from)}</span>
        <span>${t('res.of', { a: r.fr.length, b: r.list.length })}</span>
      </button>`
    )
    .join('')}`;
  const r = rows.find((x) => x.id === curPlan);
  $('resPlan').innerHTML = `<div class="x-plan-top"><b>${esc(r.L.title)}</b><span>${t('res.floors', { a: 2, b: BUILDING.floors })}</span></div>
    <div class="x-plan-svg">${planSVG(r.L)}</div>
    <div class="x-plan-foot"><span>${area(r.list[0].area)} · ${money(r.from)}</span><button class="x-btn x-btn-dark" data-open3d="#kv-${r.demo}">${t('res.view')}</button></div>`;
}
function pickPlan(e) {
  const b = e.target.closest('[data-plan]');
  if (!b || b.dataset.plan === curPlan) return;
  if (e.type === 'pointerover' && matchMedia('(pointer: coarse)').matches) return;
  curPlan = b.dataset.plan;
  renderResidences();
}
$('resTable').addEventListener('click', pickPlan);
$('resTable').addEventListener('pointerover', pickPlan);

// инфраструктура: [ключ, расстояние в метрах, минут, способ, цвет, x, y на схеме]
const PLACES = [
  ['place.bus', 150, 2, 'walk', '#c06a52', 285, 318],
  ['place.kg', 200, 3, 'walk', '#c9a04f', 150, 215],
  ['place.shop', 300, 4, 'walk', '#9a7fc0', 300, 270],
  ['place.school', 450, 6, 'walk', '#c9a04f', 120, 150],
  ['place.park', 600, 8, 'walk', '#6f9a63', 330, 140],
  ['place.med', 900, 12, 'walk', '#6aaa98', 380, 390],
  ['place.mall', 1800, 5, 'car', '#6d8fb3', 70, 70],
  ['place.center', 6500, 15, 'car', '#8b857b', 440, 40],
];
const dist = (m) => (m >= 1000 ? t('dist.km', { n: num(m / 1000, 1) }) : t('dist.m', { n: m }));
function renderLocation() {
  $('places').innerHTML = PLACES.map(([k, m, min, how, c]) => `<li><i style="background:${c}"></i><b>${dist(m)}</b><p>${t(k)}</p><span>${t('dist.' + how, { n: min })}</span></li>`).join('');
  $('map').innerHTML = `<svg viewBox="0 0 480 460" role="img" aria-label="${esc(t('nav.location'))}">
    <rect width="480" height="460" fill="#24221f"/>
    <path d="M270 70 C 340 50 420 80 440 150 C 455 210 400 230 350 210 C 300 195 270 160 270 70Z" fill="#33402f"/>
    <path d="M-10 330 C 120 300 300 360 490 320" stroke="#38352f" stroke-width="26" fill="none"/>
    <path d="M200 -10 L 230 470" stroke="#38352f" stroke-width="18"/>
    <path d="M60 -10 C 90 120 70 260 120 470" stroke="#2f2c28" stroke-width="12" fill="none"/>
    <path d="M-10 190 L 490 230" stroke="#2f2c28" stroke-width="10"/>
    ${[0, 1, 2].map((i) => `<circle cx="225" cy="245" r="${70 + i * 70}" fill="none" stroke="#b08d57" stroke-opacity="${0.55 - i * 0.15}" stroke-dasharray="2 6"/>`).join('')}
    <text x="360" y="175" fill="#a9bf98" font-size="15" font-style="italic" font-family="Cormorant Garamond, serif">${esc(t('map.park'))}</text>
    ${PLACES.map(([, , , , c, x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${c}"/><circle cx="${x}" cy="${y}" r="3" fill="#ece6dc"/>`).join('')}
    <circle cx="225" cy="245" r="26" fill="#b08d57" opacity=".22"/><circle cx="225" cy="245" r="13" fill="#b08d57"/>
    <text x="225" y="250" text-anchor="middle" fill="#191816" font-size="14" font-weight="700" font-family="Cormorant Garamond, serif">A</text>
    ${[5, 10, 15].map((m, i) => `<text x="${232 + i * 52}" y="${300 + i * 56}" fill="#8b857b" font-size="11">${esc(t('map.min', { n: m }))}</text>`).join('')}
  </svg>`;
}

// ипотека
const PROGRAMS = [
  ['prog.state', 5],
  ['prog.dev', 3.9],
  ['prog.std', 8.5],
];
let rate = 5;
function renderPrograms() {
  $('programs').innerHTML = PROGRAMS.map(([k, r]) => `<button class="${r === rate ? 'on' : ''}" data-rate="${r}">${t(k)} <small>${num(r, 1)}%</small></button>`).join('');
}
$('programs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-rate]');
  if (!b) return;
  rate = +b.dataset.rate;
  renderPrograms();
  calc();
});
function calc() {
  const price = +$('cPrice').value;
  const down = +$('cDown').value;
  const term = +$('cTerm').value;
  const loan = price * (1 - down / 100);
  const m = rate / 100 / 12;
  const n = term * 12;
  const pay = (loan * m) / (1 - Math.pow(1 + m, -n));
  $('cPriceV').textContent = money(price);
  $('cDownV').textContent = `${down}% · ${money((price * down) / 100)}`;
  $('cTermV').textContent = `${term} ${tn('pl.years', term)}`;
  $('cPay').textContent = money(Math.round(pay));
  $('cLoan').textContent = money(loan);
  $('cOver').textContent = money(pay * n - loan);
  $('cIncome').textContent = money(Math.round((pay * 2) / 50) * 50);
  for (const id of ['cPrice', 'cDown', 'cTerm']) {
    const el = $(id);
    el.style.setProperty('--p', `${((el.value - el.min) / (el.max - el.min)) * 100}%`);
  }
}
['cPrice', 'cDown', 'cTerm'].forEach((id) => $(id).addEventListener('input', calc));
$('cPrice').value = Math.round(apts.find((a) => a.layout.id === 'k2').price / 1000) * 1000;

// ход строительства
const STAGES = [
  ['st.1', 100, 1, 2026],
  ['st.2', 100, 3, 2026],
  ['st.3', 72, 1, 2027],
  ['st.4', 55, 2, 2027],
  ['st.5', 30, 3, 2027],
  ['st.6', 12, 4, 2027],
];
const ROMAN = ['I', 'II', 'III', 'IV'];
function renderTimeline() {
  const total = Math.round(STAGES.reduce((s, x) => s + x[1], 0) / STAGES.length);
  $('buildTotal').textContent = `${total}%`;
  $('timeline').innerHTML = STAGES.map(
    ([k, p, q, y]) => `<div class="x-stage ${p === 100 ? 'done' : ''}">
      <span class="x-dot"></span>
      <small>${t('q', { q: ROMAN[q - 1], n: q, y })}</small>
      <b>${t(k)}</b>
      <span class="x-pct">${p === 100 ? t('st.done') : p + '%'}</span>
      <span class="x-bar"><i style="--w:${p}%"></i></span>
    </div>`
  ).join('');
}

// форма (демо: данные никуда не отправляются)
function renderFormOptions() {
  const sel = $('fType');
  const v = sel.value;
  sel.innerHTML = ORDER.map((id) => `<option value="${id}">${esc(LAYOUTS[id].title)}</option>`).join('');
  sel.value = v || 'k2';
}
$('leadForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('fName').value.trim();
  const phone = $('fPhone').value.replace(/\D/g, '');
  const msg = $('formMsg');
  msg.hidden = false;
  if (!name || phone.length < 8 || !$('fAgree').checked) {
    msg.className = 'x-form-msg err';
    msg.textContent = t('form.err');
    return;
  }
  msg.className = 'x-form-msg ok';
  msg.textContent = t('form.ok', { name });
  e.target.reset();
  $('fAgree').checked = true;
});

// ---------------------------------------------------------------------------
// Появление при прокрутке
// ---------------------------------------------------------------------------
const io = new IntersectionObserver(
  (entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      en.target.classList.add('in');
      io.unobserve(en.target);
    }
  },
  { root: site, threshold: 0.12 }
);
const observe = () => document.querySelectorAll('.rv:not(.in)').forEach((el) => io.observe(el));

function renderAll() {
  applyStatic();
  renderLang();
  renderFigures();
  renderSpecs();
  renderGallery();
  applyPhotos();
  renderResidences();
  renderLocation();
  renderPrograms();
  calc();
  renderTimeline();
  renderFormOptions();
  observe();
}
renderAll();
addEventListener('langchange', renderAll);
// 3D-движок может загрузиться раньше или позже этого модуля
if (window.__app) initialMode();
else addEventListener('app-ready', initialMode, { once: true });
