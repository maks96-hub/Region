// Метод: штанга, на которую по шагам надеваются блины.
import { T, makeStage, engrave, tex, damp, FONT } from './stage.js';
import { Spring, calm } from './ui.js';

const V = (x, y) => new T.Vector2(x, y);
/** Скругляет углы профиля, чтобы на кромках появился блик. */
function round(pts, r) {
  const out = [];
  pts.forEach((p, i) => {
    const a = pts[i - 1], b = pts[i + 1]; if (!a || !b) return out.push(p.clone());
    const da = a.clone().sub(p), db = b.clone().sub(p), k = Math.min(r, da.length() * .45, db.length() * .45);
    const s = p.clone().add(da.setLength(k)), e = p.clone().add(db.setLength(k));
    for (let j = 0; j <= 5; j++) { const t = j / 5, u = 1 - t; out.push(V(u * u * s.x + 2 * u * t * p.x + t * t * e.x, u * u * s.y + 2 * u * t * p.y + t * t * e.y)); }
  });
  return out;
}

const PLATES = [ // радиус, толщина, вес, цвет, цвет букв, шероховатость, металл
  { r: 2.25, t: .56, kg: 25, c: '#eeb294', ink: '#7d4630', rough: .17, metal: 1 },
  { r: 1.94, t: .5, kg: 20, c: '#e9eded', ink: '#5b6b6e', rough: .1, metal: 1 },
  { r: 1.62, t: .44, kg: 15, c: '#0f3a41', ink: '#f2d3c4', rough: .3, metal: .35 },
  { r: 1.3, t: .38, kg: 10, c: '#2a3032', ink: '#cfd6d6', rough: .2, metal: 1 },
];

