// Первый экран: хромированная гиря, в которой отражается рассветный Дубай.
import { T, makeStage, engrave, tex, damp, FONT } from './stage.js';
import { calm } from './ui.js';

async function kettlebell() {
  const raw = atob((await import('../assets/models/kettlebell.js')).default), buf = new ArrayBuffer(raw.length), bytes = new Uint8Array(buf);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  const [n, f] = new Uint32Array(buf, 0, 2);
  const p16 = new Int16Array(buf, 8, n * 3), n16 = new Int16Array(buf, 8 + n * 6, n * 3);
  const idx = new Uint32Array(buf.slice(8 + n * 12, 8 + n * 12 + f * 12));
  const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  for (let i = 0; i < n * 3; i++) pos[i] = p16[i] / 32767 * 2;
  for (let i = 0; i < n; i++) { uv[i * 2] = (pos[i * 3] + 1) / 2; uv[i * 2 + 1] = (pos[i * 3 + 1] + 1) / 2; }
  // лицевая и задняя половины отдельно, чтобы гравировка сзади не была зеркальной
  const a = [], b = [];
  for (let i = 0; i < idx.length; i += 3) (pos[idx[i] * 3 + 2] + pos[idx[i + 1] * 3 + 2] + pos[idx[i + 2] * 3 + 2] > 0 ? a : b).push(idx[i], idx[i + 1], idx[i + 2]);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.BufferAttribute(n16, 3, true));
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  g.setIndex(new T.BufferAttribute(new Uint32Array(a.concat(b)), 1));
  g.addGroup(0, a.length, 0); g.addGroup(a.length, b.length, 1);
  return g;
}

function face(back) {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, S, S);
  if (back) { g.translate(S, 0); g.scale(-1, 1); }
  g.filter = 'blur(3.2px)'; g.fillStyle = g.strokeStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 8; g.beginPath(); g.arc(S / 2, S / 2, 268, 0, 7); g.stroke();
  g.font = `158px ${FONT}`; g.fillText('WAZN', S / 2, S / 2 - 34);
  g.font = `92px ${FONT}`; g.fillText('32 kg', S / 2, S / 2 + 98);
  return tex(engrave(c, 1.5));
}

export async function hero(canvas, ringPx) {
  const [st, geo] = await Promise.all([makeStage(canvas, { env: 'dusk', fov: 26, exposure: 1.12 }), kettlebell()]);
  const { scene, camera } = st;
  const chrome = back => new T.MeshPhysicalMaterial({ color: '#f6f1ee', metalness: 1, roughness: .055, normalMap: face(back) });
  const spin = new T.Group(), body = new T.Mesh(geo, [chrome(false), chrome(true)]);
  spin.add(body);
  const gold = new T.MeshPhysicalMaterial({ color: '#f0a982', metalness: 1, roughness: .3 });
  for (const s of [-1, 1]) { // кольца розового золота у основания дужки
    const shape = [[.162, -.05], [.186, -.05], [.196, -.03], [.196, .03], [.186, .05], [.162, .05]].map(p => new T.Vector2(...p));
    const r = new T.Mesh(new T.LatheGeometry(shape, 64), gold); r.position.set(s * .664, 1.06, 0); r.rotation.z = s * -.02; spin.add(r);
  }
  body.position.y = 0; spin.position.y = -.3; scene.add(spin);

  const s = { enter: calm ? 1 : 0, scroll: 0, st };
  const mouse = { x: 0, y: 0 }, cur = { x: 0, y: 0 }; let turn = 0, vel = 0, drag = null, base = 0, rest = -.3, near = 5;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
  canvas.addEventListener('pointerdown', e => { drag = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (drag === null) return; const d = (e.clientX - drag) * .009; drag = e.clientX; turn += d; vel = d * 60; });
  const drop = () => { drag = null; }; canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);

  st.onResize = a => { base = a > 1 ? 9.2 : Math.max(11.6, 5.9 / a); rest = a > 1 ? -.3 : -.52; camera.position.set(0, .12, base);
    near = .9 + .523 * canvas.clientHeight / 2 / (ringPx() * Math.tan(13 * Math.PI / 180)); }; // кольцо на гире совпадает с кольцом заставки
  st.onFrame = (dt, t) => {
    if (drag === null) { turn += vel * dt; vel *= Math.exp(-2.2 * dt); const home = Math.round(turn / (Math.PI * 2)) * Math.PI * 2; if (Math.abs(vel) < 1.2) turn = damp(turn, home, 1.6, dt); }
    cur.x = damp(cur.x, mouse.x, 4, dt); cur.y = damp(cur.y, mouse.y, 4, dt);
    const e = 1 - s.enter, w = calm ? 0 : 1;
    spin.rotation.set((cur.y * .13 + s.scroll * .5) * s.enter, (turn - .34 + cur.x * .42 + s.scroll * 1.5 + Math.sin(t * .5) * .05 * w) * s.enter, Math.sin(t * .7) * .012 * w * s.enter);
    spin.position.y = T.MathUtils.lerp(.12, rest + Math.sin(t * .9) * .025 * w, s.enter) + s.scroll * .5;
    camera.position.z = T.MathUtils.lerp(near, base, s.enter) - s.scroll * 1.6;
    scene.environmentRotation.y = -.55 + cur.x * .35 + s.scroll * 1.2 - e * 1.5; // отражение города скользит по металлу
  };
  st.start();
  return s;
}
