{
/* ====== ГОСТИ. Здесь можно вписать имена (name) и поменять шутки ======
   p — место на телефоне, l — место на широком экране: [x, y, высота, слой] */
const GUESTS = [
  { id: 'hawkeye', name: '', hero: 'Соколиный глаз', joke: 'Ещё ни разу не промахнулся мимо торта', pow: 'Дзынь!', c: '#9a6be0', p: [80, 112, 214, 3], l: [128, 52, 284, 5] },
  { id: 'widow', name: '', hero: 'Чёрная вдова', joke: 'Стойка боевая, а удар держит только пицца', pow: 'Кия!', c: '#62e0ff', p: [82, 12, 226, 5], l: [306, 34, 290, 6] },
  { id: 'ironman', name: '', hero: 'Железный человек', joke: 'Костюм стоит миллиард, очки бесценны', pow: 'Бам!', c: '#ffc23d', p: [200, 6, 240, 7], l: [500, 18, 296, 8] },
  { id: 'captain', name: '', hero: 'Капитан Америка', joke: 'Язык за зубами держать не умеет', pow: 'Бонк!', c: '#2f66c4', p: [314, 12, 226, 6], l: [690, 34, 290, 7] },
  { id: 'thor', name: '', hero: 'Тор', joke: 'Молот настроен в ля минор', pow: 'Трах!', c: '#d92a3c', p: [320, 112, 214, 3], l: [868, 52, 284, 5] },
  { id: 'hulk', name: '', hero: 'Халк, он же Шрек', joke: 'Злится ровно до первого куска торта', pow: 'Тооорт!', c: '#7cc552', p: [200, 70, 480, 1], l: [500, 0, 600, 1] }
];

const $ = id => document.getElementById(id);
const scene = $('scene'), stage = $('stage'), card = $('card'), title = $('title'), ctl = $('ctl');
const wide = matchMedia('(min-aspect-ratio: 1/1)');
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- расставляем героев ---------- */
for (const [i, g] of GUESTS.entries()) {
  const b = g.el = document.createElement('button');
  b.type = 'button';
  b.className = 'hero ' + g.id;
  b.setAttribute('aria-label', g.hero);
  b.style.setProperty('--d', -i * .73 + 's');
  b.innerHTML = `<div class="mover"><div class="bob">${art[g.id]}</div></div>`;
  g.mover = b.firstChild;
  b.onclick = () => poke(g);
  stage.append(b);
}
function place() {
  for (const g of GUESTS) {
    const [x, y, h, z] = g.at = wide.matches ? g.l : g.p;
    for (const [k, v] of Object.entries({ x, y, h, z })) g.el.style.setProperty('--' + k, v);
  }
}
place();
wide.addEventListener('change', place);

/* ---------- время и отмена ---------- */
let run = 0, live = new Set(), props = new Set();
class Stop extends Error {}
const wait = async ms => { const r = run; await new Promise(f => setTimeout(f, ms)); if (r !== run) throw new Stop(); };
async function anim(el, frames, opt) {
  const r = run, a = el.animate(frames, { fill: 'both', easing: 'ease-out', ...opt });
  live.add(a);
  try { await a.finished } catch { throw new Stop() } finally { live.delete(a) }
  if (r !== run) throw new Stop();
  /* поза закончилась: снимаем и её, и все удержанные до неё */
  if (!opt.keep) for (const x of [a, ...el.getAnimations()]) if (x.playState === 'finished') x.cancel();
}
/* фоновая анимация, которую никто не ждёт */
const fx = (...a) => anim(...a).catch(e => { if (!(e instanceof Stop)) throw e });
const T = (y, sx = 1, sy = sx, rot = 0, x = 0) => ({ transform: `translate(${x}%,${y}%) rotate(${rot}deg) scale(${sx},${sy})` });
const part = (g, s) => g.el.querySelector(s);
const prop = el => { props.add(el); return el };
const drop = el => { props.delete(el); el.remove() };

/* ---------- эффекты ---------- */
async function pow(g, lift = 0) {
  const [x, y, h] = g.at, big = g.id === 'hulk', p = prop(document.createElement('div'));
  const side = big ? 1 : x > stageW() / 2 ? -1 : 1;
  p.className = 'pow'; p.textContent = g.pow;
  const lim = wide.matches ? 70 : 86, px = Math.max(lim, Math.min(stageW() - lim, x + side * h * (big ? .3 : .24)));
  p.style.setProperty('--px', px);
  p.style.setProperty('--py', 600 - y - h * (.97 + lift));
  stage.append(p);
  await fx(p, [{ transform: 'scale(0) rotate(-30deg)' }, { transform: 'scale(1.25) rotate(8deg)', offset: .22 }, { transform: 'scale(1) rotate(-5deg)', offset: .35 }, { transform: 'scale(1) rotate(-5deg)', offset: .85 }, { transform: 'scale(0) rotate(10deg)' }], { duration: big ? 1500 : 950 });
  drop(p);
}
const stageW = () => wide.matches ? 1000 : 400;
const quake = (k = 1) => fx(stage, [0, -7, 6, -4, 3, 0].map(y => ({ transform: `translateX(-50%) translateY(${y * k}px)` })), { duration: 340 });
/* всех, кто уже стоит, подбрасывает */
const hop = (k, but) => GUESTS.forEach((g, i) => g !== but && g.el.classList.contains('in') &&
  fx(g.mover, [T(0), T(-k, .97, 1.05, i % 2 ? 4 : -4), T(0, 1.08, .92), T(0)], { duration: 380 + i * 18 }));

function showCard(g) {
  card.style.setProperty('--c', g.c);
  card.classList.toggle('right', GUESTS.indexOf(g) > 2);
  card.replaceChildren();
  const f = document.createElement('figure'), t = document.createElement('div'), img = new Image();
  img.alt = g.name || 'Гость в роли: ' + g.hero;
  img.onerror = () => f.remove();
  img.src = `photos/${g.id}.jpg`;
  f.append(img);
  for (const [tag, text] of [['i', g.name], ['b', g.hero], ['span', g.joke]]) if (text) t.append(Object.assign(document.createElement(tag), { textContent: text }));
  card.append(f, t);
  card.classList.add('on');
  title.classList.remove('on');
  if (!calm.matches) fx(card, [{ transform: 'translateY(-130%) rotate(-8deg)' }, { transform: 'translateY(6%) rotate(2deg)', offset: .6 }, { transform: 'none' }], { duration: 420 });
}
const hideCard = () => card.classList.remove('on');

/* ---------- выход каждого героя ---------- */
const LAND = [T(0, 1.22, .74), T(-9, .94, 1.09), T(0, 1.06, .95), T(0)];
const land = g => { quake(.7); return anim(g.mover, LAND, { duration: 420 }) };
const DOWN = 195;

const enter = {
  /* высунулся, огляделся, спрятался — и выпрыгнул */
  async hawkeye(g) {
    await anim(g.mover, [T(DOWN), T(wide.matches ? 62 : 104)], { duration: 380, keep: 1 });
    fx(part(g, '.head'), [0, -16, -16, 16, 16, 0].map(r => ({ transform: `rotate(${r}deg)` })), { duration: 700 });
    await wait(720);
    await anim(g.mover, [T(wide.matches ? 62 : 104), T(DOWN)], { duration: 170, keep: 1 });
    await anim(g.mover, [T(DOWN, .8, 1.25), T(-34, .92, 1.1), T(0)], { duration: 520 });
    await land(g);
    pow(g);
    fx(part(g, '.string'), [{ d: 'path("M58 136L142 260L58 376")' }, { d: 'path("M58 136L46 260L58 376")' }, { d: 'path("M58 136L66 260L58 376")' }, { d: 'path("M58 136L58 260L58 376")' }, { d: 'path("M58 136L142 260L58 376")' }], { duration: 900 });
    fx(part(g, '.arrow'), [{ transform: 'none' }, { transform: 'translateX(-900px)', offset: .3 }, { transform: 'translateX(-900px)', opacity: 0, offset: .8 }, { transform: 'none', opacity: 0, offset: .81 }, { transform: 'none', opacity: 1 }], { duration: 1100, easing: 'linear' });
  },
  /* тройное сальто */
  async widow(g) {
    await anim(g.mover, [T(DOWN, 1, 1, -720), { ...T(-62, 1, 1, -260), offset: .6 }, T(0)], { duration: 860, easing: 'linear' });
    await land(g);
    pow(g);
  },
  /* перелетел, стукнулся о потолок, свалился */
  async ironman(g) {
    g.el.classList.add('flying');
    await anim(g.mover, [T(150), T(wide.matches ? -62 : -120)], { duration: 520, easing: 'cubic-bezier(.4,0,.9,.6)', keep: 1 });
    g.el.classList.remove('flying');
    const up = wide.matches ? -62 : -120;
    pow(g, wide.matches ? .5 : 1.1); quake(.8);
    await anim(g.mover, [T(up, 1.2, .8), T(up, 1, 1, 14), T(up, 1, 1, -10)], { duration: 330, keep: 1 });
    await anim(g.mover, [T(up, 1, 1, -10), T(0, .9, 1.12)], { duration: 330, easing: 'ease-in' });
    await land(g);
  },
  /* сначала щит, потом из-за него лицо */
  async captain(g) {
    const s = part(g, '.shield');
    fx(s, [{ transform: 'translate(-72px,-165px) rotate(-360deg) scale(1.25)' }, { transform: 'translate(-72px,-165px) rotate(0) scale(1.25)' }], { duration: 760, keep: 1 });
    await anim(g.mover, [T(DOWN), T(-14, .95, 1.08), T(0)], { duration: 620 });
    await land(g);
    await wait(120);
    pow(g);
    await anim(s, [{ transform: 'translate(-72px,-165px) scale(1.25)' }, { transform: 'translate(20px,20px) scale(.95) rotate(20deg)', offset: .7 }, { transform: 'none' }], { duration: 380 });
  },
  /* молния и падение с неба */
  async thor(g) {
    const b = prop(document.createElementNS('http://www.w3.org/2000/svg', 'svg'));
    b.setAttribute('class', 'bolt'); b.setAttribute('viewBox', '0 0 100 700'); b.setAttribute('preserveAspectRatio', 'none');
    b.innerHTML = `<path d="M60 0L20 260L52 250L14 470L48 458L30 700L92 410L58 424L90 214L58 226L88 0Z" fill="#fffbe0" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`;
    b.style.setProperty('--bx', g.at[0]);
    stage.append(b);
    fx($('flash'), [{ opacity: 0 }, { opacity: .6 }, { opacity: 0 }], { duration: 420 });
    fx(b, [{ opacity: 1 }, { opacity: 1, offset: .6 }, { opacity: 0 }], { duration: 480 }).then(() => drop(b));
    await wait(160);
    await anim(g.mover, [T(-340, .85, 1.25), T(0, .9, 1.15)], { duration: 330, easing: 'ease-in' });
    pow(g); hop(10, g);
    await land(g);
  },
  /* земля дрожит, все смотрят вверх, за спинами поднимается гора */
  async hulk(g) {
    hideCard();
    for (const k of [1, 1.5, 2.1]) { quake(k); hop(7 * k, g); await wait(560); }
    scene.classList.add('look-up');
    g.el.classList.add('in');
    const peek = wide.matches ? 62 : 58;
    await anim(g.mover, [T(118), T(peek)], { duration: 700, keep: 1 });
    await wait(520);
    showCard(g);
    await anim(g.mover, [T(peek), T(peek + 5, 1.04, .96), T(-6, .97, 1.05), T(0, 1.05, .95), T(0)], { duration: 1150, easing: 'ease-in-out' });
    quake(2.4); hop(20, g); pow(g);
    fx(part(g, '.top'), [0, -7, 7, -6, 6, 0].map(r => ({ transform: `rotate(${r}deg) scale(${r ? 1.07 : 1})` })), { duration: 800 });
    await wait(1700);
  }
};

/* ---------- конфетти ---------- */
let confettiRun = 0;
function confetti() {
  if (calm.matches) return;
  const cv = $('confetti'), c = cv.getContext('2d'), k = Math.min(devicePixelRatio, 2), me = ++confettiRun;
  const W = cv.width = cv.clientWidth * k, H = cv.height = cv.clientHeight * k;
  const col = ['#ffd257', '#ff4f6d', '#62e0ff', '#7cc552', '#fff6e6', '#9a6be0'];
  const bits = Array.from({ length: 150 }, (_, i) => {
    const l = i % 2, a = (l ? -.36 : -.64) * Math.PI + (Math.random() - .5) * .7, v = (.55 + Math.random() * .75) * H * .024;
    return { x: l ? 0 : W, y: H * .72, vx: Math.cos(a) * v * .8, vy: Math.sin(a) * v, r: Math.random() * 6, s: (5 + Math.random() * 6) * k, w: .1 + Math.random() * .2, c: col[i % 6] };
  });
  let last = performance.now();
  (function tick(now) {
    if (me !== confettiRun) return c.clearRect(0, 0, W, H);
    const dt = Math.min(2.5, (now - last) / 16.7 || 1); last = now;
    c.clearRect(0, 0, W, H);
    let left = 0;
    for (const b of bits) {
      b.vy += H * .00042 * dt; b.vx *= .985 ** dt; b.vy = Math.min(b.vy, H * .006);
      b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.w * dt;
      if (b.y > H + 20) continue;
      left++;
      c.save(); c.translate(b.x, b.y); c.rotate(b.r); c.scale(1, Math.cos(b.r * 1.7)); c.fillStyle = b.c; c.fillRect(-b.s, -b.s / 2, b.s * 2, b.s); c.restore();
    }
    if (left) requestAnimationFrame(tick);
  })(last);
}

/* ---------- сценарий ---------- */
function reset() {
  run++; confettiRun++;
  for (const a of [...live]) a.cancel();
  for (const g of GUESTS) for (const a of g.el.getAnimations({ subtree: true })) if (!(a instanceof CSSAnimation) && !(a instanceof CSSTransition)) a.cancel();
  for (const p of [...props]) drop(p);
  scene.classList.remove('done', 'look-up');
  for (const g of GUESTS) g.el.classList.remove('in', 'flying');
  title.classList.remove('on'); hideCard();
}
function finale() {
  for (const g of GUESTS) g.el.classList.add('in');
  scene.classList.remove('look-up');
  scene.classList.add('done');
  hideCard();
  title.classList.add('on');
  ctl.textContent = 'Ещё раз';
  if (calm.matches) return;
  fx(title, [{ transform: 'scale(2.6) rotate(-9deg)', opacity: 0 }, { transform: 'scale(.93) rotate(2deg)', opacity: 1, offset: .55 }, { transform: 'none' }], { duration: 480, easing: 'ease-in' });
  confetti();
}
async function show() {
  reset();
  if (calm.matches) return finale();
  ctl.textContent = 'Пропустить';
  try {
    await wait(500);
    for (const g of GUESTS) {
      if (g.id !== 'hulk') { g.el.classList.add('in'); showCard(g); }
      await enter[g.id](g);
      await wait(g.id === 'hulk' ? 0 : 850);
    }
    finale();
  } catch (e) { if (!(e instanceof Stop)) { console.error(e); reset(); finale(); } }
}

/* нажали на героя: подпрыгнул и показал карточку */
let back;
function poke(g) {
  clearTimeout(back);
  showCard(g);
  if (!calm.matches) { fx(g.mover, [T(0, 1.12, .86), T(-22, .93, 1.1, 5), T(0, 1.1, .9), T(0)], { duration: 520 }); pow(g); if (g.id === 'hulk') { quake(2); hop(14, g); } }
  const r = run;
  back = setTimeout(() => { if (r === run) { hideCard(); title.classList.add('on'); } }, 3200);
}

ctl.onclick = () => scene.classList.contains('done') ? show() : (reset(), finale());
const heads = GUESTS.map(g => Object.assign(new Image(), { src: `photos/head-${g.id}.webp` }).decode().catch(() => {}));
Promise.race([Promise.all([document.fonts?.ready, ...heads]), new Promise(r => setTimeout(r, 4000))]).then(show);
}
