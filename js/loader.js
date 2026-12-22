// Заставка: гильош, узор с циферблатов дорогих часов, гравируется линия за линией.
const TAU = Math.PI * 2, STEPS = 420;

export function dial(root) {
  const cv = root.querySelector('canvas'), g = cv.getContext('2d');
  const s = { progress: 0, glass: 0, fly: 0, hole: 0, dead: false };
  let W, H, R, D, S, curves = [], plates = [], layer;
  const sheet = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c.getContext('2d'); };
  const size = () => {
    const d = D = Math.min(devicePixelRatio, 2); W = innerWidth; H = innerHeight; R = Math.min(H * .24, W * .33);
    root.style.setProperty('--r', R + 'px');
    cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    S = Math.ceil(R * 2.36 * 2); layer = sheet(S * d);
    plates = [1, -1].map(dir => { const c = sheet(S * d); c.setTransform(d, 0, 0, d, S * d / 2, S * d / 2); c.lineWidth = .8; c.lineCap = 'round'; c.strokeStyle = '#fff'; return { dir, c }; });
    // два семейства волн навстречу друг другу: на пересечениях появляется муар
    curves = [];
    for (let k = 0; k < 30; k++) for (const dir of [1, -1]) {
      const p = new Float32Array((STEPS + 1) * 2), base = R * (1.2 + k * .034), amp = .035 + k * .0011;
      for (let i = 0; i <= STEPS; i++) {
        const a = i / STEPS * TAU, r = base * (1 + amp * Math.sin(a * 24 + dir * k * .32));
        p[i * 2] = Math.cos(a) * r; p[i * 2 + 1] = Math.sin(a) * r;
      }
      curves.push({ p, k, dir, done: 0 });
    }
  };
  s.radius = () => Math.min(innerHeight * .24, innerWidth * .33);
  s.remove = () => { s.dead = true; removeEventListener('resize', size); root.remove(); };
  size(); addEventListener('resize', size); root.classList.add('live');

  /** Розовое золото: блики бегут по кругу вместе со временем. */
  const gold = (t, alpha) => {
    const c = g.createConicGradient(t, 0, 0), a = v => `rgba(${v},${alpha})`;
    [[0, '122,74,54'], [.1, '255,236,222'], [.17, '214,146,115'], [.34, '92,58,46'], [.5, '122,74,54'], [.58, '255,224,204'], [.68, '200,132,102'], [.85, '92,58,46'], [1, '122,74,54']].forEach(([o, v]) => c.addColorStop(o, a(v)));
    return c;
  };
  const ring = (r, w, from = 0, len = 1) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, from, from + TAU * len); g.stroke(); };

  const frame = now => {
    if (s.dead) return;
    const t = now / 1000, far = Math.hypot(W, H) / 2, grow = 1 + s.fly * 1.5, fade = 1 - s.fly ** 1.6;
    g.clearRect(0, 0, W, H); g.save(); g.translate(W / 2, H / 2);
    const bg = g.createRadialGradient(0, 0, R * .3, 0, 0, far); bg.addColorStop(0, '#123a41'); bg.addColorStop(.45, '#0a2328'); bg.addColorStop(1, '#051317');
    g.fillStyle = bg; g.fillRect(-W / 2, -H / 2, W, H);
    if (fade > .01) {
      // дорисовываем только новые отрезки линий
      for (const cu of curves) {
        const q = Math.min(1, Math.max(0, s.progress * 2.1 - cu.k / 30 * 1.1)), n = Math.floor(q * STEPS); if (n <= cu.done) continue;
        const c = plates[cu.dir > 0 ? 0 : 1].c, at = Math.floor(((cu.k * .618) % 1) * STEPS); // каждая линия стартует со своей точки
        c.beginPath();
        for (let i = cu.done; i <= n; i++) { const j = ((at + i * cu.dir) % STEPS + STEPS) % STEPS * 2; i > cu.done ? c.lineTo(cu.p[j], cu.p[j + 1]) : c.moveTo(cu.p[j], cu.p[j + 1]); }
        c.stroke(); cu.done = n;
      }
      // узор служит трафаретом, сквозь который виден бегущий блик
      layer.setTransform(D, 0, 0, D, S * D / 2, S * D / 2); layer.globalCompositeOperation = 'source-over'; layer.clearRect(-S / 2, -S / 2, S, S);
      for (const { dir, c } of plates) { layer.save(); layer.rotate(dir * t * .035); layer.drawImage(c.canvas, -S / 2, -S / 2, S, S); layer.restore(); }
      layer.globalCompositeOperation = 'source-in'; layer.fillStyle = gold(t * .55, .8); layer.fillRect(-S / 2, -S / 2, S, S);
      g.save(); g.scale(grow, grow); g.globalAlpha = fade; g.drawImage(layer.canvas, -S / 2, -S / 2, S, S); g.globalAlpha = 1;
      g.strokeStyle = gold(t * .9, fade); ring(R * 1.13, 1 / grow, -Math.PI / 2, s.progress);
      g.restore();
    }
    // окно внутри кольца: сначала тает стекло, затем оно раскрывается на весь экран
    const r = R + (far * 1.05 - R) * s.hole;
    if (s.glass) { g.globalCompositeOperation = 'destination-out'; g.globalAlpha = s.glass; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    g.strokeStyle = gold(-t * .7, 1 - s.hole ** 3); ring(r, 2 + s.hole * 5, -Math.PI / 2, Math.min(1, s.progress * 1.25));
    g.restore(); requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return s;
}
