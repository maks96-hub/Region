/*
 * Снимает живой первый кадр: картинку сцены, отражение для воды и числа для огней (public/hero/scene-*, water-*).
 * Запускать после любых изменений в src/stage/: сначала `npm run dev`, затем
 *   node scripts/first-frame.cjs http://localhost:5173/          все формы экрана
 *   node scripts/first-frame.cjs http://localhost:5173/ 045 160  только эти
 * Браузеры помнят эти файлы неделю, поэтому после пересъёмки готового сайта давайте им новые имена (src/stage/scenes.ts).
 * Нужен Playwright с Chromium: npm install --no-save playwright && npx playwright install chromium
 */
const { writeFileSync } = require('node:fs')
const { join } = require('node:path')
const { chromium } = require('playwright')

/* имя = ширина / высота × 100; дальше ширина и высота окна и во сколько раз картинка больше */
const phone = (name) => [name, 390, Math.round(39000 / +name), 2]
const shapes = [
  ...['045', '048', '051', '055', '058', '063'].map(phone),
  ['068', 600, 882, 2], ['075', 600, 800, 2], ['085', 640, 753, 2], ['100', 700, 700, 1.8], ['112', 784, 700, 1.8],
  ['125', 1000, 800, 1.5], ['137', 1096, 800, 1.5], ['160', 1280, 800, 1.5], ['180', 1440, 800, 1.375], ['210', 1512, 720, 1.389], ['250', 1800, 720, 1.389],
]
const [url, ...only] = process.argv.slice(2)
const out = join(__dirname, '../public/hero')

/** Выполняется в странице: рисует сцену на нулевой секунде и собирает всё, что нужно prelude.ts */
function shoot([w, h, k]) {
  const { THREE, gl, scene, camera, world, lanes, laneCurve } = window.nexora
  const { ocean, earth, sky, stars, laneMat, hubMat, ship, sun } = world
  const [globe, atmo, routes, hubs] = earth.children
  const half = Math.tan((camera.fov * Math.PI) / 360), horizon = Math.tan(camera.rotation.x) / half
  const round = (n) => +(+n).toPrecision(5)
  gl.setPixelRatio(k)
  gl.setSize(w, h, false)
  for (const m of [stars.material, hubMat]) m.uniforms.uDpr.value = k

  /* бегущие огни и кольца узлов рисует prelude.ts, поэтому на картинке остаются только сами линии и точки */
  const traits = laneMat.uniforms.uLanes.value.map((t) => t.clone())
  for (const t of laneMat.uniforms.uLanes.value) t.set(0, 0, 0, t.w)
  hubMat.fragmentShader = hubMat.fragmentShader.replace('core + ring + glow', 'core + glow')
  hubMat.needsUpdate = true
  scene.updateMatrixWorld()
  const draw = () => gl.render(scene, camera)
  const size = gl.getDrawingBufferSize(new THREE.Vector2())
  const copy = () => { const c = new OffscreenCanvas(size.x, size.y), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(gl.domElement, 0, 0); return g.getImageData(0, 0, size.x, size.y) }

  ocean.reflect(gl, scene, camera, horizon)
  const S = ocean.target.width, raw = new Uint16Array(S * S * 4)
  gl.readRenderTargetPixels(ocean.target, 0, 0, S, S, raw)
  draw()
  const picture = copy()

  /* где видна вода и где видно небо с Землёй: красим их в серый и в чёрный и сравниваем два кадра */
  const seen = (paint) => { paint('#000000'); draw(); const a = copy().data; paint('#808080'); draw(); const b = copy().data; return (i) => Math.max(0, Math.min(1, (b[i * 4 + 1] - a[i * 4 + 1]) / 128)) }
  const flat = (color, side = THREE.FrontSide, depthWrite = true) => new THREE.MeshBasicMaterial({ color, side, depthWrite, toneMapped: false })
  const water = ocean.material
  const wet = seen((c) => { ocean.material = flat(c) })
  ocean.material = water
  for (const o of [atmo, routes, hubs, stars]) o.visible = false
  const behind = seen((c) => { sky.material = flat(c, THREE.BackSide, false); globe.material = flat(c) })

  /* три окна рядом: отражение (корень из яркости, до 2), вода, фон */
  const P = 640, sheet = new OffscreenCanvas(P * 3, P), g = sheet.getContext('2d')
  const pane = (n, W, H, fill) => {
    const c = new OffscreenCanvas(W, H), x = c.getContext('2d'), d = x.createImageData(W, H)
    fill(d.data)
    x.putImageData(d, 0, 0)
    g.imageSmoothingQuality = 'high'
    g.drawImage(c, n * P, 0, P, P)
  }
  pane(0, S, S, (d) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4, j = ((S - 1 - y) * S + x) * 4; for (let q = 0; q < 3; q++) d[i + q] = 255 * Math.sqrt(Math.min(1, Math.max(0, THREE.DataUtils.fromHalfFloat(raw[j + q])) / 2)); d[i + 3] = 255 } })
  for (const [n, f] of [[1, wet], [2, behind]]) pane(n, size.x, size.y, (d) => { for (let i = 0; i < size.x * size.y; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255 * f(i); d[i * 4 + 3] = 255 } })

  /* маршруты и узлы в координатах экрана */
  const c = earth.position, R = earth.scale.x, smooth = THREE.MathUtils.smoothstep
  const place = (v) => { const p = v.clone().applyMatrix4(earth.matrixWorld), face = p.clone().sub(c).normalize().dot(camera.position.clone().sub(p).normalize()); const depth = -p.clone().applyMatrix4(camera.matrixWorldInverse).z; p.project(camera); return { x: p.x, y: p.y, face, depth } }
  const shot = {
    size: [size.x, size.y],
    proj: camera.projectionMatrix.elements.map(round), view: camera.matrixWorldInverse.elements.map(round), tex: water.uniforms.uTexMatrix.value.elements.map(round), eye: camera.position.toArray().map(round),
    ship: [ship.position.x, ship.position.z].map(round), dir: water.uniforms.uShipDir.value.toArray().map(round), sun: sun.toArray().map(round), haze: water.uniforms.uHaze.value.toArray().map(round),
    lanes: [], hubs: [], hub: round((26 * Math.min(1, h / 800) * 0.75) / h),
  }
  lanes.forEach((lane, i) => {
    const curve = laneCurve(lane), n = Math.round(24 + curve.getLength() * 40)
    let run = null
    for (let j = 0; j <= n; j++) {
      const p = place(curve.getPointAt(j / n)), see = smooth(p.face, -0.02, 0.22)
      if (see <= 0 || Math.abs(p.x) > 1.15 || Math.abs(p.y) > 1.15) { run = null; continue }
      if (!run) shot.lanes.push(run = { c: laneMat.uniforms.uColors.value[i].toArray().map(round), v: traits[i].x, o: round(traits[i].y), n: traits[i].z, w: round(((lane.mode === 'air' ? 0.0011 : 0.0015) * R) / (p.depth * half)), p: [] })
      run.p.push(+p.x.toFixed(4), +p.y.toFixed(4), +(j / n).toFixed(4), +see.toFixed(3))
    }
  })
  shot.lanes = shot.lanes.filter((l) => l.p.length > 4)
  const at = hubs.geometry.attributes
  for (let i = 0; i < at.aMajor.count; i++) {
    const p = place(new THREE.Vector3().fromBufferAttribute(at.position, i)), see = smooth(p.face, 0.02, 0.25)
    if (at.aMajor.getX(i) && see > 0 && Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.1) shot.hubs.push([p.x, p.y, see, at.aSeed.getX(i)].map((v) => +v.toFixed(4)))
  }
  const pack = async (c, quality) => { const b = new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality })).arrayBuffer()); let s = ''; for (const v of b) s += String.fromCharCode(v); return btoa(s) }
  const face = new OffscreenCanvas(size.x, size.y)
  face.getContext('2d').putImageData(picture, 0, 0)
  return Promise.all([pack(face, 0.8), pack(sheet, 0.86), shot])
}

