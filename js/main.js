import { press, glass, segmented, calm } from './ui.js';

const { gsap, ScrollTrigger, Lenis } = window;
gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
let lang = 'ru';
const L = (ru, en) => lang === 'ru' ? ru : en;
const wait = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

if ('scrollRestoration' in history && !location.hash) history.scrollRestoration = 'manual';

/* ---------- плавная прокрутка ---------- */
let lenis = null;
if (!calm) {
  lenis = new Lenis({ lerp: .11, anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
}

/* ---------- 3D: если WebGL недоступен, страница работает без него ---------- */
const stages = {};
async function load3D(name, file, fn, ...args) {
  try { return stages[name] = await (await import(file))[fn](...args); }
  catch (e) { console.warn('3D недоступно:', name, e); document.documentElement.classList.add('no-' + name); return stages[name] = null; }
}

/* ---------- загрузка ---------- */
async function boot() {
  const jobs = [
    document.fonts.load('40px Forum', 'WAZNДом'), document.fonts.load('17px Commissioner', 'Дом'),
    $('.hero-photo img').decode().catch(() => { }), import('./stage.js').then(m => m.loadSky()).catch(() => { }),
  ];
  const heroJob = Promise.all(jobs).then(() => load3D('hero', './hero.js', 'hero', $('#heroCanvas')));
  let done = 0; const all = [...jobs, heroJob]; all.forEach(j => j.then(() => done++));
  const kg = $('#loaderKg'), sides = $$('.side'), t0 = performance.now(); let shown = 0, on = 0;
  if (lenis) lenis.stop();
  await new Promise(res => {
    const tick = () => {
      const time = (performance.now() - t0) / 1000, real = done / all.length * 100;
      // счётчик показывает настоящую загрузку, но идёт не быстрее, чем видит глаз
      const cap = calm ? 100 : Math.min(100, time / 1.7 * 100);
      shown += (Math.min(real, cap) - shown) * .16; if (Math.min(real, cap) - shown < .6) shown = Math.min(real, cap);
      if (time > 12) shown = 100;
      kg.textContent = Math.round(shown);
      while (on < 5 && shown >= (on + 1) * 20 - 4) {
        sides.forEach((s, k) => gsap.fromTo(s.children[on], { x: k ? 130 : -130, opacity: 0 }, { x: 0, opacity: 1, duration: calm ? 0 : .5, ease: 'back.out(1.5)' }));
        if (!calm) gsap.fromTo('.loader-bar', { y: 5 }, { y: 0, duration: .5, delay: .2, ease: 'elastic.out(1.4,.3)' });
        on++;
      }
      shown >= 100 ? res() : requestAnimationFrame(tick);
    }; tick();
  });
  if (!stages.hero) { $('#heroCanvas').remove(); const p = document.createElement('div'); p.className = 'poster'; $('.hero').append(p); }
  await wait(calm ? 0 : 420);
  open();
  // остальные сцены готовим, когда первый экран уже показан
  await wait(calm ? 0 : 1500);
  await load3D('bar', './barbell.js', 'barbell', $('#barCanvas')); syncMethod();
  await load3D('card', './card.js', 'card', $('#cardCanvas'), cardName);
}

function open() {
  const loader = $('#loader');
  const tl = gsap.timeline({ defaults: { ease: 'expo.inOut' }, onComplete: () => loader.remove() });
  if (calm) { loader.remove(); lenis?.start(); return; }
  tl.to('.loader-kg', { yPercent: 60, opacity: 0, duration: .45, ease: 'power2.in' })
    .to('.side.left i', { x: '-60vw', duration: .8, stagger: { each: .04, from: 'end' }, ease: 'power3.in' }, '<')
    .to('.side.right i', { x: '60vw', duration: .8, stagger: { each: .04, from: 'end' }, ease: 'power3.in' }, '<')
    .to('.rod', { scaleX: 3, duration: .6 }, '<.15')
    .to('.rod', { scaleY: 0, duration: .3, ease: 'power2.out' }, .72)
    .to('.loader-half.top', { yPercent: -101, duration: 1.15 }, .62)
    .to('.loader-half.bottom', { yPercent: 101, duration: 1.15 }, .62)
    .from('.hero-photo img', { scale: 1.28, duration: 2.2, ease: 'power3.out' }, .8)
    .from('.hero-title .mask>*', { yPercent: 115, duration: 1.3, stagger: .1, ease: 'power4.out' }, 1.15)
    .from('.hero-foot>*', { y: 34, opacity: 0, duration: 1.1, stagger: .12, ease: 'power3.out' }, 1.5)
    .from('.head>*', { y: -26, opacity: 0, duration: .9, stagger: .07, ease: 'power3.out', clearProps: 'all' }, 1.5)
    .add(() => lenis?.start(), 1.3);
  if (stages.hero) tl.to(stages.hero, { enter: 1, duration: 2.4, ease: 'power4.out' }, .9);
}

/* ---------- первый экран: глубина ---------- */
const sub = (trigger, o) => ScrollTrigger.create({ trigger, ...o });
sub('.hero', { start: 'top top', end: 'bottom top', onUpdate: s => {
  if (stages.hero) stages.hero.scroll = s.progress;
  if (!calm) { gsap.set('.hero-photo', { yPercent: s.progress * 14 }); gsap.set('.hero-title', { yPercent: s.progress * -60 }); }
} });
if (!calm && matchMedia('(hover:hover)').matches) {
  const px = gsap.quickTo('.hero-photo', 'x', { duration: 1.4, ease: 'power3' });
  $('.hero').addEventListener('pointermove', e => px((e.clientX / innerWidth - .5) * -26), { passive: true });
}

/* ---------- текст проявляется по словам ---------- */
let sayTrig;
function splitSay() {
  const el = $('#say'), text = el.textContent; sayTrig?.scrollTrigger.kill(); sayTrig?.kill();
  if (calm) return;
  el.setAttribute('aria-label', text); el.setAttribute('role', 'text');
  el.innerHTML = text.split(' ').map(w => `<span class="w" aria-hidden="true">${w}</span>`).join(' ');
  sayTrig = gsap.fromTo('#say .w', { opacity: .14, y: 10 }, { opacity: 1, y: 0, stagger: .1, ease: 'none', scrollTrigger: { trigger: '.say', start: 'top 68%', end: 'bottom 92%', scrub: .6 } });
}

/* ---------- фото раскрывается на весь экран ---------- */
if (!calm) {
  const pic = $('.reveal-pic');
  const set = p => { const c = 26 * (1 - p); pic.style.setProperty('--c', c + '%'); pic.style.setProperty('--c-n', c); };
  set(0);
  sub('.reveal', { start: 'top 70%', end: 'top+=62% top', scrub: true, onUpdate: s => set(gsap.parseEase('power2.inOut')(s.progress)) });
  gsap.from('.reveal-text', { yPercent: 70, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.reveal', start: 'top+=22% top', end: 'top+=52% top', scrub: .4 } });
  $$('.rise').forEach(el => gsap.from(el, { y: 70, opacity: 0, duration: 1.2, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 85%' } }));
  gsap.from('.foot-word span', { yPercent: 102, stagger: .09, duration: 1.3, ease: 'power4.out', scrollTrigger: { trigger: '.foot-word', start: 'top 88%' } });
  gsap.from('.panel', { yPercent: 16, opacity: 0, duration: 1.2, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: '.panels', start: 'top 82%' }, clearProps: 'transform,opacity' });
}

/* ---------- метод ---------- */
const KG = [20, 70, 110, 140, 160], stepEls = $$('#steps li'), tickEls = $$('#ticks i'), num = { v: 20 };
let step = 0, methodP = 0;
function syncMethod() {
  const n = Math.min(4, Math.floor(methodP * 5));
  if (stages.bar) { stages.bar.p = methodP; stages.bar.step = n; }
  tickEls.forEach((t, i) => t.classList.toggle('on', i <= n));
  if (n === step) return; step = n;
  stepEls.forEach((e, i) => { e.classList.toggle('on', i === n); e.classList.toggle('past', i < n); });
  gsap.to(num, { v: KG[n], duration: calm ? 0 : .9, delay: calm ? 0 : .2, ease: 'power2.out', overwrite: true, onUpdate: () => $('#kg').textContent = Math.round(num.v) });
}
sub('.method', { start: 'top top', end: 'bottom bottom', onUpdate: s => { methodP = s.progress; syncMethod(); } });

/* ---------- шапка ---------- */
const head = $('#head'), zones = $$('[data-head]'); let lastY = 0;
function syncHead() {
  const y = scrollY, menu = document.body.classList.contains('menu-open');
  const z = zones.find(e => { const r = e.getBoundingClientRect(); return r.top <= 40 && r.bottom > 40; });
  // первое время фото ещё в рамке на белом фоне, поэтому шапка остаётся тёмной
  const framed = z?.id === 'reveal' && !calm && y - z.offsetTop < z.offsetHeight * .2;
  head.classList.toggle('dark', menu || (z?.dataset.head === 'dark' && !framed));
  const free = z?.id === 'top' || z?.id === 'method' || z?.id === 'reveal';
  head.classList.toggle('solid', !menu && !free && y > 80);
  if (Math.abs(y - lastY) > 6) { head.classList.toggle('away', !menu && y > lastY && y > innerHeight * .5); lastY = y; }
}
addEventListener('scroll', syncHead, { passive: true });

/* ---------- меню ---------- */
const menu = $('#menu'), menuBtn = $('#menuBtn'), pics = $$('.menu-pics img');
$$('.menu li a').forEach((a, i) => {
  a.style.setProperty('--i', i);
  const show = () => { const n = pics.find(p => p.dataset.name === a.dataset.pic); if (n.classList.contains('on')) return; pics.forEach(p => { p.classList.toggle('was', p.classList.contains('on')); p.classList.toggle('on', p === n); }); };
  a.addEventListener('pointerenter', show); a.addEventListener('focus', show); a.addEventListener('click', () => toggle(false));
});
function toggle(on = !document.body.classList.contains('menu-open')) {
  if (on) pics.forEach(p => p.src ||= p.dataset.src);
  document.body.classList.toggle('menu-open', on); menuBtn.setAttribute('aria-expanded', on);
  menu.inert = !on; $('#main').inert = $('#visit').inert = on; on ? lenis?.stop() : lenis?.start();
  $('.menu-word').textContent = on ? L('Закрыть', 'Close') : L('Меню', 'Menu'); syncHead();
}
menuBtn.onclick = () => toggle();
addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.inert) { toggle(false); menuBtn.focus(); } });
$('.logo').addEventListener('click', () => toggle(false));

/* ---------- залы ---------- */
const panels = $$('.panel');
panels.forEach(p => {
  const b = $('button', p), show = () => panels.forEach(q => { q.classList.toggle('open', q === p); $('button', q).setAttribute('aria-expanded', q === p); });
  b.addEventListener('click', show);
  let t; p.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && innerWidth > 900) t = setTimeout(show, 140); }); p.addEventListener('pointerleave', () => clearTimeout(t));
});

