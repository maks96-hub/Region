// Кнопки: пружинное нажатие, «жидкое стекло», переключатель с перетекающей плашкой.

export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Пружина: x догоняет t, слегка проскакивая, как настоящая. */
export class Spring {
  constructor(x = 0, k = 420, c = 20) { this.x = this.t = x; this.v = 0; this.k = k; this.c = c; }
  step(dt) {
    // мелкие подшаги: пружина не «взрывается» на слабых устройствах
    for (let left = Math.min(dt, .05); left > 0; left -= .004) {
      const h = Math.min(left, .004);
      this.v += ((this.t - this.x) * this.k - this.v * this.c) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  get idle() { return Math.abs(this.t - this.x) < .0004 && Math.abs(this.v) < .002; }
}

const rubber = (d, max) => max * Math.tanh(d / (max * 6));

/** Нажатие: кнопка сжимается, тянется за пальцем и пружинит обратно. */
export function press(el) {
  if (el.dataset.press) return; el.dataset.press = 1;
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', e.clientX - r.left + 'px');
    el.style.setProperty('--my', e.clientY - r.top + 'px');
  });
  if (calm) return;
  const s = new Spring(1), x = new Spring(0, 300, 18), y = new Spring(0, 300, 18), all = [s, x, y];
  let on = false, last = 0, from = null;
  const frame = now => {
    const dt = (now - last) / 1000; last = now; all.forEach(p => p.step(dt));
    // вытягивание по направлению движения, объём сохраняется
    const w = el.offsetWidth || 100, sx = 1 + Math.abs(x.x) / w * 1.6, sy = 1 + Math.abs(y.x) / 60;
    el.style.transform = `translate(${x.x.toFixed(2)}px,${y.x.toFixed(2)}px) scale(${(s.x * sx / Math.sqrt(sy)).toFixed(4)},${(s.x * sy / Math.sqrt(sx)).toFixed(4)})`;
    if (all.every(p => p.idle) && s.t === 1 && !from) { el.style.transform = ''; on = false; } else requestAnimationFrame(frame);
  };
  const run = () => { if (!on) { on = true; last = performance.now(); requestAnimationFrame(frame); } };
  const drag = e => { x.t = rubber(e.clientX - from.x, 12); y.t = rubber(e.clientY - from.y, 9); };
  const up = () => {
    if (!from) return; from = null; el.classList.remove('down');
    s.t = 1; x.t = y.t = 0; run();
    removeEventListener('pointermove', drag); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
  };
  el.addEventListener('pointerdown', e => {
    if (e.button) return;
    from = { x: e.clientX, y: e.clientY }; el.classList.add('down'); s.t = .93; run();
    navigator.vibrate?.(8);
    addEventListener('pointermove', drag, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !from) { s.t = 1.035; run(); } });
  el.addEventListener('pointerleave', () => { if (!from) { s.t = 1; run(); } });
  el.addEventListener('click', e => { if (!e.detail) { s.v = -3; run(); } }); // нажатие с клавиатуры
}

/** Преломление фона у края стекла. Работает в Chromium, в остальных остаётся обычное размытие. */
let lensId = 0;
export function glass(el) {
  if (!navigator.userAgentData?.brands?.some(b => b.brand === 'Chromium')) return;
  const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h) return;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'), im = g.createImageData(w, h), r = h / 2, bezel = h * .42;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const cx = Math.min(Math.max(x, r), w - r), dx = x - cx, dy = y - r, d = Math.hypot(dx, dy) || 1;
    const edge = Math.max(0, 1 - (r - d) / bezel), m = Math.min(1, edge) ** 2.4, i = (y * w + x) * 4;
    im.data[i] = 128 - dx / d * m * 127; im.data[i + 1] = 128 - dy / d * m * 127; im.data[i + 2] = 128; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const id = 'lens' + lensId++, box = document.createElement('div');
  box.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${cv.toDataURL()}" x="0" y="0" width="${w}" height="${h}" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="${h * .9}" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
  document.body.append(box.firstChild);
  el.style.backdropFilter = `blur(1.5px) url(#${id}) saturate(1.5) brightness(1.08)`;
}

/** Переключатель: белая плашка перетекает к выбранному пункту и растягивается от скорости. */
export function segmented(root, onChange) {
  const pill = root.querySelector('.seg-pill'), inputs = [...root.querySelectorAll('input')];
  const l = new Spring(0, 260, 22), r = new Spring(0, 260, 22);
  let on = false, last = 0;
  const target = () => { const b = root.querySelector('input:checked').parentElement; return [b.offsetLeft, b.offsetLeft + b.offsetWidth]; };
  const draw = () => {
    const w = Math.max(20, r.x - l.x), sq = Math.min(.16, Math.abs(l.v + r.v) / 14000);
    pill.style.width = w + 'px'; pill.style.transform = `translateX(${l.x}px) scaleY(${1 - sq})`;
  };
  const frame = now => {
    l.step((now - last) / 1000); r.step((now - last) / 1000); last = now; draw();
    if (Math.abs(l.t - l.x) < .1 && Math.abs(l.v) < 1 && Math.abs(r.t - r.x) < .1 && Math.abs(r.v) < 1) { l.x = l.t; r.x = r.t; l.v = r.v = 0; draw(); on = false; } else requestAnimationFrame(frame);
  };
  const go = jump => {
    const [a, b] = target(), right = b > r.t; l.t = a; r.t = b;
    l.k = right ? 170 : 420; r.k = right ? 420 : 170; // передний край быстрее заднего
    if (jump || calm) { l.x = a; r.x = b; l.v = r.v = 0; draw(); return; }
    if (!on) { on = true; last = performance.now(); requestAnimationFrame(frame); }
  };
  inputs.forEach(i => i.addEventListener('change', () => { go(); onChange(i.value); }));
  new ResizeObserver(() => go(true)).observe(root); go(true);
}
