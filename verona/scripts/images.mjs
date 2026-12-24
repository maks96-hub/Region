// Скачивает оригиналы, кадрирует, приводит к единому свету и сохраняет AVIF + WebP.
// Запуск: npm run photos                 все снимки
//         npm run photos -- battuta lamb  только названные
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { photos } from './photos.mjs'

const only = process.argv.slice(2)
const cache = path.resolve('node_modules/.cache/photos')
const ids = fs.readFileSync('scripts/unsplash-ids.txt', 'utf8').split(/\s+/).filter(Boolean)
const out = path.resolve('public/img')
const manifestFile = path.resolve('src/data/photos.json')
fs.mkdirSync(cache, { recursive: true })
fs.mkdirSync(out, { recursive: true })
const manifest = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile, 'utf8')) : {}
sharp.concurrency(1)

async function one(slug) {
  const [id, ratio, fx, fy, zoom, grade] = photos[slug]
  const full = id.includes('-') ? id : ids.find((x) => x.startsWith(id))
  if (!full) throw new Error('нет id: ' + slug)
  const src = path.join(cache, full + '.jpg')
  if (!fs.existsSync(src)) {
    const r = await fetch(`https://images.unsplash.com/photo-${full}?w=2800&q=90&fm=jpg`)
    if (!r.ok) throw new Error(slug + ' ' + r.status)
    fs.writeFileSync(src, Buffer.from(await r.arrayBuffer()))
  }
  const { width: W, height: H } = await sharp(src).metadata()
  let w = W, h = W / ratio
  if (h > H) { h = H; w = H * ratio }
  w = Math.round(w / zoom); h = Math.round(h / zoom)
  const left = Math.round(Math.min(W - w, Math.max(0, fx * W - w / 2)))
  const top = Math.round(Math.min(H - h, Math.max(0, fy * H - h / 2)))
  const max = Math.min(w, ratio > 1.2 ? 2200 : 1500)
  let img = sharp(src).extract({ left, top, width: w, height: h }).resize({ width: max })
  const g = [{ b: 0.97, s: 0.96 }, { b: 0.84, s: 0.94 }, { b: 0.7, s: 0.94 }][grade]
  img = img.modulate({ brightness: g.b, saturation: g.s }).recomb([[1.03, 0.01, 0], [0.005, 0.995, 0], [0, 0.02, 0.93]])
  const buf = await img.toBuffer({ resolveWithObject: true })
  const { width: ww, height: hh } = buf.info
  // мягкая виньетка собирает светлые и тёмные кадры в одну серию
  const v = [0.28, 0.42, 0.6][grade]
  const svg = Buffer.from(`<svg width="${ww}" height="${hh}"><defs><radialGradient id="g" cx="50%" cy="50%" r="75%"><stop offset="45%" stop-color="#0d0906" stop-opacity="0"/><stop offset="100%" stop-color="#0d0906" stop-opacity="${v}"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`)
  const base = await sharp(buf.data).composite([{ input: svg }]).toBuffer()
  const sizes = [480, 960, max].filter((s, i, a) => s <= max && a.indexOf(s) === i)
  for (const s of sizes) {
    const r = sharp(base).resize({ width: s })
    await r.clone().avif({ quality: s > 1000 ? 50 : 54, effort: 3 }).toFile(path.join(out, `${slug}-${s}.avif`))
    if (s === 960 || s === max && max < 960) await r.clone().webp({ quality: 76 }).toFile(path.join(out, `${slug}-${s}.webp`))
  }
  const { dominant: d } = await sharp(base).resize(32).stats()
  manifest[slug] = { r: +(ww / hh).toFixed(4), s: sizes, c: '#' + [d.r, d.g, d.b].map((x) => x.toString(16).padStart(2, '0')).join('') }
}
const list = (only.length ? only : Object.keys(photos)).slice()
await Promise.all(Array.from({ length: 4 }, async () => { while (list.length) { const s = list.shift(); try { await one(s) } catch (e) { console.log('ОШИБКА', s, e.message) } } }))
const sorted = Object.fromEntries(Object.entries(manifest).sort())
fs.writeFileSync(manifestFile, JSON.stringify(sorted, null, 1))
console.log(Object.keys(sorted).length, 'снимков')
