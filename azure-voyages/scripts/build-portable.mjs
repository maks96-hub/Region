/**
 * Builds a version in dist-portable that needs no server settings: it opens from any folder,
 * has one WebP file per picture instead of several AVIF sizes, and only a few script files.
 *
 *   npm run build:portable
 */
import { execFileSync } from 'node:child_process'
import { readFile, rm } from 'node:fs/promises'
import sharp from 'sharp'

const root = new URL('..', import.meta.url).pathname
const out = `${root}dist-portable`
execFileSync('npx', ['vite', 'build', '--outDir', out, '--emptyOutDir'], { cwd: root, stdio: 'inherit', env: { ...process.env, VITE_PORTABLE: '1', VITE_BASE: './' } })

const manifest = JSON.parse(await readFile(`${root}src/data/images.json`, 'utf8'))
await rm(`${out}/img`, { recursive: true })
await import('node:fs/promises').then((f) => f.mkdir(`${out}/img`))
const queue = Object.entries(manifest)
sharp.concurrency(1)
await Promise.all([0, 1, 2, 3].map(async () => {
  for (let e; (e = queue.pop()); ) {
    const [name, { widths }] = e
    await sharp(`${root}public/img/${name}-${Math.max(...widths)}.avif`).webp({ quality: 76, effort: 4 }).toFile(`${out}/img/${name}.webp`)
  }
}))
console.log(`${Object.keys(manifest).length} pictures written to dist-portable`)
