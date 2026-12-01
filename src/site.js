import './site.css';
import { LAYOUTS, BUILDING, ROOM_TYPES, buildApartments, roomArea, roomName } from './data.js';

// Лендинг жилого комплекса поверх живой 3D-модели.
// Первый экран показывает дом в 3D; кнопки «в 3D» превращают сайт в интерактивный выбор квартиры.

const $ = (id) => document.getElementById(id);
const site = $('site');
const apts = buildApartments();
const fmt = new Intl.NumberFormat('ru-RU');
const mln = (v) => (v / 1e6).toFixed(1).replace('.', ',');
const area = (v) => v.toFixed(1).replace('.', ',');
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------------------------------------------------------------------------
// Режимы: сайт ↔ 3D
// ---------------------------------------------------------------------------
let siteScroll = 0;
function app() {
  return window.__app;
}
function enter3D(hash) {
  const a = app();
  if (!a) return;
  siteScroll = site.scrollTop;
  document.body.classList.remove('site-mode');
  window.__pause3d = false;
  a.applyHero();
  a.syncView();
  history.pushState({ depth: (history.state?.depth || 0) + 1 }, '', hash);
  a.route(hash === '#3d' ? '' : hash);
  if (hash === '#3d') a.showGuide();
  closeMenu();
}
function exitTo3DSite() {
  document.body.classList.add('site-mode');
  app()?.applyHero();
  app()?.syncView();
  site.scrollTop = siteScroll;
  updatePause();
}
window.__site = {
  // из 3D всегда возвращаемся на сайт (а не на предыдущую квартиру в истории)
  exit() {
    history.pushState({ depth: (history.state?.depth || 0) + 1 }, '', location.pathname + location.search);
    exitTo3DSite();
  },
};
addEventListener('popstate', () => {
  const h = location.hash;
  if (!h) exitTo3DSite();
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
}
if (window.__app) initialMode();
else addEventListener('app-ready', initialMode, { once: true });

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
    if (target) site.scrollTo({ top: target.offsetTop - (s.dataset.scroll === 'hero' ? 0 : 60), behavior: 'smooth' });
    closeMenu();
  }
});

// ---------------------------------------------------------------------------
// Шапка, меню, пауза 3D за пределами первого экрана
// ---------------------------------------------------------------------------
const header = $('sHeader');
function updatePause() {
  const inSite = document.body.classList.contains('site-mode');
  window.__pause3d = inSite && site.scrollTop > innerHeight * 1.05;
}
site.addEventListener(
  'scroll',
  () => {
    header.classList.toggle('solid', site.scrollTop > 40);
    updatePause();
  },
  { passive: true }
);
$('sBurger').addEventListener('click', () => document.body.classList.toggle('menu-open'));
function closeMenu() {
  document.body.classList.remove('menu-open');
}

