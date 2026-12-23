{
/* w, h — размер картинки тела в «метрах» модели; head — где стоит голова: [слева %, сверху %, ширина %]
   hat — колпак: [центр слева %, край сверху %, ширина %, наклон°]
   p — телефон, l — широкий экран: [x, y от пола, масштаб, слой]. Порядок в списке = порядок выхода */
const FIGS = [
  { id: 'hawkeye', w: 2.00, h: 2.46, head: [32.80, -11.79, 30.48], p: [84, 104, 86, 3], l: [118, 34, 128, 4] },
  { id: 'widow',   w: 2.00, h: 2.20, head: [35.18, -25.00, 28.51], p: [78, 14, 96, 5], l: [300, 20, 130, 6], glow: [[26.5, 43.6, 17], [79, 45, 17]] },
  { id: 'ironman', w: 2.00, h: 2.20, head: [38.29, -27.27, 28.60], p: [200, 2, 100, 7], l: [500, 6, 125, 8], glow: [[50, 25.2, 26], [80, 25.6, 18]] },
  { id: 'captain', w: 2.04, h: 2.20, head: [29.98, -25.00, 38.11], p: [303, 14, 96, 6], l: [692, 20, 130, 7] },
  { id: 'thor',    w: 2.12, h: 2.46, head: [35.66, -11.38, 28.49], p: [318, 104, 86, 3], l: [886, 34, 128, 4] },
  { id: 'hulk',    w: 2.48, h: 2.38, head: [31.68, -31.09, 35.38], p: [200, 96, 134, 1], l: [500, 68, 141, 1], hat: [54.5, -28.5, 26, 7] }
];

const stage = document.getElementById('stage'), scene = document.getElementById('scene');
const wide = matchMedia('(min-aspect-ratio: 1/1)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const put = (el, vars) => { for (const [k, v] of Object.entries(vars)) el.style.setProperty('--' + k, v) };

for (const f of FIGS) {
  const el = f.el = document.createElement('div');
  el.className = 'fig';
  put(el, { fw: f.w, fh: f.h, hx: f.head[0] + '%', hy: f.head[1] + '%', hw: f.head[2] + '%' });
  const pair = `<img class="body" src="bodies/${f.id}.webp" alt=""><img class="face" src="photos/head-${f.id}.webp" alt="">`
    + (f.hat ? `<img class="hat" src="bodies/hat.webp" alt="" style="left:${f.hat[0]}%;top:${f.hat[1]}%;width:${f.hat[2]}%;--tilt:${f.hat[3]}deg">` : '');
  const glow = (f.glow || []).map(([x, y, w]) => `<i class="glow" style="--gx:${x}%;--gy:${y}%;--gw:${w}%"></i>`).join('');
  el.innerHTML = `<div class="mirror" aria-hidden="true">${pair}</div><div class="up">${pair}${glow}</div>`;
  f.up = el.lastChild;
  f.ready = Promise.all([...f.up.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
  stage.append(el);
}
const place = () => FIGS.forEach(f => { const [x, y, s, z] = wide.matches ? f.l : f.p; put(f.el, { x, y, s, z }) });
place();
wide.addEventListener('change', place);

let run = 0;
const wait = ms => new Promise(r => setTimeout(r, ms)), soon = f => Promise.race([f.ready, wait(6000)]);   // каждый выходит, как только загрузился сам

/* фигура поднимается чёрным силуэтом, и на неё включают свет */
function rise(f, ms, from) {
  f.el.classList.add('in');
  const a = f.up.animate([
    { transform: `translateY(${from}%)`, filter: 'brightness(0)', easing: 'cubic-bezier(.16,.9,.25,1)' },
    { filter: 'brightness(.34)', offset: .26 },
    { filter: 'brightness(1.28)', offset: .6 },
    { transform: 'none', filter: 'brightness(1)' }
  ], { duration: ms });
  setTimeout(() => f.el.classList.add('land'), ms * .5);
  return a.finished.catch(() => {});
}
async function show() {
  const me = ++run, stop = () => me !== run;
  scene.classList.remove('done', 'on');
  Popper.clear();
  for (const f of FIGS) { f.el.classList.remove('in', 'land'); f.up.getAnimations().forEach(a => a.cancel()) }
  if (calm.matches) { FIGS.forEach(f => f.el.classList.add('in', 'land')); return scene.classList.add('on', 'done') }
  await wait(180);
  for (const f of FIGS.slice(0, -1)) { await soon(f); if (stop()) return; rise(f, 640, 52); await wait(270) }
  const hulk = FIGS.at(-1);
  await Promise.all([wait(330), soon(hulk)]);
  if (stop()) return;
  setTimeout(() => !stop() && scene.classList.add('on'), 420);
  await rise(hulk, 1050, 58);
  if (stop()) return;
  await Popper.fire(stop);
  if (!stop()) scene.classList.add('done');
}
document.getElementById('again').onclick = show;
new IntersectionObserver(([e]) => { scene.classList.toggle('away', !e.isIntersecting); if (e.isIntersecting) Popper.wake() }, { rootMargin: '-2px' }).observe(scene);
show();
}
