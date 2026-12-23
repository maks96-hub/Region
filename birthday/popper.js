/* Финальный залп: две хлопушки из нижних углов, фольга, ленты, дым; часть конфетти остаётся на полу. */
const Popper = (() => {
  const scene = document.getElementById('scene'), stage = document.getElementById('stage');
  const back = document.getElementById('confetti-back'), front = document.getElementById('confetti-front');
  const guns = [...document.querySelectorAll('.popper')];
  /* картинка хлопушки 367x720: где раструб и где низ рукояти, доли высоты */
  const RATIO = 720 / 367, MOUTH = .14, GRIP = .84;
  const rnd = (a, b) => a + Math.random() * (b - a), bell = () => (Math.random() + Math.random() + Math.random()) / 1.5 - 1;
  const pick = a => a[Math.random() * a.length | 0];

  /* фольга: 9 ступеней яркости на цвет, верхняя — блик */
  const METAL = [[255, 184, 66], [255, 184, 66], [214, 142, 44], [206, 18, 40], [150, 8, 26], [232, 233, 238]].map(c =>
    Array.from({ length: 9 }, (_, i) => `rgb(${c.map(v => i === 8 ? 255 - (255 - v) * .22 | 0 : v * (.26 + i * .105) | 0)})`));
  const tone = (m, k) => METAL[m][k > .965 ? 8 : Math.min(7, k * 8 | 0)];

  let parts = [], ribbons = [], puffs = [], raf = 0, W, H, floorY, unit;

  function size() {
    W = scene.clientWidth; H = scene.clientHeight;
    const k = Math.min(devicePixelRatio || 1, W > H ? 1.5 : 1.6);
    for (const c of [back, front]) { c.width = W * k; c.height = H * k; c.getContext('2d').setTransform(k, 0, 0, k, 0, 0) }
    floorY = scene.querySelector('.floor').offsetTop;
    unit = Math.max(54, Math.min(W * .19, H * .15, 132));          // ширина хлопушки
  }
  /* полёт с сопротивлением воздуха: быстро вылетели, затормозили, плавно падают */
  const fly = (p, t, q = 1) => {
    const e = 1 - Math.exp(-p.k * t);
    return [p.x + p.vx * q / p.k * e, p.y + p.vy * q / p.k * e + p.fall * (t - e / p.k)];
  };
  function shoot(x, y, ang, now) {
    const wide = W > H, reach = wide ? Math.min(H * 1.05, W * .62) : H * .86, dir = Math.sign(ang);
    const launch = (spread, far) => { const a = ang + bell() * spread + dir * (wide ? .10 : 0), d = reach * far, k = rnd(2.3, 3.5); return { x, y, k, vx: Math.sin(a) * d * k, vy: -Math.cos(a) * d * k, t0: now + rnd(0, 70) } };
    for (let i = 0, n = wide ? 260 : 190; i < n; i++) {
      const near = i % 5 === 0, s = unit * rnd(.055, .105) * (near ? 1.5 : 1);
      parts.push({ ...launch(.62, Math.sqrt(rnd(.03, 1.1))), fall: H * rnd(.21, .34), w: s, h: s * pick([.5, .62, 1, 1.5]), m: Math.random() * METAL.length | 0,
        a: rnd(0, 6.3), wa: rnd(-3, 3), b: rnd(0, 6.3), wb: rnd(5, 13) * pick([-1, 1]), sw: unit * rnd(.04, .22), f: rnd(1.5, 3.4), ph: rnd(0, 6.3), near, land: near ? Infinity : floorY + (H - floorY) * Math.pow(Math.random(), .8) * .96 + 3 });
    }
    for (let i = 0, n = wide ? 9 : 7; i < n; i++)
      ribbons.push({ ...launch(.44, rnd(.62, 1.08)), k: rnd(2.2, 2.7), fall: H * rnd(.24, .33), m: pick([0, 0, 3, 5]), len: rnd(.26, .42), turns: rnd(3.2, 5.4), amp: unit * rnd(.10, .17), w: unit * rnd(.055, .085), ph: rnd(0, 6.3), sp: rnd(2, 4) * dir, near: i % 3 === 0 });
    for (let i = 0; i < 7; i++) { const a = ang + bell() * .3, d = unit * rnd(.6, 2.6); puffs.push({ x, y, dx: Math.sin(a) * d, dy: -Math.cos(a) * d, r: unit * rnd(.5, 1.15), t0: now + i * 14, life: rnd(700, 1300) }) }
    puffs.push({ x, y, flash: 1, t0: now, life: 170, ang });
  }

  function chip(c, x, y, p, a, b, squash) {
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), k = Math.abs(Math.cos(b * 1 + a * .5 - .5));
    c.save(); c.translate(x, y); if (squash) c.scale(1, squash); c.transform(ca, sa, -sa * cb, ca * cb, 0, 0);
    c.fillStyle = tone(p.m, k); c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); c.restore();
  }
  function ribbon(c, r, t) {
    const N = 44, e = 1 - Math.exp(-r.k * t * 1.3), pts = [];
    for (let i = 0; i <= N; i++) {
      const q = i / N, [x, y] = fly(r, t, 1 - r.len * q), l = Math.hypot(r.vx, r.vy), nx = -r.vy / l, ny = r.vx / l, ph = q * r.turns * 6.283 + r.ph + t * r.sp, A = r.amp * e * (.35 + .65 * q);
      pts.push([x + nx * Math.sin(ph) * A + Math.sin(t * 1.7 + q * 3 + r.ph) * r.amp * .8 * e, y + ny * Math.sin(ph) * A + Math.cos(ph) * A * .5, Math.cos(ph)]);
    }
    for (let i = 0; i < N; i++) {
      const [x1, y1, c1] = pts[i], [x2, y2, c2] = pts[i + 1], w = r.w * .5;
      c.fillStyle = tone(c1 > 0 ? r.m : r.m === 3 ? 4 : 2, .18 + .82 * Math.abs(c1));
      const o1 = w * (.28 + .72 * Math.abs(c1)), o2 = w * (.28 + .72 * Math.abs(c2));
      c.beginPath(); c.moveTo(x1, y1 - o1); c.lineTo(x2, y2 - o2); c.lineTo(x2 + .4, y2 + o2); c.lineTo(x1 + .4, y1 + o1); c.fill();
    }
  }
  function frame(now) {
    if (scene.classList.contains('away')) { raf = 0; return }   // заставки не видно: спим, wake() разбудит
    const B = back.getContext('2d'), C = front.getContext('2d');
    B.clearRect(0, 0, W, H); C.clearRect(0, 0, W, H);
    let busy = false;
    for (const p of parts) {
      const c = p.near ? C : B;
      if (p.rest) { chip(c, ...p.rest); continue }
      const t = (now - p.t0) / 1000; busy = true;
      if (t < 0) continue;
      const calm = Math.min(1, t * 1.2), [x0, y] = fly(p, t), x = x0 + Math.sin(t * p.f + p.ph) * p.sw * calm;
      if (y > H + 30) { p.gone = 1; continue }
      const a = p.a + p.wa * t, b = p.b + p.wb * t * (.45 + .55 * Math.exp(-t));
      if (t > .6 && y >= p.land) {
        /* легла на пол: сплющена перспективой, ближе к зрителю крупнее */
        const d = .62 + .6 * (p.land - floorY) / (H - floorY); p.w *= d; p.h *= d;
        p.rest = [x, p.land, p, a, rnd(-.5, .5), .38];
      }
      chip(c, x, y, p, a, b);
    }
    for (const r of ribbons) { const t = (now - r.t0) / 1000; if (t < 0) { busy = true; continue } if (fly(r, t, 1 - r.len)[1] > H + 60 && fly(r, t)[1] > H + 60) { r.gone = 1; continue } busy = true; ribbon(r.near ? C : B, r, t) }
    C.globalCompositeOperation = 'screen';
    for (const s of puffs) {
      const q = (now - s.t0) / s.life; if (q < 0 || q >= 1) { if (q >= 1) s.gone = 1; continue } busy = true;
      if (s.flash) {
        const o = 1 - q, R = unit * 3.4, g = C.createRadialGradient(s.x, s.y, 0, s.x, s.y, R); g.addColorStop(0, `rgba(255,250,232,${o})`); g.addColorStop(.16, `rgba(255,214,130,${o * .7})`); g.addColorStop(1, 'rgba(255,150,40,0)'); C.fillStyle = g; C.fillRect(s.x - R, s.y - R, R * 2, R * 2);
        const L = Math.max(W, H) * .8, w = C.createRadialGradient(s.x, s.y, 0, s.x, s.y, L); w.addColorStop(0, `rgba(255,222,170,${o * .22})`); w.addColorStop(1, 'rgba(255,200,120,0)'); C.fillStyle = w; C.fillRect(0, 0, W, H);
        continue;
      }
      const e = 1 - (1 - q) ** 3, x = s.x + s.dx * e, y = s.y + s.dy * e, R = s.r * (.35 + e), g = C.createRadialGradient(x, y, 0, x, y, R), o = .17 * (1 - q) ** 1.5;
      g.addColorStop(0, `rgba(214,214,224,${o})`); g.addColorStop(.6, `rgba(170,172,186,${o * .45})`); g.addColorStop(1, 'rgba(150,150,170,0)'); C.fillStyle = g; C.fillRect(x - R, y - R, R * 2, R * 2);
    }
    C.globalCompositeOperation = 'source-over';
    parts = parts.filter(p => !p.gone); ribbons = ribbons.filter(r => !r.gone); puffs = puffs.filter(s => !s.gone);
    raf = busy ? requestAnimationFrame(frame) : 0;
  }

  function clear() {
    cancelAnimationFrame(raf); raf = 0; parts = []; ribbons = []; puffs = [];
    for (const c of [back, front]) c.getContext('2d').clearRect(0, 0, c.width, c.height);
    for (const g of guns) { g.classList.remove('on'); g.getAnimations().forEach(a => a.cancel()) }
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));

  async function fire(stop) {
    size();
    const wide = W > H, ph = unit * RATIO, tilt = wide ? 32 : 17, px = wide ? W * .045 + unit * .1 : W * .085, py = H - unit * .12;
    const pose = (a, down, kick = 0) => `translateY(${down}px) rotate(${a}deg) translateY(${kick}px)`;
    guns.forEach((g, i) => {
      const x = i ? W - px : px, a = i ? -tilt : tilt;
      g.style.cssText = `width:${unit}px;left:${x - unit / 2}px;top:${py - ph * GRIP}px;transform:${pose(a, 0)}`;
      g.classList.add('on');
      g.animate([{ transform: pose(a * .2, ph * 1.3) }, { transform: pose(a * 1.12, -unit * .08), offset: .72 }, { transform: pose(a, 0) }], { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1)' });
    });
    await wait(470);
    for (const [i, g] of guns.entries()) {
      if (stop()) return;
      const s = i ? -1 : 1, a = tilt * s, r = a * Math.PI / 180, L = ph * (GRIP - MOUTH);
      g.animate([{ transform: pose(a, 0) }, { transform: pose(a - 5 * s, 0, unit * .30), offset: .16 }, { transform: pose(a + 2 * s, 0, -unit * .04), offset: .6 }, { transform: pose(a, 0) }], { duration: 420, easing: 'ease-out' });
      stage.animate({ translate: ['0 0', `${-3 * s}px 4px`, `${2 * s}px -2px`, '0 0'] }, { duration: 260 });
      shoot((i ? W - px : px) + Math.sin(r) * L, py - Math.cos(r) * L, r, performance.now());
      if (!raf) raf = requestAnimationFrame(frame);
      if (!i) await wait(130);
    }
    await wait(900);
    if (stop()) return;
    await Promise.all(guns.map((g, i) => g.animate([{ transform: pose(i ? -tilt : tilt, 0) }, { transform: pose(0, ph * 1.4) }], { duration: 380, easing: 'cubic-bezier(.6,0,.9,.4)', fill: 'forwards' }).finished.catch(() => {})));
    if (!stop()) guns.forEach(g => g.classList.remove('on'));
  }
  let last = innerWidth;
  addEventListener('resize', () => { if (Math.abs(innerWidth - last) > 1) { last = innerWidth; clear() } });
  const wake = () => { if (!raf && (parts.length || ribbons.length || puffs.length)) raf = requestAnimationFrame(frame) };
  return { fire, clear, wake };
})();