// ---------------------------------------------------------------------------
// Первый экран: факты и бегущая строка
// ---------------------------------------------------------------------------
const free = apts.filter((a) => a.status === 'free');
const minPrice = Math.min(...free.map((a) => a.price));
$('heroFree').textContent = free.length;
$('heroFacts').innerHTML = [
  ['от ' + mln(minPrice), 'млн ₽'],
  [BUILDING.delivery.replace(' кв.', ''), 'сдача, квартал'],
  ['2,7', 'м потолки'],
  ['7', 'мин до парка'],
]
  .map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`)
  .join('');
const words = ['Двор без машин', 'Терраса на крыше', 'Отделка под ключ', 'Панорамные окна', 'Клинкерный кирпич', '4 квартиры на этаже', 'Кладовые', 'Кофейня и пекарня в доме'];
$('marquee').innerHTML = [...words, ...words].map((w) => `<span>${w}</span><i>✦</i>`).join('');

// ---------------------------------------------------------------------------
// Цифры с анимацией счёта
// ---------------------------------------------------------------------------
const stats = [
  [36, '', 'квартир — камерный клубный дом'],
  [1200, ' м²', 'двор без машин с детской площадкой и фонтаном'],
  [4, '', 'соседа на этаже вместо 12–16 в типовых домах'],
  [280, ' м²', 'терраса на крыше с перголой для жителей'],
];
$('stats').innerHTML = stats
  .map(([n, suf, t]) => `<div class="s-stat reveal"><b data-count="${n}" data-suf="${suf}">0${suf}</b><span>${t}</span></div>`)
  .join('');

// ---------------------------------------------------------------------------
// Преимущества
// ---------------------------------------------------------------------------
const I = (d) => `<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const feats = [
  ['Двор без машин', 'Парковка вынесена за периметр. Во дворе — фонтан, площадка и тихие скамейки под деревьями.', I('<path d="M8 40h32M14 40V28a10 10 0 0120 0v12"/><circle cx="24" cy="14" r="5"/><path d="M24 9V4"/>')],
  ['Терраса на крыше', 'Пергола, лавки и деревья в кадках на высоте 10 этажа. Лучшие закаты района — общие для жителей.', I('<path d="M6 18h36M10 18v22M38 18v22M6 40h36M14 12h20l8 6H6z"/>')],
  ['Отделка под ключ', 'Инженерная доска, крупноформатная плитка, сантехника и двери — заезжайте сразу.', I('<path d="M10 38l14-14M24 24l8-8 6 6-8 8zM30 10l8 8"/><path d="M8 40l4-2"/>')],
  ['Свет и воздух', 'Высота потолков 2,7 м, окна от пола в спальнях на торцах и французские балконы.', I('<rect x="10" y="8" width="28" height="32" rx="2"/><path d="M24 8v32M10 24h28"/>')],
  ['Природные материалы', 'Клинкерный кирпич, термодерево и бронзовый металл не выцветают и красиво стареют.', I('<path d="M6 14h16v8H6zM26 14h16v8H26zM14 26h16v8H14zM6 26h4v8H6zM34 26h8v8h-8z"/>')],
  ['Сервисы в доме', 'Кофейня, пекарня, аптека и продукты на первом этаже — не нужно выходить со двора.', I('<path d="M10 20h24v10a8 8 0 01-8 8h-8a8 8 0 01-8-8zM34 22h3a4 4 0 010 8h-3M16 8v6M22 6v8M28 8v6"/>')],
];
$('featGrid').innerHTML = feats
  .map(([t, d, ic], i) => `<article class="s-feat reveal ${i === 1 ? 'dark' : ''}" style="--d:${i * 70}ms"><div class="s-feat-ic">${ic}</div><h3>${t}</h3><p>${d}</p></article>`)
  .join('');

