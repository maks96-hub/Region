import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { lampFrag, lampVert } from './shaders'

/**
 * Контейнеровоз, собранный кодом. Все размеры в метрах, как у настоящего судна
 * класса 14 000 TEU: длина 366, ширина 51. Нос смотрит в сторону +X.
 */
export const SHIP_LENGTH = 366
const BEAM = 25.5
const DECK = 17

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!] as const
}

function texture(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

const FONT = '"Mona Sans Variable", "Mona Sans", Arial, sans-serif'
export const SHIP_FONT = `800 100px ${FONT}`

function hullTexture(bowRight: boolean) {
  const W = 4096, H = 256
  const [c, g] = canvas(W, H)
  const r = rng(11)
  g.fillStyle = '#12264d'
  g.fillRect(0, 0, W, H)
  // красная полоса у ватерлинии и тонкая белая линия над ней
  g.fillStyle = '#7d2a22'
  g.fillRect(0, H - 62, W, 62)
  g.fillStyle = '#c9d2df'
  g.fillRect(0, H - 65, W, 3)
  // стыки листов обшивки
  g.globalAlpha = 0.16
  g.fillStyle = '#04080f'
  for (let x = 0; x < W; x += 46) g.fillRect(x, 0, 1, H)
  for (let y = 26; y < H; y += 38) g.fillRect(0, y, W, 1)
  // потёки и следы эксплуатации
  for (let i = 0; i < 620; i++) {
    const x = r() * W, y = r() * H * 0.7, h = 20 + r() * 120
    const s = g.createLinearGradient(0, y, 0, y + h)
    s.addColorStop(0, r() > 0.5 ? '#02060d' : '#8a95a8')
    s.addColorStop(1, 'transparent')
    g.globalAlpha = 0.05 + r() * 0.12
    g.fillStyle = s
    g.fillRect(x, y, 1 + r() * 7, h)
  }
  g.globalAlpha = 1
  // название компании на борту
  g.fillStyle = '#eef2f8'
  g.textBaseline = 'middle'
  g.textAlign = 'center'
  g.font = `800 142px ${FONT}`
  ;(g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '58px'
  ;(g as CanvasRenderingContext2D & { fontStretch: string }).fontStretch = 'expanded'
  g.save()
  g.translate(W * 0.47, H * 0.40)
  g.scale(1.5, 1)
  g.fillText('NEXORA', 0, 0)
  g.restore()
  ;(g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '6px'
  g.font = `700 30px ${FONT}`
  g.fillText('NEXORA MERIDIAN', W * (bowRight ? 0.915 : 0.085), 38)
  // марки осадки на носу
  g.font = `600 15px ${FONT}`
  for (let i = 0; i < 5; i++) g.fillText(String(22 - i * 2), W * (bowRight ? 0.955 : 0.045), H - 84 - i * 22)
  return c
}

/** Обводы корпуса: узкая ватерлиния и развал бортов у носа */
function hullGeometry(side: 1 | -1) {
  const NX = 96, NH = 14
  const pos: number[] = [], uv: number[] = [], idx: number[] = []
  for (let i = 0; i <= NX; i++) {
    const t = i / NX
    for (let j = 0; j <= NH; j++) {
      const v = j / NH
      const stem = 174 + v * 9 + v ** 3 * 5
      const x = t < 0.72 ? -183 + (t / 0.72) * 278 : 95 + ((t - 0.72) / 0.28) * (stem - 95)
      const top = DECK + 5.5 * smooth(128, 160, x)
      const h = -3 + v * (top + 3)
      const s = Math.max(0, (x - 95) / (stem - 95))
      let b = BEAM * (1 - s ** (1.75 + v * 2.4))
      const q = Math.max(0, (-x - 128) / 55)
      b *= 1 - q * q * 0.42 * (1 - v) ** 0.7
      pos.push(x, h, side * Math.max(b, 0.05))
      uv.push(side > 0 ? (x + 183) / 372 : 1 - (x + 183) / 372, v)
    }
  }
  const w = NH + 1
  for (let i = 0; i < NX; i++)
    for (let j = 0; j < NH; j++) {
      const a = i * w + j, b = a + w
      side > 0 ? idx.push(a, b, a + 1, b, b + 1, a + 1) : idx.push(a, a + 1, b, b, a + 1, b + 1)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

function box(w: number, h: number, d: number, x: number, y: number, z: number) {
  return new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z)
}

/** Текстура контейнера: гофр на боку, двери в торце, рама */
function containerTexture(brand: boolean) {
  const [c, g] = canvas(1024, 256)
  g.fillStyle = '#ffffff'
  g.fillRect(0, 0, 1024, 256)
  // у фирменных контейнеров цвет в самой текстуре, у остальных его задаёт сцена
  for (let x = 6; x < 762; x += 14) {
    const s = g.createLinearGradient(x, 0, x + 14, 0)
    s.addColorStop(0, '#f6f6f6'); s.addColorStop(0.45, '#d2d2d2'); s.addColorStop(0.55, '#a9a9a9'); s.addColorStop(1, '#f6f6f6')
    g.fillStyle = s
    g.fillRect(x, 10, 14, 236)
  }
  g.fillStyle = '#b5b5b5'
  g.fillRect(0, 0, 768, 9); g.fillRect(0, 244, 768, 12); g.fillRect(0, 0, 8, 256); g.fillRect(760, 0, 8, 256)
  // торец с дверями
  g.fillStyle = '#e2e2e2'
  g.fillRect(768, 0, 256, 256)
  g.fillStyle = '#8c8c8c'
  g.fillRect(894, 8, 4, 240)
  for (const x of [806, 852, 936, 982]) { g.fillStyle = '#c4c4c4'; g.fillRect(x, 10, 6, 236); g.fillStyle = '#7a7a7a'; g.fillRect(x + 6, 10, 2, 236) }
  g.fillStyle = '#9b9b9b'
  g.fillRect(768, 0, 256, 7); g.fillRect(768, 247, 256, 9)
  if (brand) {
    g.globalCompositeOperation = 'multiply'
    g.fillStyle = '#152a55'
    g.fillRect(0, 0, 1024, 256)
    g.globalCompositeOperation = 'source-over'
    g.fillStyle = '#eef2f8'
    g.font = `800 118px ${FONT}`
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    ;(g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '16px'
    g.fillText('NEXORA', 392, 134)
  }
  return texture(c)
}

function containerGeometry() {
  const g = new THREE.BoxGeometry(12.19, 2.75, 2.4)
  const uv = g.attributes.uv as THREE.BufferAttribute
  // порядок граней: +x −x +y −y +z −z; торцы берут дверь, остальное — гофр
  for (let f = 0; f < 6; f++)
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k
      uv.setX(i, f < 2 ? 0.752 + uv.getX(i) * 0.246 : uv.getX(i) * 0.748)
    }
  return g
}

/** Цвета груза: в основном фирменные синие и светлые, немного ржаво-красных для правды */
const PALETTE: [string, number][] = [
  ['#152a55', 0.2], ['#1a5fc4', 0.12], ['#dfe4ea', 0.17], ['#8b97a6', 0.13], ['#33405a', 0.12], ['#8a3427', 0.12], ['#b9643a', 0.05], ['#2b6a78', 0.06], ['#c4b48d', 0.04],
]

function pick(r: number) {
  let s = 0
  for (const [c, w] of PALETTE) if ((s += w) >= r) return c
  return PALETTE[0]![0]
}

function windowsTexture(cols: number, rows: number, seed: number) {
  const [c, g] = canvas(512, 512)
  const [e, h] = canvas(512, 512)
  g.fillStyle = '#e8ecf1'
  g.fillRect(0, 0, 512, 512)
  h.fillStyle = '#000'
  h.fillRect(0, 0, 512, 512)
  const r = rng(seed), cw = 512 / cols, ch = 512 / rows
  for (let y = 0; y < rows; y++) {
    g.fillStyle = 'rgba(40,52,70,.35)'
    g.fillRect(0, (y + 1) * ch - 3, 512, 2)
    for (let x = 0; x < cols; x++) {
      const px = x * cw + cw * 0.3, py = y * ch + ch * 0.32, w = cw * 0.4, k = ch * 0.34
      g.fillStyle = '#141c2a'
      g.fillRect(px, py, w, k)
      if (r() < 0.55) { h.fillStyle = r() > 0.3 ? '#ffce8a' : '#cfe0ff'; h.globalAlpha = 0.35 + r() * 0.65; h.fillRect(px, py, w, k); h.globalAlpha = 1 }
    }
  }
  return { map: texture(c), emissiveMap: texture(e) }
}

function funnelTexture() {
  const [c, g] = canvas(256, 256)
  g.fillStyle = '#12264d'
  g.fillRect(0, 0, 256, 256)
  g.fillStyle = '#2f6bff'
  g.fillRect(0, 170, 256, 16)
  g.fillStyle = '#f2f5fa'
  // знак компании: буква N, собранная из двух опор и маршрута между ними
  g.beginPath()
  g.moveTo(78, 142); g.lineTo(78, 52); g.lineTo(98, 52); g.lineTo(158, 116); g.lineTo(158, 52); g.lineTo(178, 52); g.lineTo(178, 142); g.lineTo(158, 142); g.lineTo(98, 78); g.lineTo(98, 142)
  g.fill()
  return texture(c)
}

type Lamp = [color: string, size: number, x: number, y: number, z: number]

/** Все огни судна одним объектом: квадраты всегда повёрнуты к камере, рисуются одной командой */
function lamps(list: Lamp[], map: THREE.Texture) {
  const pos: number[] = [], corner: number[] = [], tint: number[] = [], idx: number[] = []
  const c = new THREE.Color()
  list.forEach(([color, size, x, y, z], i) => {
    c.set(color)
    for (const [u, v] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]] as const) {
      pos.push(x, y, z)
      corner.push(u, v, size)
      tint.push(c.r, c.g, c.b)
    }
    const a = i * 4
    idx.push(a, a + 1, a + 2, a, a + 2, a + 3)
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('aCorner', new THREE.Float32BufferAttribute(corner, 3))
  g.setAttribute('aTint', new THREE.Float32BufferAttribute(tint, 3))
  g.setIndex(idx)
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: lampVert, fragmentShader: lampFrag, uniforms: { tMap: { value: map } }, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }))
  m.frustumCulled = false
  return m
}

/** Откуда на судно смотрит камера, в координатах судна. Груз рисуется от ближнего к дальнему, и закрытое не закрашивается зря */
const FROM = { x: 0.565, z: -0.825 }

/** Собирается по частям: между ними `pause` отдаёт управление странице, и она не замирает */
export async function createShip(pause: () => Promise<void>) {
  const ship = new THREE.Group()
  const r = rng(2027)

  // корпус
  const hulls: { s: 1 | -1; c: HTMLCanvasElement; mat: THREE.MeshStandardMaterial }[] = []
  for (const s of [1, -1] as const) {
    const c = hullTexture(s > 0)
    const mat = new THREE.MeshStandardMaterial({ map: texture(c), roughness: 0.46, metalness: 0.12, envMapIntensity: 1.1 })
    hulls.push({ s, c, mat })
    const m = new THREE.Mesh(hullGeometry(s), mat)
    m.castShadow = m.receiveShadow = true
    ship.add(m)
    await pause()
  }
  const navy = new THREE.MeshStandardMaterial({ color: '#12264d', roughness: 0.5, metalness: 0.1 })
  const steel = new THREE.MeshStandardMaterial({ color: '#5b6675', roughness: 0.6, metalness: 0.35 })
  const dark = new THREE.MeshStandardMaterial({ color: '#262f3d', roughness: 0.75, metalness: 0.2 })
  const white = new THREE.MeshStandardMaterial({ color: '#e8ecf1', roughness: 0.42, metalness: 0.05 })
  const orange = new THREE.MeshStandardMaterial({ color: '#e2561f', roughness: 0.4 })

  // палуба по форме корпуса, транец на корме
  const outline: THREE.Vector2[] = []
  for (let i = 0; i <= 60; i++) {
    const x = -183 + (i / 60) * 371
    const s = Math.max(0, (x - 95) / 93)
    outline.push(new THREE.Vector2(x, BEAM * (1 - Math.min(1, s) ** 4.15)))
  }
  const shape = new THREE.Shape([...outline, ...[...outline].reverse().map((p) => new THREE.Vector2(p.x, -p.y))])
  const deck = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, DECK - 0.3, 0), dark)
  deck.receiveShadow = true
  ship.add(deck)

  // контейнеры
  const PITCH = 14.7
  const bays: number[] = []
  for (let x = -163; x <= 150; x += PITCH) bays.push(x)
  const isBridge = (x: number) => x > 58 && x < 78
  const isFunnel = (x: number) => x > -108 && x < -88
  const cells: { m: THREE.Matrix4; c: THREE.Color; brand: boolean }[] = []
  const bridges: THREE.BufferGeometry[] = []
  const color = new THREE.Color()
  for (const x of bays) {
    if (isBridge(x) || isFunnel(x)) continue
    const s = Math.max(0, (x + 7 - 95) / 90)
    const half = BEAM * (1 - s ** 4.15) - 0.6
    const rows = Math.max(4, Math.floor((half * 2) / 2.52))
    const max = x > 78 ? Math.round(8 - (x - 78) / 21) : x < -140 ? 7 : 9
    const base = DECK + 2.6
    const bayDrop = r() < 0.22 ? 1 : 0
    for (let row = 0; row < rows; row++) {
      const z = (row - (rows - 1) / 2) * 2.52
      const tiers = Math.max(3, max - bayDrop - (r() < 0.2 ? 1 : 0) - (r() < 0.05 ? 1 : 0))
      let run = pick(r())
      for (let t = 0; t < tiers; t++) {
        if (r() > 0.3) run = pick(r())
        // нижние ярусы чуть темнее: так читается глубина между штабелями
        const shade = (0.62 + 0.38 * ((t + 1) / tiers)) * (0.88 + r() * 0.2)
        const brand = run === '#152a55' && r() < 0.8
        color.set(brand ? '#ffffff' : run).multiplyScalar(shade)
        cells.push({ m: new THREE.Matrix4().makeTranslation(x + (r() - 0.5) * 0.08, base + t * 2.8 + 1.4, z), c: color.clone(), brand })
      }
    }
    // крышка трюма и лашинг-мостик между рядами
    bridges.push(box(13.6, 1.6, half * 2, x, DECK, 0))
    const hb = Math.min(4, max - 2) * 2.8 + 2.6
    for (let z = -half; z <= half + 0.1; z += half / 4) bridges.push(box(0.4, hb, 0.4, x + PITCH / 2, DECK, z))
    for (let y = 5; y <= hb; y += 2.8) bridges.push(box(0.9, 0.22, half * 2, x + PITCH / 2, DECK + y, 0))
  }
  await pause()
  const near = (c: { m: THREE.Matrix4 }) => c.m.elements[12]! * FROM.x + c.m.elements[14]! * FROM.z
  cells.sort((a, b) => near(b) - near(a))
  const cg = containerGeometry()
  for (const brand of [false, true]) {
    const list = cells.filter((c) => c.brand === brand)
    const mat = new THREE.MeshStandardMaterial({ map: containerTexture(brand), roughness: 0.58, metalness: 0.12 })
    const inst = new THREE.InstancedMesh(cg, mat, list.length)
    list.forEach((c, i) => { inst.setMatrixAt(i, c.m); inst.setColorAt(i, c.c) })
    inst.castShadow = inst.receiveShadow = true
    inst.frustumCulled = false
    ship.add(inst)
    await pause()
  }
  const add = (list: THREE.BufferGeometry[], mat: THREE.Material) => {
    const m = new THREE.Mesh(mergeGeometries(list), mat)
    m.castShadow = m.receiveShadow = true
    ship.add(m)
    return m
  }
  /* детали из одного материала копятся здесь и в конце становятся одним объектом */
  const whites: THREE.BufferGeometry[] = [], steels = bridges

  // надстройка с ходовым мостиком
  const front = windowsTexture(16, 11, 5)
  const wallMat = new THREE.MeshStandardMaterial({ map: front.map, emissiveMap: front.emissiveMap, emissive: '#ffffff', emissiveIntensity: 1.7, roughness: 0.45 })
  // у коробки шесть граней по шесть вершин индекса: крыша и пол белые, остальное с окнами
  const tower = box(12.5, 33, 34, 68, DECK, 0), faces = Array.from(tower.index!.array)
  whites.push(tower.clone().setIndex(faces.slice(12, 24)))
  add([tower.setIndex([...faces.slice(0, 12), ...faces.slice(24)])], wallMat)
  const glass = new THREE.MeshStandardMaterial({ color: '#0a1220', roughness: 0.12, metalness: 0.5, emissive: '#ffd9a0', emissiveIntensity: 0.22 })
  add([box(9.5, 2.5, 50.4, 68.5, DECK + 34.6, 0)], glass)
  whites.push(
    box(11, 1.5, 51, 68, DECK + 33.1, 0), box(11.5, 0.9, 51.4, 68, DECK + 37.1, 0), box(7, 2.6, 14, 67, DECK + 38, 0),
    ...[-24.6, 24.6].flatMap((z) => [box(9, 0.3, 1.2, 68, DECK + 38, z)]),
    ...[8, 13, 18, 23, 28].flatMap((y) => [box(14.4, 0.3, 36, 68, DECK + y, 0)]),
  )
  // мачта с радарами
  whites.push(
    box(1.1, 15, 1.1, 66, DECK + 40, 0), box(0.5, 0.5, 11, 66, DECK + 47, 0), box(0.5, 0.5, 7, 66, DECK + 51, 0),
    box(0.8, 0.8, 7.5, 67.4, DECK + 45.4, 0), box(0.6, 0.6, 5, 67.4, DECK + 49, 0),
    new THREE.SphereGeometry(1.7, 18, 14).translate(65, DECK + 42.4, -5.5), new THREE.SphereGeometry(1.7, 18, 14).translate(65, DECK + 42.4, 5.5),
  )
  await pause()
  // труба и машинное отделение на корме
  const casing = windowsTexture(7, 9, 9)
  const casingMat = new THREE.MeshStandardMaterial({ map: casing.map, emissiveMap: casing.emissiveMap, emissive: '#ffffff', emissiveIntensity: 0.9, roughness: 0.5 })
  const eng = new THREE.Mesh(box(12, 24, 24, -98, DECK, 0), casingMat)
  eng.castShadow = eng.receiveShadow = true
  ship.add(eng)
  const fun = new THREE.Mesh(box(10, 15, 11, -98, DECK + 24, 0), new THREE.MeshStandardMaterial({ map: funnelTexture(), roughness: 0.45 }))
  fun.castShadow = true
  ship.add(fun)
  add([-3.2, 0, 3.2].map((z) => new THREE.CylinderGeometry(0.95, 0.95, 4.5, 14).translate(-98.5, DECK + 41, z)), dark)
  // спасательные шлюпки
  add([-18.6, 18.6].map((z) => new THREE.CapsuleGeometry(1.7, 6.4, 6, 14).rotateZ(Math.PI / 2).translate(68, DECK + 11, z)), orange)
  // бак: мачта, брашпили, фальшборт
  steels.push(
    box(0.8, 17, 0.8, 171, DECK + 4, 0), box(0.4, 0.4, 5, 171, DECK + 16, 0),
    box(5, 2.4, 3.6, 164, DECK + 1, -5.4), box(5, 2.4, 3.6, 164, DECK + 1, 5.4), box(3, 1.4, 3, 172, DECK + 2, 0),
  )
  add(steels, steel)
  add([box(0.6, 22, 50, -182.6, -3, 0)], navy)
  // леера вдоль борта
  for (const z of [-BEAM + 0.2, BEAM - 0.2]) for (const y of [0.55, 1.1]) whites.push(box(274, 0.09, 0.09, -45, DECK + y, z))
  add(whites, white)

  // огни
  const [gc, gg] = canvas(64, 64)
  const rad = gg.createRadialGradient(32, 32, 0, 32, 32, 32)
  rad.addColorStop(0, 'rgba(255,255,255,1)'); rad.addColorStop(0.16, 'rgba(255,255,255,.55)'); rad.addColorStop(0.45, 'rgba(255,255,255,.1)'); rad.addColorStop(1, 'rgba(255,255,255,0)')
  gg.fillStyle = rad
  gg.fillRect(0, 0, 64, 64)
  const gt = texture(gc)
  ship.add(lamps([
    ['#ffe9c8', 11, 171, DECK + 21.4, 0], ['#ffffff', 10, 66, DECK + 55.5, 0],
    ['#ff4a35', 9, 68, DECK + 38.6, -25.6], ['#3dffa0', 9, 68, DECK + 38.6, 25.6],
    ...[-20, -10, 10, 20].map((z): Lamp => ['#ffd79c', 9, 74.8, DECK + 32, z]), ...[-20, 0, 20].map((z): Lamp => ['#ffd79c', 8, 61.2, DECK + 32, z]),
    ...[-9, 9].map((z): Lamp => ['#ffd79c', 9, -91.6, DECK + 23, z]), ...[-10, 10].map((z): Lamp => ['#ffd79c', 8, -104.4, DECK + 23, z]),
  ], gt))

  // внутри судна ничего не двигается, поэтому положения деталей больше не пересчитываем
  for (const o of ship.children) { o.updateMatrix(); o.matrixAutoUpdate = false }

  // если шрифт ещё не пришёл, перерисовываем надписи, когда он загрузится
  if (!document.fonts?.check(SHIP_FONT)) void document.fonts?.load(SHIP_FONT).then(() => {
    for (const { s, c, mat } of hulls) {
      c.getContext('2d')!.drawImage(hullTexture(s > 0), 0, 0)
      mat.map!.needsUpdate = true
    }
  })
  return ship
}
