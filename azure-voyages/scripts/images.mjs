/**
 * Prepares the photographs for the web.
 *
 *   node scripts/images.mjs <sources.json> [name ...]
 *
 * sources.json: [{ name, file, alt, by, id, large, crop: "x:y:w:h", graded, alpha }]
 * Writes AVIF in three widths, one WebP fallback, and adds the entry to src/data/images.json.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const [, , sourceFile, ...only] = process.argv
if (!sourceFile) throw new Error('Usage: node scripts/images.mjs <sources.json> [name ...]')
const out = new URL('../public/img/', import.meta.url).pathname
const manifestFile = new URL('../src/data/images.json', import.meta.url).pathname
await mkdir(out, { recursive: true })

const sources = JSON.parse(await readFile(sourceFile, 'utf8')).filter((s) => !only.length || only.includes(s.name))
const manifest = await readFile(manifestFile, 'utf8').then(JSON.parse, () => ({}))
sharp.concurrency(1)

async function one(s) {
  let img = sharp(s.file, { limitInputPixels: false }).rotate()
  if (!s.alpha) img = img.removeAlpha()
  if (s.crop) {
    const [left, top, width, height] = s.crop.split(':').map(Number)
    img = sharp(await img.extract({ left, top, width, height }).toBuffer())
  }
  const max = s.large ? 2048 : 1280
  const base = await img.resize({ width: max, withoutEnlargement: true }).toColourspace('srgb').png({ compressionLevel: 1 }).toBuffer({ resolveWithObject: true })
  // One light grade for every photograph: slightly less saturation and a cooler black.
  const graded = s.graded ? base.data : await sharp(base.data).modulate({ saturation: s.saturation ?? 0.9 }).linear([0.975, 0.98, 0.985], [2, 3.5, 6]).png({ compressionLevel: 1 }).toBuffer()
  const { width, height } = base.info
  const widths = [640, 1280, 2048].filter((w) => w <= Math.max(width, 640) && w <= max)
  if (width > widths.at(-1) * 1.15) widths.push(width)
  for (const w of widths) await sharp(graded).resize({ width: w, withoutEnlargement: true }).sharpen({ sigma: 0.5, m1: 0.4, m2: 1 }).avif({ quality: w > 1300 ? 46 : 52, effort: 4 }).toFile(`${out}${s.name}-${w}.avif`)
  await sharp(graded).resize({ width: 1280, withoutEnlargement: true }).webp({ quality: 74, effort: 5 }).toFile(`${out}${s.name}-1280.webp`)
  const { dominant } = await sharp(await sharp(graded).resize(48).toBuffer()).stats()
  const mean = (await sharp(graded).resize(1, 1).raw().toBuffer()).subarray(0, 3)
  const mix = [dominant.r, dominant.g, dominant.b].map((v, i) => Math.round((v + mean[i] * 2) / 3))
  manifest[s.name] = { w: width, h: height, widths, color: '#' + mix.map((v) => v.toString(16).padStart(2, '0')).join(''), alt: s.alt, ...(s.by ? { by: s.by, id: s.id } : {}) }
}

const queue = [...sources]
await Promise.all(Array.from({ length: Number(process.env.JOBS ?? 3) }, async () => { for (let s; (s = queue.shift()); ) { await one(s).catch((e) => console.error(s.name, e.message)); process.stdout.write('.') } }))
const sorted = Object.fromEntries(Object.keys(manifest).sort().map((k) => [k, manifest[k]]))
await writeFile(manifestFile, JSON.stringify(sorted, null, 1) + '\n')
console.log(`\n${sources.length} images, ${Object.keys(sorted).length} in the manifest`)