/* ---------- расписание ---------- */
const CLASSES = [
  [360, 'Йога у воды', 'Yoga by the water', 'Вода', 'Water', 60], [420, 'Силовая база', 'Strength basics', 'Сила', 'Strength', 60], [480, 'Бокс: техника', 'Boxing technique', 'Бокс', 'Boxing', 55],
  [570, 'Пилатес', 'Pilates', 'Гибкость', 'Mobility', 50], [660, 'Тяжёлая атлетика', 'Olympic lifting', 'Сила', 'Strength', 75], [750, 'Плавание', 'Swimming', 'Вода', 'Water', 45],
  [840, 'Растяжка', 'Stretching', 'Гибкость', 'Mobility', 45], [960, 'Гири', 'Kettlebells', 'Сила', 'Strength', 50], [1050, 'Бокс: мешки', 'Boxing bags', 'Бокс', 'Boxing', 55],
  [1110, 'Йога на закате', 'Sunset yoga', 'Гибкость', 'Mobility', 60], [1170, 'Спарринги', 'Sparring', 'Бокс', 'Boxing', 60], [1230, 'Силовая: вечер', 'Evening strength', 'Сила', 'Strength', 60], [1290, 'Сауна и лёд', 'Sauna and ice', 'Вода', 'Water', 40],
];
const hh = m => String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const hour = $('#hour'), clock = $('#clock'), ruler = $('#ruler'), dayPics = $$('#dayPics img'), list = $('#classes');
let picked = null, listed = '';
const A = +hour.min, B = +hour.max;
for (let m = A; m <= B; m += 15) { const i = document.createElement('i'); if (m % 60 === 0) { i.className = 'h'; if (m % 180 === 0) i.innerHTML = `<b>${m / 60}</b>`; } ruler.append(i); }
clock.innerHTML = '<span></span><span></span><span>:</span><span></span><span></span>';
const digits = $$('span', clock), ticks = $$('i', ruler);

