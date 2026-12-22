// Карта клуба: металл, гильош и имя, которое гравируется по мере ввода.
import { T, makeStage, tex, damp, FONT } from './stage.js';
import { Spring, calm } from './ui.js';

const W = 3.4, H = 2.14, R = .15, CW = 1536, CH = Math.round(CW * H / W);
const TIERS = {
  steel: { c: '#aeb9bb', etch: '#2b383b', line: '#87959a', rough: .15 },
  obsidian: { c: '#1d2325', etch: '#f0cfbf', line: '#414f53', rough: .15 },
  rose: { c: '#eeae90', etch: '#45190c', line: '#cf8a6c', rough: .15 },
};

function shape() {
  const s = new T.Shape(), x = W / 2 - .02, y = H / 2 - .02, r = R;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s;
}

/** Узор из тонких линий, как на банкнотах и циферблатах. */
function guilloche(g, cx, cy, size, color) {
  g.strokeStyle = color; g.lineWidth = 1.5;
  for (let k = 0; k < 26; k++) {
    g.beginPath();
    for (let i = 0; i <= 720; i++) {
      const a = i / 720 * Math.PI * 2, r = size * (.2 + k * .031) * (1 + .13 * Math.sin(a * 12 + k * .24)), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  }
}

export async function card(canvas, getName) {
  const st = await makeStage(canvas, { env: 'vault', fov: 26, exposure: 1.15 }), { scene, camera } = st;
  const geo = new T.ExtrudeGeometry(shape(), { depth: .03, bevelEnabled: true, bevelThickness: .016, bevelSize: .02, bevelSegments: 5, curveSegments: 20 });
  geo.translate(0, 0, -.015);
  // верхняя половина холста: лицо, нижняя: оборот
  const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv;
  for (let i = 0; i < P.count; i++) {
    const back = N.getZ(i) < 0, u = P.getX(i) / W * (back ? -1 : 1) + .5, v = P.getY(i) / H + .5;
    U.setXY(i, u, v / 2 + (back ? 0 : .5));
    if (Math.abs(N.getZ(i)) > .99) { const k = Math.sign(N.getZ(i)), a = new T.Vector3(P.getX(i) * .13, P.getY(i) * .16, k).normalize(); N.setXYZ(i, a.x, a.y, a.z); } // едва выпуклая поверхность ловит больше света
  }
  const mk = () => { const c = document.createElement('canvas'); c.width = CW; c.height = CH * 2; return c; };
  const colorCv = mk(), roughCv = mk(), map = tex(colorCv, true), rm = tex(roughCv);
  const mat = new T.MeshPhysicalMaterial({ map, roughnessMap: rm, metalness: 1, roughness: 1, anisotropy: .35 });
  const mesh = new T.Mesh(geo, mat), tilt = new T.Group(); tilt.add(mesh); scene.add(tilt);

  let tier = 'steel';
  const art = (cv, bg, fg, line) => {
    const g = cv.getContext('2d'), m = CW * .065; g.fillStyle = bg; g.fillRect(0, 0, CW, CH * 2);
    g.save(); g.beginPath(); g.rect(0, 0, CW, CH); g.clip(); guilloche(g, CW * .8, CH * .42, CH * .92, line); g.restore();
    g.fillStyle = fg; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.font = `150px ${FONT}`; g.letterSpacing = '22px'; g.fillText('WAZN', m, m + 112); g.letterSpacing = '3px';
    const name = getName(); let s = 92; do g.font = `${s}px ${FONT}`; while (g.measureText(name).width > CW - m * 2 && (s -= 4) > 40);
    g.fillText(name, m, CH - m * 1.02);
    g.save(); g.beginPath(); g.rect(0, CH, CW, CH); g.clip(); guilloche(g, CW / 2, CH * 1.5, CH * 1.05, line); g.restore();
    g.textAlign = 'center'; g.font = `230px serif`; g.letterSpacing = '0px'; g.fillText('وزن', CW / 2, CH * 1.5 + 60);
  };
  const paint = () => {
    const t = TIERS[tier], r = v => `rgb(0,${Math.round(v * 255)},0)`;
    art(colorCv, t.c, t.etch, t.line); art(roughCv, r(t.rough), r(.62), r(t.rough + .2));
    map.needsUpdate = rm.needsUpdate = true;
  };
  paint();

  const turn = new Spring(0, 55, 11), pop = new Spring(1, 200, 14), mouse = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  let next = null, drag = null, free = 0, fv = 0;
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = canvas.getBoundingClientRect(); mouse.x = T.MathUtils.clamp((e.clientX - r.left) / r.width * 2 - 1, -1.4, 1.4); mouse.y = T.MathUtils.clamp((e.clientY - r.top) / r.height * 2 - 1, -1.2, 1.2); }, { passive: true });
  canvas.addEventListener('pointerdown', e => { drag = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (drag !== null) { const d = (e.clientX - drag) * .01; drag = e.clientX; free += d; fv = d * 60; } });
  const drop = () => { drag = null; }; canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);

  st.onResize = a => { camera.position.set(0, 0, a > 1 ? 8.6 / Math.min(1, a / 1.05) : 8.9 / a); };
  st.onFrame = (dt, t) => {
    turn.step(dt); pop.step(dt);
    if (next && Math.abs(turn.t - turn.x) < Math.PI) { tier = next; next = null; paint(); } // металл меняется, пока карта ребром
    if (drag === null) { free += fv * dt; fv *= Math.exp(-2.4 * dt); if (Math.abs(fv) < 1) free = damp(free, Math.round(free / Math.PI / 2) * Math.PI * 2, 1.8, dt); }
    cur.x = damp(cur.x, mouse.x, 4, dt); cur.y = damp(cur.y, mouse.y, 4, dt);
    const w = calm ? 0 : 1;
    tilt.rotation.set(-.12 + cur.y * .24 + Math.sin(t * .8) * .03 * w, -.3 + cur.x * .42 + turn.x + free, .07 + Math.sin(t * .6) * .015 * w);
    tilt.position.y = Math.sin(t * .9) * .04 * w; tilt.scale.setScalar(pop.x);
    scene.environmentRotation.y = cur.x * .5 + Math.sin(t * .25) * .25 * w;
  };
  st.start();
  return {
    tier(v) { if (calm) { tier = v; paint(); return; } next = v; turn.t += Math.PI * 2; },
    name() { paint(); },
    cheer() { if (!calm) { turn.t += Math.PI * 4; pop.v = 2.4; } },
  };
}
