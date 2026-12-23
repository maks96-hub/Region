/* Золотые даты, просмотр фото, навигация. Ничего не крутится впустую: кадры идут, только пока что-то меняется. */
{
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), $ = id => document.getElementById(id);
const scene = $('scene'), when = $('when'), nav = $('nav');

/* ---- цифры: 15 готовых ракурсов от -28° до 28° ---- */
const days = [...document.querySelectorAll('.days canvas')].map((cv, i) => ({ cv, i, c: cv.getContext('2d'), im: null, f: 7, to: 7, was: -1 }));
let px = 0, raf = 0, last = 0, seen = false;
const paint = d => {
  if (!d.im || Math.abs(d.f - d.was) < .03) return;
  const W = 400, H = 312, i = Math.min(13, d.f | 0), k = clamp((d.f - i - .32) / .36, 0, 1), put = (n, a) => { d.c.globalAlpha = a; d.c.drawImage(d.im, n % 5 * W, (n / 5 | 0) * H, W, H, 0, 0, W, H) };
  d.c.clearRect(0, 0, W, H); put(k < .5 ? i : i + 1, 1); if (k > 0 && k < 1) put(k < .5 ? i + 1 : i, k < .5 ? k : 1 - k); d.was = d.f;
};
const turn = t => {
  const k = 1 - Math.exp(-Math.min(.05, (t - last) / 1000 || .016) * 7); last = t; let busy = false;
  for (const d of days) { d.f += (d.to - d.f) * k; if (Math.abs(d.to - d.f) < .02) d.f = d.to; else busy = true; paint(d) }
  raf = busy ? requestAnimationFrame(turn) : 0;
};
const aim = () => {
  if (calm || !seen) return;
  const top = when.getBoundingClientRect().top, H = innerHeight;
  for (const d of days) d.to = clamp(Math.round(7 + clamp((top + d.y) / H * 2 - 1, -1.1, 1.1) * 7 + px * 4 + (d.i - 1) * 2), 0, 14);
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(turn) }
};
const measure = () => { const t = when.getBoundingClientRect().top; for (const d of days) { const r = d.cv.getBoundingClientRect(); d.y = r.top - t + r.height / 2 } };
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { measure(); aim() } }, { rootMargin: '10%' }).observe(when);
if (matchMedia('(hover: hover)').matches) when.addEventListener('pointermove', e => { px = e.clientX / innerWidth * 2 - 1; aim() });

/* цифры не отбирают сеть у заставки: грузятся после неё или как только гость начал листать */
let asked = false;
const load = () => { if (asked) return; asked = true; days.forEach(async d => { const im = new Image(); im.src = `bodies/day-${d.cv.dataset.day}.webp`; try { await im.decode() } catch { return } d.im = im; d.was = -1; paint(d); d.cv.closest('li').classList.add('in') }) };
new MutationObserver((_, o) => { if (scene.classList.contains('done')) { o.disconnect(); load() } }).observe(scene, { attributes: true, attributeFilter: ['class'] });

/* ---- меню разделов ---- */
const links = [...nav.children], parts = links.map(a => document.querySelector(a.getAttribute('href')));
let now = -2, queued = false, was = 0;
const mark = () => {
  queued = false; if (scrollY > 8) load(); aim();
  const y = innerHeight * .5; let k = -1; parts.forEach((p, i) => { if (p.getBoundingClientRect().top < y) k = i });
  const up = scrollY < was - 4, down = scrollY > was + 4; if (up || down) was = scrollY;
  if (k < 0 || down) nav.classList.remove('on'); else if (up) nav.classList.add('on');
  if (k === now) return; now = k;
  links.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
};
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(mark) } };
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', () => { measure(); ask() }); mark();

/* ---- фото бани во весь экран: листается пальцем, стрелками и кнопками ---- */
const zoom = $('zoom'), track = $('track'), go = d => track.scrollBy({ left: d * track.clientWidth, behavior: 'smooth' });
[...$('views').children].forEach((b, i) => b.addEventListener('click', () => { zoom.showModal(); document.documentElement.style.overflow = 'hidden'; track.scrollTo({ left: i * track.clientWidth, behavior: 'instant' }) }));
zoom.addEventListener('close', () => document.documentElement.style.overflow = '');
zoom.querySelector('.x').addEventListener('click', () => zoom.close());
zoom.querySelector('.prev').addEventListener('click', () => go(-1)); zoom.querySelector('.next').addEventListener('click', () => go(1));
zoom.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); go(e.key === 'ArrowLeft' ? -1 : 1) } });

/* ---- заставка кончилась: страница сама мягко съезжает к приветствию. Любое касание отменяет ---- */
let glide = 0, timer = 0;
const hold = () => { clearTimeout(timer); cancelAnimationFrame(glide) };
for (const t of ['pointerdown', 'touchstart', 'wheel', 'keydown']) addEventListener(t, hold, { passive: true });
let over = false;
new MutationObserver(() => {
  const done = scene.classList.contains('done'); if (done === over) return;   // «away» нас не касается
  over = done; hold(); if (calm || !done) return;
  timer = setTimeout(() => {
    if (scrollY > 4 || document.hidden) return;
    const to = $('hello').offsetTop, t0 = performance.now(), T = 1500;
    const f = t => { const q = Math.min(1, Math.max(0, (t - t0) / T)); scrollTo({ top: to * (q < .5 ? 4 * q ** 3 : 1 - (2 - 2 * q) ** 3 / 2), behavior: 'instant' }); if (q < 1) glide = requestAnimationFrame(f) };
    glide = requestAnimationFrame(f);
  }, 1900);
}).observe(scene, { attributes: true, attributeFilter: ['class'] });

$('replay').addEventListener('click', e => { e.preventDefault(); scene.scrollIntoView({ behavior: 'instant' }); $('again').click() });
}