function drawDay(force) {
  const m = +hour.value, s = hh(m);
  [0, 1, 3, 4].forEach(i => { if (digits[i].textContent !== s[i]) { digits[i].textContent = s[i]; if (!calm && !force) gsap.fromTo(digits[i], { yPercent: 14, opacity: .3 }, { yPercent: 0, opacity: 1, duration: .45, ease: 'power3.out', overwrite: true }); } });
  hour.setAttribute('aria-valuetext', s);
  const at = (m - A) / (B - A) * (ticks.length - 1); // деления поднимаются волной, как иконки в Dock
  ticks.forEach((t, i) => { const d = Math.abs(i - at); t.style.transform = `scaleY(${1 + 1.5 * Math.exp(-d * d / 14)})`; const b = t.firstChild; if (b) { b.style.opacity = d < 3 ? 0 : 1; b.style.transform = `translateX(-50%) scaleY(${1 / (1 + 1.5 * Math.exp(-d * d / 14))})`; } });
  const n = m < 510 ? 0 : m < 1050 ? 1 : m < 1200 ? 2 : 3; dayPics.forEach((p, i) => p.classList.toggle('on', i === n));
  let from = CLASSES.findIndex(c => c[0] >= m); if (from < 0) from = CLASSES.length; from = clamp(from, 0, CLASSES.length - 3);
  const key = from + lang + (picked?.[0] ?? ''); if (key === listed) return; const fresh = listed.split(/r|e/)[0] !== String(from); listed = key;
  list.innerHTML = CLASSES.slice(from, from + 3).map(c => `<li><time>${hh(c[0])}</time><div><b>${L(c[1], c[2])}</b><small>${L(c[3], c[4])}, ${c[5]} ${L('мин', 'min')}</small></div><button class="btn btn-s ${picked === c ? 'sel' : ''}" data-m="${c[0]}" aria-pressed="${picked === c}"><span>${picked === c ? L('Выбрано', 'Picked') : L('Выбрать', 'Pick')}</span></button></li>`).join('');
  $$('.btn', list).forEach(press);
  if (fresh && !force && !calm) gsap.from(list.children, { y: 22, opacity: 0, duration: .6, stagger: .06, ease: 'power3.out' });
}
hour.addEventListener('input', () => drawDay());
list.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const c = CLASSES.find(c => c[0] === +b.dataset.m); picked = picked === c ? null : c;
  setTimeout(() => { drawDay(true); list.querySelector(`[data-m="${c[0]}"]`)?.focus({ preventScroll: true }); }, calm ? 0 : 220); drawPicked();
});
function drawPicked() { const p = $('#picked'); p.hidden = !picked; if (picked) p.textContent = L(`Первое занятие: ${picked[1]}, ${hh(picked[0])}`, `First class: ${picked[2]}, ${hh(picked[0])}`); }