// ---------------------------------------------------------------------------
// Планировки: план рисуется из тех же данных, что и 3D-квартиры
// ---------------------------------------------------------------------------
const FILL = { hall: '#e9e1d4', bath: '#d7e5ea', toilet: '#d7e5ea', wc: '#d7e5ea', kitchen: '#efe1c9', living: '#f4ead9', bedroom: '#e3e8ee', kids: '#e3eedb', room: '#f4ead9', studio: '#f4ead9', pantry: '#e6e1d9', balcony: '#f7f3ec' };
function planSVG(L) {
  const maxZ = Math.max(...L.rooms_.map((r) => r.rect[3]));
  const pad = 0.4;
  const rooms = L.rooms_
    .map((r) => {
      const [x0, z0, x1, z1] = r.rect;
      const w = x1 - x0;
      const d = z1 - z0;
      const bal = r.type === 'balcony';
      const big = w > 1.7 && d > 1.3;
      const name = roomName(r);
      const label = big
        ? `<text x="${x0 + w / 2}" y="${z0 + d / 2 - 0.05}" class="pl-n">${esc(name.split('-')[0])}</text><text x="${x0 + w / 2}" y="${z0 + d / 2 + 0.42}" class="pl-a">${area(roomArea(r))} м²</text>`
        : '';
      return `<g><rect x="${x0}" y="${z0}" width="${w}" height="${d}" fill="${FILL[r.type]}" class="${bal ? 'pl-bal' : 'pl-room'}"/>${label}</g>`;
    })
    .join('');
  const wins = L.openings
    .filter((o) => o.type === 'window' || o.type === 'balconyDoor')
    .map((o) => (o.axis === 'z' ? `<line x1="${o.from}" y1="${o.at}" x2="${o.to}" y2="${o.at}" class="pl-win"/>` : `<line x1="${o.at}" y1="${o.from}" x2="${o.at}" y2="${o.to}" class="pl-win"/>`))
    .join('');
  const doors = L.openings
    .filter((o) => o.type === 'door' || o.type === 'arch' || o.type === 'entrance')
    .map((o) => (o.axis === 'z' ? `<line x1="${o.from}" y1="${o.at}" x2="${o.to}" y2="${o.at}" class="pl-door"/>` : `<line x1="${o.at}" y1="${o.from}" x2="${o.at}" y2="${o.to}" class="pl-door"/>`))
    .join('');
  return `<svg viewBox="${-pad} ${-pad} ${L.W + pad * 2} ${maxZ + pad * 2}" class="pl-svg" role="img" aria-label="Планировка: ${esc(L.title)}">${rooms}${doors}${wins}</svg>`;
}
const order = ['st', 'k1', 'k2', 'k3'];
let curPlan = 'k2';
function renderPlans() {
  $('planTabs').innerHTML = order
    .map((id) => `<button class="${id === curPlan ? 'on' : ''}" data-plan="${id}">${LAYOUTS[id].rooms ? LAYOUTS[id].rooms + '-комн.' : 'Студия'}</button>`)
    .join('');
  const L = LAYOUTS[curPlan];
  const list = apts.filter((a) => a.layout.id === curPlan);
  const fr = list.filter((a) => a.status === 'free');
  const a0 = list[0];
  const from = Math.min(...(fr.length ? fr : list).map((a) => a.price));
  const demo = (fr[0] || list[0]).number;
  const roomsList = L.rooms_.map((r) => `<li><span>${esc(roomName(r))}</span><b>${area(roomArea(r))} м²</b></li>`).join('');
  $('planBox').innerHTML = `
    <div class="s-plan-draw">${planSVG(L)}<span class="s-compass">N ↑</span></div>
    <div class="s-plan-info">
      <h3>${esc(L.title)}</h3>
      <div class="s-plan-big"><div><small>Площадь</small><b>${area(a0.area)} м²</b></div><div><small>Цена</small><b>от ${mln(from)} млн ₽</b></div></div>
      <ul class="s-plan-rooms">${roomsList}</ul>
      <p class="s-plan-free"><i></i>Свободно ${fr.length} из ${list.length} на ${Math.min(...list.map((a) => a.floor))}–${Math.max(...list.map((a) => a.floor))} этажах</p>
      <div class="s-plan-cta">
        <button class="s-btn s-btn-copper" data-open3d="#kv-${demo}">Смотреть в 3D</button>
        <button class="s-btn s-btn-glass" data-open3d="#kv-${demo}/${L.rooms_.find((r) => ['living', 'studio', 'room'].includes(r.type)).id}">Зайти в комнату</button>
      </div>
    </div>`;
}
$('planTabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-plan]');
  if (!b) return;
  curPlan = b.dataset.plan;
  renderPlans();
});
renderPlans();

// ---------------------------------------------------------------------------
// Тур: комнаты-карточки (открывают 3D-комнату)
// ---------------------------------------------------------------------------
const tourApt = apts.find((a) => a.layout.id === 'k3') || apts[0];
const tour = [
  ['living', 'Гостиная', 'Диван, ТВ-зона, книжный стеллаж', '#d9c3a2'],
  ['kitchen', 'Кухня', 'Чайник, кофемашина, сервированный стол', '#c9d7cc'],
  ['bedroom', 'Спальня', 'Кровать, комод с зеркалом, шторы', '#cfd6e2'],
  ['kids', 'Детская', 'Мишки, глобус, рабочее место', '#e5d7a8'],
  ['bath', 'Ванная', 'Ванна, полотенцесушитель, плитка', '#cfe0e6'],
  ['balcony', 'Балкон', 'Столик на двоих и вид на двор', '#e2cdb5'],
];
$('tourRooms').innerHTML = tour
  .map(([id, t, d, c], i) => `<button class="s-room" data-open3d="#kv-${tourApt.number}/${id}" style="--c:${c};--d:${i * 60}ms"><span class="s-room-n">0${i + 1}</span><b>${t}</b><small>${d}</small><span class="s-room-go">→</span></button>`)
  .join('');