;(async () => {
  const todo = shapes.filter(([name]) => !only.length || only.includes(name))
  for (const [name, w, h, k] of todo) {
    const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
    const page = await browser.newPage({ viewport: { width: w, height: h } })
    page.on('pageerror', (e) => console.log(name, e.message))
    await page.addInitScript(() => {
      /* на сервере без видеокарты сцену рисует процессор: разрешаем, и берём лучшие текстуры */
      const make = HTMLCanvasElement.prototype.getContext, media = window.matchMedia.bind(window)
      HTMLCanvasElement.prototype.getContext = function (t, o) { return make.call(this, t, o && { ...o, failIfMajorPerformanceCaveat: false }) }
      Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 })
      window.matchMedia = (q) => (q.includes('max-width: 900px), (pointer') ? { matches: false, addEventListener() {}, removeEventListener() {} } : media(q))
    })
    await page.goto(url)
    await page.evaluate(async () => { (await import('/src/stage/state.ts')).stage.frozen = true })
    await page.waitForFunction(() => window.nexora && window.nexora.world.ship.position.z, null, { timeout: 60000 })
    const [scene, water, shot] = await page.evaluate(shoot, [w, h, k])
    writeFileSync(join(out, `scene-${name}.webp`), Buffer.from(scene, 'base64'))
    writeFileSync(join(out, `water-${name}.webp`), Buffer.from(water, 'base64'))
    writeFileSync(join(out, `scene-${name}.json`), JSON.stringify(shot))
    console.log(name, shot.size.join('×'), 'картинка', Math.round(scene.length * 0.75 / 1024), 'КБ, вода', Math.round(water.length * 0.75 / 1024), 'КБ, числа', Math.round(JSON.stringify(shot).length / 1024), 'КБ')
    await browser.close()
  }
})()
