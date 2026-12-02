// Три языка сайта: русский, румынский, английский.
// t('ключ', {n: 5}) — перевод с подстановкой; tn('ключ', n) — с учётом множественного числа.
// Язык хранится в localStorage и в параметре ?lang=; смена языка шлёт событие 'langchange'.

export const LANGS = [
  ['ru', 'RU', 'Русский'],
  ['ro', 'RO', 'Română'],
  ['en', 'EN', 'English'],
];
const LOCALE = { ru: 'ru-RU', ro: 'ro-RO', en: 'en-GB' };

const D = {
  // ---------- общее ----------
  'meta.title': ['Altair Residence — клубный дом бизнес-класса', 'Altair Residence — casă de tip club, clasa business', 'Altair Residence — boutique residences'],
  loader: ['Строим дом…', 'Construim casa…', 'Building the house…'],
  delivery: ['IV кв. 2027', 'Trim. IV 2027', 'Q4 2027'],
  address: ['Кишинёв, сектор Ботаника, ул. Грэдинилор, 12', 'Chișinău, sectorul Botanica, str. Grădinilor 12', '12 Grădinilor St, Botanica, Chișinău'],
  'unit.m2': ['м²', 'm²', 'm²'],
  'unit.m': ['м', 'm', 'm'],
  'common.close': ['Закрыть', 'Închide', 'Close'],
  'common.back': ['Назад', 'Înapoi', 'Back'],

  // ---------- 3D-режим ----------
  'app.tapBalcony': ['Нажмите на балкон, чтобы открыть квартиру', 'Apăsați pe un balcon pentru a deschide apartamentul', 'Tap a balcony to open the apartment'],
  'app.beacon': ['Нажмите на балкон', 'Apăsați pe balcon', 'Tap a balcony'],
  'app.aptN': ['Квартира № {n}', 'Apartamentul nr. {n}', 'Apartment No. {n}'],
  'app.floorN': ['{n} этаж', 'etajul {n}', 'floor {n}'],
  'app.floorOf': ['{n} этаж из {m}', 'etajul {n} din {m}', 'floor {n} of {m}'],
  'app.home': ['К дому', 'Clădirea', 'Building'],
  'app.search': ['Подбор', 'Căutare', 'Search'],
  'app.dayNight': ['День / вечер', 'Zi / seară', 'Day / evening'],
  'app.legend': ['Легенда', 'Legendă', 'Legend'],
  'btn.enter': ['Войти', 'Intră', 'Enter'],
  'hint.plan': ['Вращайте квартиру · нажмите «Войти» в любой комнате', 'Rotiți apartamentul · apăsați „Intră” în orice cameră', 'Rotate the apartment · tap “Enter” in any room'],
  'hint.enterAny': ['Нажмите «Войти» в любой комнате', 'Apăsați „Intră” în orice cameră', 'Tap “Enter” in any room'],
  'hint.lookTouch': ['Проведите пальцем, чтобы осмотреться', 'Glisați cu degetul pentru a privi în jur', 'Swipe to look around'],
  'hint.lookMouse': ['Перетащите мышью, чтобы осмотреться · колесо — приближение', 'Trageți cu mouse-ul pentru a privi în jur · rotița — zoom', 'Drag to look around · scroll to zoom'],
  'guide.title': ['Выберите квартиру', 'Alegeți un apartament', 'Choose an apartment'],
  'guide.text': ['Нажмите на балкон на фасаде — откроются планировка, площадь и цена. Дом можно вращать.', 'Apăsați pe un balcon de pe fațadă — se deschid planul, suprafața și prețul. Clădirea poate fi rotită.', 'Tap a balcony on the facade to see the floor plan, area and price. You can rotate the building.'],
  'tip.floor': ['Этаж', 'Etaj', 'Floor'],
  'tip.price': ['Цена', 'Preț', 'Price'],
  'tip.status': ['Статус', 'Statut', 'Status'],

  'sheet.price': ['Стоимость', 'Preț', 'Price'],
  'sheet.ppm': ['Цена за м²', 'Preț pe m²', 'Price per m²'],
  'sheet.mortFrom': ['Ипотека от', 'Credit de la', 'Mortgage from'],
  'sheet.perMonth': ['/мес', '/lună', '/mo'],
  'sheet.note': ['Ипотека: пример при взносе 20%, ставке 7,5% на 25 лет.', 'Credit: exemplu cu avans 20%, dobândă 7,5%, pe 25 de ani.', 'Mortgage example: 20% down payment, 7.5% rate, 25 years.'],
  'sheet.request': ['Оставить заявку', 'Trimite o cerere', 'Request a viewing'],
  'sheet.similar': ['Похожие квартиры', 'Apartamente similare', 'Similar apartments'],
  'sheet.more': ['Подробнее', 'Detalii', 'Details'],
  'sheet.less': ['Свернуть', 'Restrânge', 'Collapse'],
  'spec.total': ['Общая площадь', 'Suprafața totală', 'Total area'],
  'spec.living': ['Жилая площадь', 'Suprafața locuibilă', 'Living area'],
  'spec.kitchen': ['Кухня', 'Bucătărie', 'Kitchen'],
  'spec.kitchenLiving': ['Кухня-гостиная', 'Bucătărie-living', 'Open-plan kitchen'],
  'spec.balcony': ['Балкон', 'Balcon', 'Balcony'],
  'spec.rooms': ['Комнат', 'Camere', 'Rooms'],
  'spec.ceiling': ['Потолки', 'Tavane', 'Ceilings'],
  'spec.view': ['Вид из окон', 'Priveliște', 'View'],
  'spec.delivery': ['Сдача', 'Finalizare', 'Completion'],
  'toast.similar': ['Подберём похожую квартиру — менеджер свяжется с вами (демо)', 'Vă vom propune un apartament similar — managerul vă va contacta (demo)', 'We will find you a similar apartment — a manager will be in touch (demo)'],
  'toast.request': ['Заявка на квартиру № {n} принята (демо)', 'Cererea pentru apartamentul nr. {n} a fost înregistrată (demo)', 'Request for apartment No. {n} received (demo)'],
  'toast.evening': ['Вечер: в окнах и на улице зажёгся свет', 'Seară: luminile din ferestre și de pe stradă sunt aprinse', 'Evening: windows and street lights are on'],
  'toast.day': ['День', 'Zi', 'Day'],

  'f.title': ['Подбор квартиры', 'Căutare apartament', 'Find an apartment'],
  'f.rooms': ['Комнат', 'Camere', 'Rooms'],
  'f.priceTo': ['Цена до', 'Preț până la', 'Max price'],
  'f.floor': ['Этаж', 'Etaj', 'Floor'],
  'f.free': ['Только свободные', 'Doar disponibile', 'Available only'],
  'f.reset': ['Сбросить', 'Resetează', 'Reset'],
  'f.found': ['Найдено: {n} {w}', 'Găsite: {n} {w}', 'Found: {n} {w}'],
  'f.empty': ['Ничего не найдено — ослабьте фильтры', 'Nu am găsit nimic — modificați filtrele', 'Nothing found — try widening the filters'],

  'layout.st': ['Студия', 'Garsonieră', 'Studio'],
  'layout.k1': ['1-комнатная', 'Apartament cu 1 cameră', 'One-room apartment'],
  'layout.k2': ['2-комнатная', 'Apartament cu 2 camere', 'Two-room apartment'],
  'layout.k3': ['3-комнатная', 'Apartament cu 3 camere', 'Three-room apartment'],
  'tab.st': ['Студия', 'Garsonieră', 'Studio'],
  'tab.k1': ['1 комната', '1 cameră', '1 room'],
  'tab.k2': ['2 комнаты', '2 camere', '2 rooms'],
  'tab.k3': ['3 комнаты', '3 camere', '3 rooms'],
  'status.free': ['Свободна', 'Disponibil', 'Available'],
  'status.reserved': ['Бронь', 'Rezervat', 'Reserved'],
  'status.sold': ['Продана', 'Vândut', 'Sold'],
  'view.front': ['Во двор и парк', 'Spre curte și parc', 'Courtyard & park'],
  'view.back': ['На город', 'Spre oraș', 'City view'],
  'room.hall': ['Прихожая', 'Hol', 'Hallway'],
  'room.bath': ['Ванная', 'Baie', 'Bathroom'],
  'room.toilet': ['Туалет', 'WC', 'Toilet'],
  'room.wc': ['Санузел', 'Baie', 'Bathroom'],
  'room.kitchen': ['Кухня', 'Bucătărie', 'Kitchen'],
  'room.living': ['Гостиная', 'Living', 'Living room'],
  'room.bedroom': ['Спальня', 'Dormitor', 'Bedroom'],
  'room.kids': ['Детская', 'Camera copiilor', 'Kids’ room'],
  'room.room': ['Комната', 'Cameră', 'Room'],
  'room.studio': ['Кухня-гостиная', 'Bucătărie-living', 'Living & kitchen'],
  'room.pantry': ['Кладовая', 'Debara', 'Storage'],
  'room.balcony': ['Балкон', 'Balcon', 'Balcony'],
  'pl.apts': [
    { one: 'квартира', few: 'квартиры', many: 'квартир', other: 'квартиры' },
    { one: 'apartament', few: 'apartamente', other: 'de apartamente' },
    { one: 'apartment', other: 'apartments' },
  ],
};

