/* Золотые даты, меню-книга, навигация */
{
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---- цифры: 19 готовых ракурсов от -36° до 36°, поворот от прокрутки и мыши ---- */
const days = [...document.querySelectorAll('.days canvas')].map(cv => ({ cv, c: cv.getContext('2d'), im: null, f: 9, was: -1 })), when = document.getElementById('when');
let px = 0;
if (matchMedia('(hover: hover)').matches) when.addEventListener('pointermove', e => px = e.clientX / innerWidth * 2 - 1);
const paint = d => {
  if (!d.im || Math.abs(d.f - d.was) < .02) return;
  const W = d.im.naturalWidth / 5, H = d.im.naturalHeight / 4, i = Math.min(17, d.f | 0), k = clamp((d.f - i - .32) / .36, 0, 1), put = (n, a) => { d.c.globalAlpha = a; d.c.drawImage(d.im, n % 5 * W, (n / 5 | 0) * H, W, H, (d.cv.width - W) / 2, 0, W, H) };
  d.c.clearRect(0, 0, d.cv.width, H); put(k < .5 ? i : i + 1, 1); if (k > 0 && k < 1) put(k < .5 ? i + 1 : i, k < .5 ? k : 1 - k); d.was = d.f;
};
GL3.near(when, () => days.forEach(async d => {
  const im = new Image(); im.src = `bodies/day-${d.cv.dataset.day}.webp`; try { await im.decode() } catch { return } d.im = im; paint(d); d.cv.closest('li').classList.add('in');
}));
if (!calm) GL3.loop(when, (t, dt) => days.forEach((d, i) => {
  const r = d.cv.getBoundingClientRect(), y = clamp((r.top + r.height / 2) / innerHeight * 2 - 1, -1.1, 1.1), to = clamp(Math.round(9 + y * 8 + px * 5 + (i - 1) * 2), 0, 18);
  d.f += (to - d.f) * (1 - Math.exp(-dt * 7)); paint(d);
}));

/* ---- меню-книга раскрывается по мере прокрутки, золото букв ловит свет ---- */
const book = document.getElementById('book'), wide = matchMedia('(min-width: 860px)');
if (!calm) {
  book.classList.add('live');
  let open = 0, sh = 0, bx = 0;
  if (matchMedia('(hover: hover)').matches) book.addEventListener('pointermove', e => bx = e.clientX / innerWidth * 2 - 1);
  GL3.loop(book, (t, dt) => {
    const r = book.getBoundingClientRect(), y = r.top / innerHeight, to = clamp((1.02 - y) / .62, 0, 1), k = 1 - Math.exp(-dt * 8);
    open += (to - open) * k; sh += (y * 90 + bx * 26 - sh) * k;
    const second = wide.matches ? open : clamp((1.05 - book.lastElementChild.offsetTop / innerHeight - y) / .5, 0, 1);
    book.style.setProperty('--open', (1 - open) ** 1.4); book.style.setProperty('--open2', (1 - second) ** 1.4); book.style.setProperty('--sh', sh.toFixed(1) + '%');
  });
}

/* ---- меню разделов появляется после заставки ---- */
const nav = document.getElementById('nav'), links = [...nav.children], parts = links.map(a => document.querySelector(a.getAttribute('href'))), scene = document.getElementById('scene');
const mark = () => { nav.classList.toggle('on', scene.getBoundingClientRect().bottom < innerHeight * .35); let k = -1; parts.forEach((p, i) => { if (p.getBoundingClientRect().top < innerHeight * .5 && !(wide.matches && p.id === 'bar')) k = i }); links.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')) };
addEventListener('scroll', mark, { passive: true }); mark();
document.getElementById('replay').addEventListener('click', e => { e.preventDefault(); scene.scrollIntoView({ behavior: 'instant' }); document.getElementById('again').click() });
}