/* ---------- карта и форма ---------- */
const PLANS = {
  steel: [1200, 'Все залы до 16:00, две тренировки с тренером в месяц.', 'All halls until 16:00 and two coached sessions a month.', '#4c7f85a6'],
  obsidian: [2400, 'Все залы в любое время, восемь тренировок с тренером, сауна.', 'All halls at any hour, eight coached sessions and the sauna.', '#2f5a61b3'],
  rose: [4800, 'Личный тренер без ограничений, массаж и бассейн с гостем.', 'A personal coach without limits, massage, and the pool with a guest.', '#c98b6e8c'],
};
const form = $('#form'), fName = $('#fName'), fContact = $('#fContact'), send = $('#send'), msg = $('#msg'), money = { v: 1200 };
const cardName = () => (fName.value.trim() || L('Ваше имя', 'Your name'));
const drawName = () => { stages.card?.name(); $('#flatName').textContent = cardName(); };
const fmt = v => Math.round(v).toLocaleString('ru-RU').replace(/\s/g, '\u00a0');
let tier = 'steel';
function drawPlan() {
  const p = PLANS[tier]; $('#priceNote').textContent = L(p[1], p[2]); $('.join-stage').dataset.tier = tier; $('.join-stage').style.setProperty('--glow', p[3]);
  gsap.to(money, { v: p[0], duration: calm ? 0 : .8, ease: 'power3.out', overwrite: true, onUpdate: () => $('#price').textContent = fmt(money.v) });
}
segmented($('#seg'), v => { tier = v; stages.card?.tier(v); drawPlan(); });
fName.addEventListener('input', () => { drawName(); fName.closest('.field').classList.remove('bad'); });
fContact.addEventListener('input', () => fContact.closest('.field').classList.remove('bad'));