const IDX = { ru: 0, ro: 1, en: 2 };
let lang = 'ru';
try {
  const q = new URLSearchParams(location.search).get('lang');
  const saved = localStorage.getItem('lang');
  const nav = (navigator.language || '').slice(0, 2);
  lang = [q, saved, nav === 'ro' ? 'ro' : nav === 'en' ? 'en' : null].find((l) => l && IDX[l] !== undefined) || 'ru';
} catch {}

const extra = { ru: {}, ro: {}, en: {} };
// дополнительные словари (например, тексты лендинга) регистрируются здесь
export function addDict(dict) {
  for (const [k, v] of Object.entries(dict)) {
    extra.ru[k] = v[0];
    extra.ro[k] = v[1];
    extra.en[k] = v[2];
  }
}

export const getLang = () => lang;
export const locale = () => LOCALE[lang];

export function t(key, vars) {
  let s = extra[lang][key] ?? D[key]?.[IDX[lang]] ?? D[key]?.[0] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
  return s;
}
export function tn(key, n) {
  const forms = D[key]?.[IDX[lang]] || extra[lang][key];
  const rule = new Intl.PluralRules(LOCALE[lang]).select(n);
  return forms[rule] || forms.other;
}

export function setLang(l) {
  if (!IDX.hasOwnProperty(l) || l === lang) return;
  lang = l;
  try {
    localStorage.setItem('lang', l);
  } catch {}
  document.documentElement.lang = l;
  applyStatic();
  window.dispatchEvent(new Event('langchange'));
}

// Статичные тексты в HTML: data-i18n (текст), data-i18n-html (разметка), data-i18n-attr="aria-label:ключ"
export function applyStatic(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => (el.textContent = t(el.dataset.i18n)));
  root.querySelectorAll('[data-i18n-html]').forEach((el) => (el.innerHTML = t(el.dataset.i18nHtml)));
  root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    for (const pair of el.dataset.i18nAttr.split(';')) {
      const [attr, key] = pair.split(':');
      el.setAttribute(attr, t(key));
    }
  });
  document.title = t('meta.title');
}

// ---------- форматирование ----------
export function money(v) {
  return new Intl.NumberFormat(LOCALE[lang], { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(v);
}
export function moneyShort(v) {
  return new Intl.NumberFormat(LOCALE[lang], { style: 'currency', currency: 'EUR', notation: 'compact', maximumFractionDigits: 1 }).format(v);
}
export function num(v, d = 0) {
  return new Intl.NumberFormat(LOCALE[lang], { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
}
export function area(v) {
  return `${num(v, 1)} ${t('unit.m2')}`;
}
document.documentElement.lang = lang;