function plate(p, i) {
  const next = PLATES[i + 1]?.r ?? .92, r0 = next + .02, r1 = p.r - .1, h = p.t / 2;
  const prof = round([V(.27, -h * .8), V(.27, h), V(.52, h), V(.6, h * .6), V(r0 - .02, h * .6), V(r1, h * .6), V(r1 + .035, h), V(p.r, h), V(p.r, -h), V(r1, -h), V(r1 - .04, -h * .6), V(.6, -h * .6), V(.27, -h * .8)].reverse(), .05);
  const g = new T.LatheGeometry(prof, 160), P = g.attributes.position, U = g.attributes.uv;
  for (let k = 0; k < P.count; k++) {
    const r = Math.hypot(P.getX(k), P.getZ(k)), hub = P.getY(k) > 0 && r < r1;
    U.setXY(k, 1 - U.getX(k), hub ? T.MathUtils.clamp((r - r0) / (r1 - r0), 0, 1) : 1);
  }
  const rep = 3, w = 2048, hpx = Math.round(w * (r1 - r0) / (Math.PI * 2 * (r0 + r1) / 2 / rep));
  const paint = (bg, fg, blur) => {
    const c = document.createElement('canvas'); c.width = w; c.height = hpx; const x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, w, hpx); x.fillStyle = fg; if (blur) x.filter = `blur(${blur}px)`;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${hpx * .74}px ${FONT}`; x.letterSpacing = hpx * .12 + 'px';
    x.fillText('WAZN', w * .25, hpx * .54); x.fillText(`${p.kg} KG`, w * .75, hpx * .54); return c;
  };
  const map = tex(paint(p.c, p.ink), true), nm = tex(engrave(paint('#fff', '#000', 2.4), 1.3));
  for (const t of [map, nm]) { t.wrapS = T.RepeatWrapping; t.repeat.x = rep; }
  return new T.Mesh(g, new T.MeshPhysicalMaterial({ map, normalMap: nm, metalness: p.metal, roughness: p.rough, clearcoat: p.metal < 1 ? 1 : 0, clearcoatRoughness: .06 }));
}

function bar() {
  const g = new T.Group();
  const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d'); // накатка
  x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#000'; x.lineWidth = 9;
  for (const d of [-64, 0, 64]) { x.beginPath(); x.moveTo(d, 0); x.lineTo(d + 64, 64); x.moveTo(d + 64, 0); x.lineTo(d, 64); x.stroke(); }
  const kn = tex(engrave(k, 1)); kn.wrapS = kn.wrapT = T.RepeatWrapping; kn.repeat.set(14, 90);
  const steel = new T.MeshPhysicalMaterial({ color: '#e3e8e8', metalness: 1, roughness: .16 });
  const shaft = new T.Mesh(new T.CylinderGeometry(.145, .145, 13.2, 40), new T.MeshPhysicalMaterial({ color: '#ccd4d4', metalness: 1, roughness: .3, normalMap: kn })); shaft.rotation.z = Math.PI / 2; g.add(shaft);
  const prof = round([V(0, 0), V(.42, 0), V(.42, .26), V(.255, .3), V(.255, 4.2), V(.2, 4.26), V(.2, 4.2), V(0, 4.2)], .035);
  for (const s of [-1, 1]) { const m = new T.Mesh(new T.LatheGeometry(prof, 64), steel); m.rotation.z = -s * Math.PI / 2; m.position.x = s * 6.5; g.add(m); }
  return g;
}

export async function barbell(canvas) {
  const st = await makeStage(canvas, { env: 'studio', fov: 28, exposure: 1.02 }), { scene, camera } = st;
  const all = new T.Group(); all.add(bar()); scene.add(all);
  let x = 6.8; const items = [];
  PLATES.forEach((p, i) => {
    x += p.t / 2 + .015; const right = plate(p, i), left = new T.Mesh(right.geometry, right.material);
    right.rotation.z = -Math.PI / 2; left.rotation.z = Math.PI / 2; all.add(left, right);
    items.push({ left, right, x, s: new Spring(0, 60, 13), hit: true }); x += p.t / 2;
  });
  const shake = new Spring(0, 520, 9), state = { p: 0, step: 0 };
  let p = 0, tall = false, far = 40;
  // положения камеры для пяти шагов: [позиция, куда смотрит]
  const wide = [[[21, 1.5, 11], [4.4, -.35, 0]], [[20.6, 1.2, 10], [4.2, -.35, 0]], [[20.6, .7, 9], [4.4, -.35, 0]], [[21.5, 1.3, 7.8], [4.4, -.3, 0]], [[0, 1.4, 40], [0, -1.6, 0]]];
  const slim = [[[21, 3, 25], [7.7, -1.15, 0]], [[21, 2.4, 24], [7.6, -1.15, 0]], [[22, 2, 22.5], [7.7, -1.15, 0]], [[23, 2.8, 20.5], [7.8, -1.15, 0]], [[0, 5, 108], [0, -7, 0]]];
  st.onResize = a => { tall = a < 1; far = tall ? 49 / a : Math.max(40, 62 / a); };
  const pos = new T.Vector3(), look = new T.Vector3(), a = new T.Vector3();
  st.onFrame = (dt, t) => {
    p = calm ? state.p : damp(p, state.p, 7, dt);
    const keys = tall ? slim : wide, f = Math.min(3.999, Math.max(0, p * 5 - .5)), i = f | 0, k = T.MathUtils.smootherstep(f - i, 0, 1);
    pos.set(...keys[i][0]).lerp(a.set(...keys[i + 1][0]), k); look.set(...keys[i][1]).lerp(a.set(...keys[i + 1][1]), k);
    if (i === 3) { // облёт к виду спереди по дуге
      const s = keys[3][0], ang = T.MathUtils.lerp(Math.atan2(s[0], s[2]), 0, k), d = T.MathUtils.lerp(Math.hypot(s[0], s[2]), far, k);
      pos.x = Math.sin(ang) * d; pos.z = Math.cos(ang) * d; if (tall) look.y = T.MathUtils.lerp(keys[3][1][1], -far * .055, k);
    }
    camera.position.copy(pos); camera.lookAt(look);
    items.forEach((it, n) => {
      it.s.t = n < state.step ? 1 : 0; it.s.step(dt); const v = it.s.x, seat = Math.min(v, 1);
      if (v > .985 && it.hit) { it.hit = false; if (it.s.t) shake.v += 1.5 - n * .25; } if (v < .5) it.hit = true;
      const off = (1 - seat) * 15; it.right.position.x = it.x + off; it.left.position.x = -it.x - off;
      it.right.rotation.x = off * .55 + n * 1.9; it.left.rotation.x = -off * .55 + n * 1.9; it.right.visible = it.left.visible = v > .02;
    });
    all.position.y = shake.step(dt) * .5; all.rotation.x = p * 2.4 + (calm ? 0 : Math.sin(t * .4) * .03);
  };
  st.start();
  return state;
}
