import './site.css';
import { LAYOUTS, BUILDING, buildApartments, roomArea, roomName } from './data.js';
import { t, tn, addDict, setLang, getLang, LANGS, applyStatic, money, num, area } from './i18n.js';

// ---------------------------------------------------------------------------
// Тексты лендинга: [русский, румынский, английский]
// ---------------------------------------------------------------------------
addDict({
  'nav.arch': ['Архитектура', 'Arhitectură', 'Architecture'],
  'nav.interiors': ['Интерьеры', 'Interioare', 'Interiors'],
  'nav.residences': ['Квартиры', 'Apartamente', 'Residences'],
  'nav.location': ['Район', 'Zona', 'Location'],
  'nav.mortgage': ['Ипотека', 'Credit', 'Mortgage'],
  'nav.contact': ['Контакты', 'Contact', 'Contact'],
  'cta.3d': ['Дом в 3D', 'Casa în 3D', 'Explore in 3D'],
  'hero.tag': ['Клубный дом на 36 квартир', 'Casă-club cu 36 de apartamente', 'A boutique building of 36 residences'],
  'hero.lead': ['Кирпич, термодерево и бронза. Двор без машин, терраса на крыше и парк в семи минутах пешком.', 'Cărămidă, lemn termotratat și bronz. Curte fără mașini, terasă pe acoperiș și parcul la șapte minute de mers pe jos.', 'Brick, thermowood and bronze. A car-free courtyard, a rooftop terrace and the park a seven-minute walk away.'],
  'hero.choose': ['Выбрать квартиру в 3D', 'Alegeți apartamentul în 3D', 'Choose a residence in 3D'],
  'hero.plans': ['Планировки и цены', 'Planuri și prețuri', 'Layouts & prices'],
  'hero.live': ['Живая 3D-модель — можно зайти в любую квартиру', 'Model 3D interactiv — puteți intra în orice apartament', 'Live 3D model — step inside any residence'],
  'hero.scroll': ['Листайте', 'Derulați', 'Scroll'],
  'intro.text': ['Тридцать шесть квартир. Четыре соседа на&nbsp;этаже. <em>Материалы, которые красиво стареют</em>, — и&nbsp;тишина, которой так не&nbsp;хватает в&nbsp;большом городе.', 'Treizeci și șase de apartamente. Patru vecini pe etaj. <em>Materiale care îmbătrânesc frumos</em> — și liniștea care lipsește atât de mult într-un oraș mare.', 'Thirty-six residences. Four neighbours per floor. <em>Materials that age beautifully</em> — and the quiet a big city so often lacks.'],
  'fig.apts': ['квартир', 'apartamente', 'residences'],
  'fig.court': ['двор без машин', 'curte fără mașini', 'car-free courtyard'],
  'fig.ceil': ['высота потолков', 'înălțimea tavanelor', 'ceiling height'],
  'fig.done': ['сдача дома', 'finalizare', 'completion'],
  'ch1.n': ['01 — Архитектура', '01 — Arhitectură', '01 — Architecture'],
  'ch1.h': ['Три материала, один характер', 'Trei materiale, un singur caracter', 'Three materials, one character'],
  'ch1.p1': ['Цоколь облицован клинкерным кирпичом, светлый «ствол» дома разбит вертикальными ламелями, а последний этаж одет в графит и бронзу.', 'Soclul este placat cu cărămidă clinker, corpul luminos al clădirii este ritmat de lamele verticale, iar ultimul etaj este îmbrăcat în grafit și bronz.', 'The base is clad in clinker brick, the light body of the building is set to the rhythm of vertical fins, and the top floor is dressed in graphite and bronze.'],
  'ch1.p2': ['Балконы отделаны термодеревом, у каждого — свой светильник. На крыше — терраса с перголой для жителей.', 'Balcoanele sunt finisate cu lemn termotratat și au fiecare propriul corp de iluminat. Pe acoperiș — o terasă cu pergolă pentru locatari.', 'Every balcony is lined with thermowood and has its own light. Up on the roof, a pergola terrace for residents.'],
  'cap.facade': ['Главный вход и портал из камня', 'Intrarea principală cu portal din piatră', 'Main entrance with a stone portal'],
  'cap.court': ['Двор с фонтаном и детской площадкой', 'Curtea cu fântână și loc de joacă', 'Courtyard with a fountain and playground'],
  'cap.roof': ['Терраса на крыше', 'Terasa de pe acoperiș', 'The rooftop terrace'],
  'eve.h': ['Вечером дом зажигается', 'Seara, casa se aprinde', 'At dusk, the building comes alight'],
  'eve.p': ['Подсветка фасада, тёплый свет балконов и фонари во дворе.', 'Iluminarea fațadei, lumina caldă a balcoanelor și felinarele din curte.', 'Facade lighting, warm balcony lights and lanterns in the courtyard.'],
  'eve.btn': ['Смотреть вечер в 3D', 'Vedeți seara în 3D', 'See it at dusk in 3D'],
  'ch2.n': ['02 — Материалы', '02 — Materiale', '02 — Materials'],
  'ch2.h': ['Их хочется потрогать', 'Te îndeamnă să le atingi', 'Made to be touched'],
  'mat.brick': ['Клинкерный кирпич', 'Cărămidă clinker', 'Clinker brick'],
  'mat.brick.p': ['Не боится мороза и не выгорает. Цоколь и торцы дома.', 'Rezistă la îngheț și nu se decolorează. Soclul și fațadele laterale.', 'Frost-proof and fade-free. Used on the base and side facades.'],
  'mat.wood': ['Термодерево', 'Lemn termotratat', 'Thermowood'],
  'mat.wood.p': ['Тёплая фактура балконов и козырька входа.', 'Textura caldă a balcoanelor și a copertinei de la intrare.', 'The warm texture of the balconies and entrance canopy.'],
  'mat.bronze': ['Бронзовый металл', 'Metal bronzat', 'Bronze metal'],
  'mat.bronze.p': ['Карниз, торцы плит и детали портала.', 'Cornișa, frontul plăcilor și detaliile portalului.', 'Cornice, slab edges and portal details.'],
  'mat.render': ['Светлая штукатурка', 'Tencuială deschisă', 'Light render'],
  'mat.render.p': ['Спокойный фон для окон и ламелей.', 'Un fundal calm pentru ferestre și lamele.', 'A calm backdrop for windows and fins.'],
  'ch3.n': ['03 — Интерьеры', '03 — Interioare', '03 — Interiors'],
  'ch3.h': ['Заходите — здесь уже живут', 'Intrați — aici deja se trăiește', 'Come in — it already feels like home'],
  'ch3.p': ['Все кадры — это та же 3D-модель. Любую комнату можно открыть и осмотреть от первого лица.', 'Toate imaginile provin din același model 3D. Orice cameră poate fi deschisă și explorată la persoana întâi.', 'Every image comes from the same 3D model. Open any room and look around in first person.'],
  'int.living': ['Диван у окна, стеллаж с книгами и выход на балкон', 'Canapea lângă fereastră, raft cu cărți și ieșire la balcon', 'A sofa by the window, a bookcase and a door to the balcony'],
  'int.kitchen': ['Чайник, кофемашина и стол, накрытый на четверых', 'Fierbător, espressor și o masă pusă pentru patru', 'Kettle, coffee machine and a table laid for four'],
  'int.bedroom': ['Комод с круглым зеркалом и плотные шторы', 'Comodă cu oglindă rotundă și draperii groase', 'A chest with a round mirror and heavy curtains'],
  'int.kids': ['Плюшевые мишки, глобус и место для уроков', 'Ursuleți de pluș, un glob și un colț pentru teme', 'Teddy bears, a globe and a homework corner'],
  'int.bath': ['Ванна со стеклянной шторкой и полотенцесушитель', 'Cadă cu paravan de sticlă și uscător de prosoape', 'A bathtub with a glass screen and a heated towel rail'],
  'int.balcony': ['Столик на двоих и вид на двор', 'Măsuță pentru doi cu priveliște spre curte', 'A table for two overlooking the courtyard'],
  'int.open': ['Войти в 3D', 'Intrați în 3D', 'Enter in 3D'],
  'ch4.n': ['04 — Квартиры', '04 — Apartamente', '04 — Residences'],
  'ch4.h': ['Четыре планировки', 'Patru planuri', 'Four layouts'],
  'res.type': ['Тип', 'Tip', 'Type'],
  'res.area': ['Площадь', 'Suprafață', 'Area'],
  'res.price': ['Цена от', 'Preț de la', 'From'],
  'res.free': ['Свободно', 'Disponibile', 'Available'],
  'res.of': ['{a} из {b}', '{a} din {b}', '{a} of {b}'],
  'res.view': ['Смотреть в 3D', 'Vedeți în 3D', 'View in 3D'],
  'res.floors': ['{a}–{b} этажи', 'etajele {a}–{b}', 'floors {a}–{b}'],
  'ch5.n': ['05 — Район', '05 — Zona', '05 — Location'],
  'ch5.h': ['Тихая улица в двух шагах от парка', 'O stradă liniștită lângă parc', 'A quiet street steps from the park'],
  'place.park': ['Парк «Сосновый»', 'Parcul „Pinilor”', 'Pine Park'],
  'place.school': ['Школа и детский сад', 'Școală și grădiniță', 'School & kindergarten'],
  'place.bus': ['Остановка транспорта', 'Stația de transport public', 'Public transport stop'],
  'place.mall': ['Торговый центр', 'Centru comercial', 'Shopping centre'],
  'place.med': ['Поликлиника', 'Policlinică', 'Medical centre'],
  'min.walk': ['мин пешком', 'min pe jos', 'min walk'],
  'min.car': ['мин на машине', 'min cu mașina', 'min by car'],
  'map.park': ['Парк', 'Parc', 'Park'],
  'map.min': ['{n} мин', '{n} min', '{n} min'],
  'ch6.n': ['06 — Ипотека', '06 — Credit ipotecar', '06 — Mortgage'],
  'ch6.h': ['Ваш ежемесячный платёж', 'Rata dumneavoastră lunară', 'Your monthly payment'],
  'calc.perMonth': ['в месяц', 'pe lună', 'per month'],
  'calc.price': ['Стоимость квартиры', 'Prețul apartamentului', 'Property price'],
  'calc.down': ['Первоначальный взнос', 'Avans', 'Down payment'],
  'calc.term': ['Срок', 'Termen', 'Term'],
  'calc.loan': ['Сумма кредита', 'Suma creditului', 'Loan amount'],
  'calc.over': ['Переплата', 'Total dobândă', 'Total interest'],
  'calc.income': ['Рекомендуемый доход', 'Venit recomandat', 'Recommended income'],
  'calc.cta': ['Получить одобрение', 'Obțineți aprobarea', 'Get pre-approved'],
  'calc.note': ['Расчёт примерный. Ставки в демо-версии условные.', 'Calcul orientativ. Dobânzile din versiunea demo sunt ilustrative.', 'An estimate only. Rates in this demo are illustrative.'],
  'prog.state': ['Государственная', 'Program de stat', 'State-backed'],
  'prog.dev': ['От застройщика', 'De la dezvoltator', 'Developer offer'],
  'prog.std': ['Стандартная', 'Standard', 'Standard'],
  'ch7.n': ['07 — Строительство', '07 — Construcție', '07 — Construction'],
  'ch7.h': ['Строим по графику', 'Construim conform graficului', 'Right on schedule'],
  'ch7.total': ['готовность дома', 'grad de finalizare', 'complete'],
  'st.1': ['Фундамент', 'Fundația', 'Foundations'],
  'st.2': ['Монолитный каркас', 'Structura monolită', 'Concrete frame'],
  'st.3': ['Фасад и окна', 'Fațada și ferestrele', 'Facade & windows'],
  'st.4': ['Инженерные сети', 'Rețele inginerești', 'Building services'],
  'st.5': ['Отделка квартир', 'Finisarea apartamentelor', 'Interior finishing'],
  'st.6': ['Благоустройство', 'Amenajarea curții', 'Landscaping'],
  'st.done': ['готово', 'finalizat', 'done'],
  q: ['{q} кв. {y}', 'Trim. {q} {y}', 'Q{n} {y}'],
  'ct.n': ['Офис продаж', 'Oficiul de vânzări', 'Sales gallery'],
  'ct.h': ['Приходите в гости', 'Vă așteptăm în vizită', 'Come and visit'],
  'ct.p': ['Покажем шоурум с отделкой, ответим на вопросы и угостим кофе.', 'Vă arătăm showroom-ul cu finisaje, răspundem la întrebări și vă servim o cafea.', 'See the finishes in our showroom, ask us anything — the coffee is on us.'],
  'ct.address': ['Адрес', 'Adresa', 'Address'],
  'ct.phone': ['Телефон', 'Telefon', 'Phone'],
  'ct.hours': ['Часы работы', 'Program', 'Opening hours'],
  'ct.hoursV': ['Ежедневно, 10:00–20:00', 'Zilnic, 10:00–20:00', 'Daily, 10:00–20:00'],
  'form.name': ['Имя', 'Nume', 'Name'],
  'form.namePh': ['Как к вам обращаться', 'Cum vă numiți', 'Your name'],
  'form.phone': ['Телефон', 'Telefon', 'Phone'],
  'form.type': ['Интересует', 'Mă interesează', 'Interested in'],
  'form.agree': ['Согласен на обработку персональных данных', 'Sunt de acord cu prelucrarea datelor personale', 'I agree to the processing of my personal data'],
  'form.send': ['Записаться на просмотр', 'Programați o vizionare', 'Book a viewing'],
  'form.err': ['Проверьте имя, телефон и согласие на обработку данных.', 'Verificați numele, telefonul și acordul privind datele.', 'Please check your name, phone and consent.'],
  'form.ok': ['Спасибо, {name}! Это демо-версия — заявка никуда не отправлена; в рабочем проекте здесь подключается CRM.', 'Mulțumim, {name}! Aceasta este o versiune demo — cererea nu a fost trimisă; în proiectul real aici se conectează un CRM.', 'Thank you, {name}! This is a demo — nothing was sent; in production this connects to a CRM.'],
  'foot.note': ['Демонстрационный проект для портфолио. Дом, цены, сроки и контакты вымышлены. 3D-модель, интерьеры и все изображения на странице созданы кодом прямо в браузере.', 'Proiect demonstrativ pentru portofoliu. Clădirea, prețurile, termenele și contactele sunt fictive. Modelul 3D, interioarele și toate imaginile de pe pagină sunt generate de cod direct în browser.', 'A portfolio demo project. The building, prices, dates and contacts are fictional. The 3D model, interiors and every image on this page are generated by code right in the browser.'],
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
  }
  renderStrips();
  startShots();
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
// «Фотографии» — кадры, отрендеренные тем же 3D-движком
// ---------------------------------------------------------------------------
const TOP = BUILDING.groundHeight + (BUILDING.floors - 1) * BUILDING.floorHeight;
const tourApt = apts.find((a) => a.layout.id === 'k3' && a.floor === 6) || apts.find((a) => a.layout.id === 'k3');
const SHOTS = [
  { id: 'facade', kind: 'ext', pos: [13, 2.2, 31], target: [-1, 10.5, 9], fov: 52 },
  { id: 'court', kind: 'ext', pos: [-17, 5.5, 50], target: [1, 7, 18], fov: 46 },
  { id: 'evening', kind: 'ext', evening: true, pos: [38, 15, 44], target: [0, 15, 0], fov: 42 },
  { id: 'roof', kind: 'ext', pos: [-7, TOP + 3.2, 9], target: [5, TOP + 1, -3], fov: 60 },
  { id: 'living', kind: 'room', apt: tourApt.number, room: 'living', side: 1.05, inset: 0.5 },
  { id: 'kitchen', kind: 'room', apt: tourApt.number, room: 'kitchen' },
  { id: 'bedroom', kind: 'room', apt: tourApt.number, room: 'bedroom', dir: [0, 1], side: -0.3 },
  { id: 'kids', kind: 'room', apt: tourApt.number, room: 'kids', side: -0.95, inset: 0.8 },
  { id: 'bath', kind: 'room', apt: tourApt.number, room: 'bath', fov: 80, dir: [0, -1], inset: 0.8, side: 0.15, h: 1.55, tilt: -0.22 },
  { id: 'balcony', kind: 'room', apt: tourApt.number, room: 'balcony', dir: [-1, 0], inset: 0.3, tilt: -0.1, fov: 68 },
];
const shotUrls = {};
function setShot(id, url) {
  if (!url) return;
  shotUrls[id] = url;
  document.querySelectorAll(`[data-shot="${id}"]`).forEach((el) => {
    el.style.backgroundImage = `url(${url})`;
    el.classList.add('ready');
  });
}
let shotsStarted = false;
function startShots() {
  if (shotsStarted || !app()?.captureShots) return;
  shotsStarted = true;
  const small = innerWidth < 700;
  app().captureShots(SHOTS, small ? 1000 : 1600, small ? 760 : 1000, setShot);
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

let swatches = null;
function renderStrips() {
  const a = app();
  if (a && !swatches) swatches = { brick: a.swatch('brick'), wood: a.swatch('woodSlats'), render: a.swatch('facade') };
  const img = (k) => (swatches ? `url(${swatches[k]})` : 'none');
  const strips = [
    ['brick', img('brick'), '#9c5b3b'],
    ['wood', img('wood'), '#8a5a33'],
    ['bronze', 'linear-gradient(135deg,#3d2f24,#8b6a4a 45%,#c7a477 55%,#5a4331)', '#6b5442'],
    ['render', img('render'), '#d9d2c6'],
  ];
  const on = $('strips').querySelector('.x-strip.on')?.dataset.k || 'brick';
  $('strips').innerHTML = strips
    .map(([k, bg, c], i) => `<div class="x-strip ${k === on ? 'on' : ''} ${k === 'render' ? 'lightbg' : ''}" data-k="${k}" style="--bg:${bg};--c:${c}" tabindex="0"><span class="x-strip-n">0${i + 1}</span><div class="x-strip-txt"><b>${t('mat.' + k)}</b><p>${t('mat.' + k + '.p')}</p></div></div>`)
    .join('');
}
function pickStrip(e) {
  const s = e.target.closest('.x-strip');
  if (s) $('strips').querySelectorAll('.x-strip').forEach((x) => x.classList.toggle('on', x === s));
}
$('strips').addEventListener('pointerover', pickStrip);
$('strips').addEventListener('click', pickStrip);
$('strips').addEventListener('focusin', pickStrip);

const ROOMS = ['living', 'kitchen', 'bedroom', 'kids', 'bath', 'balcony'];
function renderGallery() {
  $('gallery').innerHTML = ROOMS.map(
    (id, i) => `<figure class="x-slide">
      <div class="x-img ${shotUrls[id] ? 'ready' : ''}" data-shot="${id}" style="${shotUrls[id] ? `background-image:url(${shotUrls[id]})` : ''}"></div>
      <figcaption><span class="x-slide-n">0${i + 1}</span><b>${esc(roomName({ type: id }))}</b><span>${t('int.' + id)}</span><button class="x-link" data-open3d="#kv-${tourApt.number}/${id}">${t('int.open')} →</button></figcaption>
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

const PLACES = [
  ['place.park', 7, 'walk', '#6f9a63', 300, 120],
  ['place.school', 5, 'walk', '#c9a04f', 120, 210],
  ['place.bus', 3, 'walk', '#c06a52', 395, 300],
  ['place.mall', 6, 'car', '#6d8fb3', 90, 70],
  ['place.med', 9, 'walk', '#6aaa98', 360, 380],
];
function renderLocation() {
  $('places').innerHTML = PLACES.map(([k, m, how, c]) => `<li><i style="background:${c}"></i><b>${m}</b><span>${t('min.' + how)}</span><p>${t(k)}</p></li>`).join('');
  $('map').innerHTML = `<svg viewBox="0 0 480 460" role="img" aria-label="${esc(t('nav.location'))}">
    <rect width="480" height="460" fill="#24221f"/>
    <path d="M250 60 C 330 40 420 70 440 150 C 455 210 400 230 340 210 C 290 195 250 160 250 60Z" fill="#33402f"/>
    <path d="M-10 330 C 120 300 300 360 490 320" stroke="#38352f" stroke-width="26" fill="none"/>
    <path d="M200 -10 L 230 470" stroke="#38352f" stroke-width="18"/>
    <path d="M60 -10 C 90 120 70 260 120 470" stroke="#2f2c28" stroke-width="12" fill="none"/>
    <path d="M-10 190 L 490 230" stroke="#2f2c28" stroke-width="10"/>
    ${[0, 1, 2].map((i) => `<circle cx="225" cy="245" r="${70 + i * 70}" fill="none" stroke="#b08d57" stroke-opacity="${0.55 - i * 0.15}" stroke-dasharray="2 6"/>`).join('')}
    <text x="340" y="170" fill="#a9bf98" font-size="15" font-style="italic" font-family="Cormorant Garamond, serif">${esc(t('map.park'))}</text>
    ${PLACES.map(([, , , c, x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${c}"/><circle cx="${x}" cy="${y}" r="3" fill="#ece6dc"/>`).join('')}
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
  renderStrips();
  renderGallery();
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
