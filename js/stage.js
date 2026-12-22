// Общее для всех 3D-сцен: рендерер, окружение для отражений, гравировка.
import * as T from '../vendor/three.min.js';
export { T };
export const FONT = 'Forum, serif';

let sky;
export const loadSky = () => sky ??= new T.TextureLoader().loadAsync('assets/img/env.jpg').then(t => { t.colorSpace = T.SRGBColorSpace; return t; });

const glow = (c, k) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide });
function box(s, w, h, pos, c, k) {
  const m = new T.Mesh(new T.PlaneGeometry(w, h), glow(c, k)); m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
}

/** Окружение, которое видно в металле. dusk: рассветный Дубай, studio: светлая фотостудия. */
async function environment(renderer, kind) {
  const s = new T.Scene();
  if (kind === 'dusk') {
    const map = await loadSky();
    const ball = new T.Mesh(new T.SphereGeometry(30, 64, 32), new T.MeshBasicMaterial({ map, side: T.BackSide }));
    s.add(ball);
    box(s, 3, 14, [-14, 7, 9], '#ffe9dc', 5);
    box(s, 1.2, 12, [15, 5, 7], '#d9f3f2', 6);
    box(s, 10, 3, [0, 18, 4], '#ffffff', 3);
  } else if (kind === 'vault') {
    // тёмная комната с узкими светильниками: по плоской карте бегут полосы света
    s.background = new T.Color('#0e272c');
    box(s, 60, 22, [0, 26, 8], '#7fa0a3', .8);
    box(s, 60, 16, [0, -26, 10], '#06161a', 1);
    for (const [a, w, c, k] of [[-70, 6, '#ffffff', 3], [-48, 5, '#ffd9c6', 1.6], [-27, 2.2, '#ffffff', 6], [-13, 5, '#cfe0e0', 1.1], [4, 1.6, '#ffffff', 7], [18, 6, '#f7cdb8', 1.3], [37, 2.4, '#ffffff', 6], [58, 6, '#e6f6f6', 2], [96, 9, '#9fc0c2', 1.4], [180, 14, '#ffffff', 1.5]])
      box(s, w, 34, [Math.sin(a * Math.PI / 180) * 24, 0, Math.cos(a * Math.PI / 180) * 24], c, k);
  } else {
    const c = document.createElement('canvas'); c.width = 8; c.height = 512;
    const g = c.getContext('2d'), k = g.createLinearGradient(0, 0, 0, 512);
    [[0, '#fff'], [.36, '#dfe8e7'], [.47, '#f6fafa'], [.5, '#14363c'], [.6, '#3f6469'], [.78, '#a9bcbc'], [1, '#e8eeed']].forEach(a => k.addColorStop(...a));
    g.fillStyle = k; g.fillRect(0, 0, 8, 512);
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
    s.add(new T.Mesh(new T.SphereGeometry(30, 32, 32), new T.MeshBasicMaterial({ map, side: T.BackSide })));
    box(s, 12, 5, [6, 16, 12], '#ffffff', 4);
    box(s, 3, 16, [22, 3, -4], '#ffffff', 5);
    box(s, 7, 20, [26, 2, 5], '#fff', 2.2);
    box(s, 1.6, 20, [19, 2, 13], '#0c2226', 1);
    box(s, 5, 14, [-16, 2, 14], '#f7cdb8', 3);
  }
  const gen = new T.PMREMGenerator(renderer), rt = gen.fromScene(s, 0, .1, 100, { size: 512 });
  gen.dispose(); return rt.texture;
}

/** Готовит сцену и рисует её, только пока она на экране. */
export async function makeStage(canvas, { env, fov = 28, exposure = 1 }) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(fov, 1, .1, 300);
  scene.environment = await environment(renderer, env);
  const st = { renderer, scene, camera, seen: true, aspect: 1, onResize: null, onFrame: null, ready: false };
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 900 ? 1.75 : 2));
    renderer.setSize(w, h, false); st.aspect = camera.aspect = w / h; st.onResize?.(st.aspect); camera.updateProjectionMatrix();
    if (st.ready) draw(0);
  };
  let last = 0;
  const draw = dt => { st.onFrame?.(dt, last / 1000); renderer.render(scene, camera); };
  const loop = now => { if (!st.seen) return; const dt = Math.min(.05, (now - last) / 1000); last = now; draw(dt); requestAnimationFrame(loop); };
  st.start = () => {
    st.ready = true; size();
    new ResizeObserver(size).observe(canvas);
    st.seen = false;
    new IntersectionObserver(es => {
      const e = es[es.length - 1];
      const was = st.seen; st.seen = e.isIntersecting && !document.hidden;
      if (st.seen && !was) { last = performance.now(); requestAnimationFrame(loop); }
    }, { rootMargin: '10%' }).observe(canvas);
  };
  return st;
}

/** Карта нормалей из рисунка высот: белое выше, чёрное глубже. */
export function engrave(cv, strength = 2) {
  const w = cv.width, h = cv.height, a = cv.getContext('2d').getImageData(0, 0, w, h).data;
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  const g = out.getContext('2d'), im = g.createImageData(w, h), H = (x, y) => a[(((y + h) % h) * w + (x + w) % w) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const nx = (H(x - 1, y) - H(x + 1, y)) * strength, ny = (H(x, y + 1) - H(x, y - 1)) * strength, l = Math.hypot(nx, ny, 1), i = (y * w + x) * 4;
    im.data[i] = (nx / l * .5 + .5) * 255; im.data[i + 1] = (ny / l * .5 + .5) * 255; im.data[i + 2] = (1 / l * .5 + .5) * 255; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return out;
}
export function tex(cv, srgb) {
  const t = new T.CanvasTexture(cv); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = 8; return t;
}
export const damp = (a, b, k, dt) => T.MathUtils.lerp(a, b, 1 - Math.exp(-k * dt));