form.addEventListener('submit', async e => {
  e.preventDefault(); if (send.disabled) return;
  const bad = [fName, fContact].filter(f => { const no = !f.value.trim(); f.closest('.field').classList.toggle('bad', no); f.setAttribute('aria-invalid', no); return no; });
  if (bad.length) { msg.textContent = bad[0] === fName ? L('Напишите имя для гравировки.', 'Add the name to engrave.') : L('Оставьте телефон или Telegram.', 'Add a phone number or Telegram.'); bad[0].focus(); if (!calm) gsap.fromTo(bad.map(f => f.closest('.field')), { x: -9 }, { x: 0, duration: .7, ease: 'elastic.out(1.2,.25)' }); return; }
  // Здесь подключается настоящая отправка: почта, Telegram-бот или CRM.
  const w = send.offsetWidth; send.disabled = true; msg.textContent = ''; send.style.width = w + 'px'; send.offsetWidth; send.style.width = '60px'; send.classList.add('busy');
  await wait(1500); send.classList.replace('busy', 'done'); stages.card?.cheer(); navigator.vibrate?.([10, 40, 10]);
  msg.textContent = L(`${fName.value.trim()}, карта готова. Это концепт-сайт, поэтому заявка никуда не отправлена.`, `${fName.value.trim()}, your card is ready. This is a concept site, so nothing was sent.`);
  await wait(2600); send.style.width = w + 'px'; send.classList.remove('done'); await wait(600); send.style.width = ''; send.disabled = false;
});

/* ---------- язык ---------- */
const texts = $$('[data-en]'); texts.forEach(e => e.dataset.ru = e.innerHTML);
function setLang(l) {
  lang = l; document.documentElement.lang = l; texts.forEach(e => e.innerHTML = e.dataset[l]);
  document.title = L('WAZN — дом силы в Дубае', 'WAZN — strength in Dubai');
  const b = $('#lang'); b.textContent = L('EN', 'RU'); b.setAttribute('aria-label', L('Switch to English', 'Переключить на русский'));
  hour.setAttribute('aria-label', L('Время суток', 'Time of day')); msg.textContent = '';
  splitSay(); drawDay(true); drawPicked(); drawPlan(); drawName(); ScrollTrigger.refresh();
}
$('#lang').onclick = () => { setLang(lang === 'ru' ? 'en' : 'ru'); if (!calm) gsap.from('main h2, .hero-title .mask>*', { opacity: 0, duration: .5 }); };

const author = $('#author'); if (author.dataset.author) { author.href = author.dataset.author; author.hidden = false; }
drawDay(true); drawPlan(); splitSay(); syncHead();
$$('.press').forEach(press);
document.fonts.ready.then(() => { $$('.btn-glass').forEach(glass); ScrollTrigger.refresh(); });
window.wazn = { stages, lenis };
boot();
