/* Золотые даты, меню, навигация */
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

/* ---- меню: доска поднимается к гостю, предметы в арках сдвигаются относительно фона, золото ловит свет ---- */
const board = document.getElementById('board');
if (!calm) {
  const arches = [...board.querySelectorAll('.arch')].map(el => ({ el, bg: el.querySelector('.bg'), fg: el.querySelector('.fg'), x: 0 })), mouse = matchMedia('(hover: hover)').matches;
  let open = 0, sh = 0, bx = 0;
  if (mouse) board.addEventListener('pointermove', e => bx = e.clientX / innerWidth * 2 - 1);
  GL3.loop(board, (t, dt) => {
    const top = board.offsetTop - scrollY, k = 1 - Math.exp(-dt * 8), H = innerHeight;
    open += (clamp((1.02 - top / H) / .6, 0, 1) - open) * k; sh += (top / H * 90 + bx * 26 - sh) * k;
    board.style.transform = open > .998 ? '' : `perspective(1500px) rotateX(${((1 - open) ** 1.4 * -30).toFixed(2)}deg)`;
    board.style.setProperty('--sh', sh.toFixed(1) + '%');
    arches.forEach((a, i) => {
      const r = a.el.getBoundingClientRect(); if (r.bottom < -40 || r.top > H + 40) return;
      const y = clamp((r.top + r.height / 2) / H * 2 - 1, -1, 1); a.x += ((mouse ? bx : 0) + Math.sin(t * .6 + i * 1.1) * .45 - a.x) * k;
      const u = r.width / 100;
      a.fg.style.transform = `translateX(${(a.x * 1.9 * u).toFixed(2)}px) scale(${(1.035 - Math.abs(y) * .035).toFixed(4)})`;
      a.bg.style.transform = `translate(${(a.x * -2.2 * u).toFixed(2)}px, ${(y * -3.4 * u).toFixed(2)}px)`;
    });
  });
}

/* ---- меню разделов появляется после заставки ---- */
const nav = document.getElementById('nav'), links = [...nav.children], parts = links.map(a => document.querySelector(a.getAttribute('href'))), scene = document.getElementById('scene');
const mark = () => { nav.classList.toggle('on', scene.getBoundingClientRect().bottom < innerHeight * .35); let k = -1; parts.forEach((p, i) => { if (p.getBoundingClientRect().top < innerHeight * .5) k = i }); links.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')) };
addEventListener('scroll', mark, { passive: true }); mark();
document.getElementById('replay').addEventListener('click', e => { e.preventDefault(); scene.scrollIntoView({ behavior: 'instant' }); document.getElementById('again').click() });
}