// ---------------------------------------------------------------------------
// Карта района (иллюстрация)
// ---------------------------------------------------------------------------
const places = [
  ['Парк «Сосновый»', 7, 'пешком', 'park', 300, 120],
  ['Школа и детский сад', 5, 'пешком', 'school', 120, 210],
  ['Метро «Садовая»', 12, 'пешком', 'metro', 395, 300],
  ['Торговый центр', 6, 'на машине', 'mall', 90, 70],
  ['Поликлиника', 9, 'пешком', 'med', 360, 380],
];
$('places').innerHTML = places.map(([n, m, how]) => `<li><b>${m}</b><span>мин ${how}</span><p>${n}</p></li>`).join('');
const pin = { park: '#4f8a46', school: '#e0a030', metro: '#d64545', mall: '#3a6ea5', med: '#2fa38b' };
$('map').innerHTML = `<svg viewBox="0 0 480 460" role="img" aria-label="Схема расположения">
  <rect width="480" height="460" rx="28" fill="#202529"/>
  <path d="M250 60 C 330 40 420 70 440 150 C 455 210 400 230 340 210 C 290 195 250 160 250 60Z" fill="#2e4a35"/>
  <path d="M-10 330 C 120 300 300 360 490 320" stroke="#36414a" stroke-width="26" fill="none"/>
  <path d="M-10 330 C 120 300 300 360 490 320" stroke="#4a5560" stroke-width="2" stroke-dasharray="10 10" fill="none"/>
  <path d="M200 -10 L 230 470" stroke="#36414a" stroke-width="18"/>
  <path d="M60 -10 C 90 120 70 260 120 470" stroke="#2f383f" stroke-width="12" fill="none"/>
  <path d="M-10 190 L 490 230" stroke="#2f383f" stroke-width="10"/>
  ${[0, 1, 2].map((i) => `<circle cx="225" cy="245" r="${70 + i * 70}" fill="none" stroke="#c0703f" stroke-opacity="${0.5 - i * 0.14}" stroke-dasharray="4 8"/>`).join('')}
  <text x="340" y="170" fill="#9cc29a" font-size="13" font-weight="700">Парк</text>
  ${places.map(([n, , , k, x, y]) => `<g><circle cx="${x}" cy="${y}" r="13" fill="${pin[k]}"/><circle cx="${x}" cy="${y}" r="4.5" fill="#fff"/></g>`).join('')}
  <g class="map-home"><circle cx="225" cy="245" r="30" fill="#c0703f" opacity=".25"/><rect x="209" y="225" width="32" height="40" rx="5" fill="#c0703f"/><text x="225" y="251" text-anchor="middle" fill="#fff" font-size="16" font-weight="800">A</text></g>
  <text x="240" y="300" fill="#8e969d" font-size="11">5 мин</text><text x="300" y="358" fill="#8e969d" font-size="11">10 мин</text><text x="375" y="420" fill="#8e969d" font-size="11">15 мин</text>
</svg>`;

// ---------------------------------------------------------------------------
// Ипотечный калькулятор
// ---------------------------------------------------------------------------
const programs = [
  ['Семейная', 6],
  ['IT-ипотека', 6],
  ['Рыночная', 19.5],
];
let rate = 6;
$('programs').innerHTML = programs.map(([n, r], i) => `<button class="${i === 0 ? 'on' : ''}" data-rate="${r}">${n}<small>${String(r).replace('.', ',')}%</small></button>`).join('');
$('programs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-rate]');
  if (!b) return;
  rate = +b.dataset.rate;
  $('programs').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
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
  $('cPriceV').textContent = `${mln(price)} млн ₽`;
  $('cDownV').textContent = `${down}% · ${mln((price * down) / 100)} млн ₽`;
  $('cTermV').textContent = `${term} лет`;
  $('cPay').innerHTML = `${fmt.format(Math.round(pay / 100) * 100)} <span>₽/мес</span>`;
  $('cLoan').textContent = `${fmt.format(Math.round(loan))} ₽`;
  $('cRate').textContent = `${String(rate).replace('.', ',')}%`;
  $('cOver').textContent = `${fmt.format(Math.round(pay * n - loan))} ₽`;
  $('cIncome').textContent = `от ${fmt.format(Math.round((pay * 2) / 1000) * 1000)} ₽`;
  for (const id of ['cPrice', 'cDown', 'cTerm']) {
    const el = $(id);
    el.style.setProperty('--p', `${((el.value - el.min) / (el.max - el.min)) * 100}%`);
  }
}
['cPrice', 'cDown', 'cTerm'].forEach((id) => $(id).addEventListener('input', calc));
$('cPrice').value = Math.round(apts.find((a) => a.layout.id === 'k2').price / 1e5) * 1e5;
calc();

