/* Живые фото бани: снимок виден целиком, ближние предметы чуть сдвигаются относительно дальних, вода рябит.
   photos/<id>-map.webp: красный канал — близость, зелёный — вода. Один WebGL-холст рисует все фото по очереди. */
{
const box = document.getElementById('views'), cv = document.createElement('canvas'), G = GL3.open(cv, false);
if (G) {
  const { gl } = G, P = G.program(`in vec2 p; out vec2 uv; void main() { uv = p; gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0., 1.); }`, `
    in vec2 uv; uniform sampler2D img, map; uniform vec2 cam; uniform float t; out vec4 o;
    void main() {
      vec2 b = min(uv, 1. - uv), m = cam * smoothstep(0., .10, min(b.x, b.y)), q = uv;
      for (int i = 0; i < 7; i++) q = mix(q, uv - m * (texture(map, q).r - .38), .7);
      vec2 g = texture(map, q).rg; vec3 c;
      if (g.g > .01) {
        float s = mix(150., 60., g.r);
        vec2 a = vec2(sin(q.y * s + t * 1.4 + 2.2 * sin(q.x * 13. + t * .5)), sin(q.x * s * .45 - q.y * s * .5 - t * 1.1));
        float k = pow(max(0., .5 + .25 * (a.x + a.y)), 7.) * g.g;
        c = texture(img, q + a * g.g * vec2(.0040, .0026) * (.35 + g.r)).rgb; c += c * k * .5 + vec3(.012, .03, .027) * k;
      } else c = texture(img, q).rgb;
      o = vec4(c, 1.);
    }`), quad = G.grid(1, 1);
  const shots = [...box.querySelectorAll('.ph')].map(el => ({ el, id: el.firstElementChild.dataset.id, x: 0, y: 0, mx: 0, my: 0, on: false }));
  const seen = new IntersectionObserver(es => es.forEach(e => { shots.find(s => s.el === e.target).on = e.isIntersecting }), { rootMargin: '5%' });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  for (const s of shots) {
    seen.observe(s.el);
    s.el.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = s.el.getBoundingClientRect(); s.mx = (e.clientX - r.left) / r.width * 2 - 1; s.my = (e.clientY - r.top) / r.height * 2 - 1 });
    s.el.addEventListener('pointerleave', () => { s.mx = s.my = 0 });
  }
  GL3.near(box, async () => {
    await Promise.all(shots.map(async s => {
      [s.img, s.map] = await Promise.all([G.texture(`photos/${s.id}.webp`), G.texture(`photos/${s.id}-map.webp`, false)]);
      s.cv = document.createElement('canvas'); s.cv.setAttribute('aria-hidden', 'true'); s.c = s.cv.getContext('2d'); s.el.append(s.cv);
    }));
    GL3.loop(box, (t, dt) => {
      const k = Math.min(devicePixelRatio || 1, 1.75);
      for (const s of shots) {
        if (!s.on) continue;
        const r = s.el.getBoundingClientRect(), w = Math.round(s.el.clientWidth * k), h = Math.round(s.el.clientHeight * k), v = clamp((r.top + r.height / 2) / innerHeight * 2 - 1, -1, 1), e = 1 - Math.exp(-dt * 6);
        s.x += (s.mx * .034 + Math.sin(t * .55 + r.left * .01) * .016 - s.x) * e; s.y += (s.my * .020 + v * .050 - s.y) * e;
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h }
        if (s.cv.width !== w || s.cv.height !== h) { s.cv.width = w; s.cv.height = h }
        gl.viewport(0, 0, w, h); P.use(); G.bind(0, s.img); G.bind(1, s.map); gl.uniform1i(P.u('img'), 0); gl.uniform1i(P.u('map'), 1);
        gl.uniform2f(P.u('cam'), s.x, s.y); gl.uniform1f(P.u('t'), t); quad(); s.c.drawImage(cv, 0, 0);
      }
    });
  });
}
}