// ---------------------------------------------------------------------------
// Ход строительства
// ---------------------------------------------------------------------------
const stages = [
  ['Котлован и фундамент', 100, 'I кв. 2026'],
  ['Монолитный каркас', 100, 'III кв. 2026'],
  ['Кирпичный фасад и окна', 72, 'I кв. 2027'],
  ['Инженерные сети', 55, 'II кв. 2027'],
  ['Отделка квартир', 30, 'III кв. 2027'],
  ['Благоустройство двора', 12, 'IV кв. 2027'],
];
const total = Math.round(stages.reduce((s, x) => s + x[1], 0) / stages.length);
const R = 54;
const C = 2 * Math.PI * R;
$('ring').innerHTML = `<svg viewBox="0 0 140 140" width="140" height="140"><circle cx="70" cy="70" r="${R}" stroke="#2c3238" stroke-width="12" fill="none"/><circle class="ring-v" cx="70" cy="70" r="${R}" stroke="#c0703f" stroke-width="12" fill="none" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}" data-off="${C * (1 - total / 100)}" transform="rotate(-90 70 70)"/></svg><div><b>${total}%</b><span>готовность дома</span></div>`;
$('stages').innerHTML = stages
  .map(([t, p, q], i) => `<div class="s-stage reveal" style="--d:${i * 60}ms"><div class="s-stage-top"><b>${t}</b><span>${p === 100 ? 'Готово' : p + '%'}</span></div><div class="s-bar"><i data-w="${p}"></i></div><small>${q}</small></div>`)
  .join('');

// ---------------------------------------------------------------------------
// Форма (демо: данные никуда не отправляются)
// ---------------------------------------------------------------------------
$('leadForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('fName').value.trim();
  const phone = $('fPhone').value.replace(/\D/g, '');
  const msg = $('formMsg');
  msg.hidden = false;
  if (!name || phone.length < 10 || !$('fAgree').checked) {
    msg.className = 's-form-msg err';
    msg.textContent = 'Проверьте имя, телефон и согласие на обработку данных.';
    return;
  }
  msg.className = 's-form-msg ok';
  msg.textContent = `Спасибо, ${name}! Это демо-версия сайта — заявка никуда не отправлена, но в рабочем проекте здесь подключается CRM.`;
  e.target.reset();
  $('fAgree').checked = true;
});

// ---------------------------------------------------------------------------
// Появление блоков при прокрутке и счётчики
// ---------------------------------------------------------------------------
const io = new IntersectionObserver(
  (entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      const el = en.target;
      el.classList.add('in');
      io.unobserve(el);
      el.querySelectorAll('[data-count]').forEach(countUp);
      if (el.matches('[data-count]')) countUp(el);
      el.querySelectorAll('.s-bar i').forEach((b) => (b.style.width = b.dataset.w + '%'));
    }
  },
  { root: site, threshold: 0.15 }
);
function countUp(el) {
  const n = +el.dataset.count;
  const suf = el.dataset.suf || '';
  const t0 = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - t0) / 1400);
    el.textContent = fmt.format(Math.round(n * (1 - Math.pow(1 - k, 3)))) + suf;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
new IntersectionObserver(
  (en) => {
    if (en[0].isIntersecting) document.querySelector('.ring-v').style.strokeDashoffset = document.querySelector('.ring-v').dataset.off;
  },
  { root: site, threshold: 0.4 }
).observe($('ring'));
void ROOM_TYPES;
