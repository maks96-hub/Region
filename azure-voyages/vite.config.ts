import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/** Writes ru/index.html: the same page with a Russian title and description for search engines and messengers. */
function russianIndex(): Plugin {
  let out = ''
  return {
    name: 'russian-index', apply: 'build',
    configResolved: (c) => { out = join(c.root, c.build.outDir) },
    closeBundle() {
      if (process.env.VITE_PORTABLE) return
      let html = readFileSync(join(out, 'index.html'), 'utf8')
      const change = (from: RegExp, to: string) => { if (!from.test(html)) throw new Error(`index.html has no ${from}`); html = html.replace(from, to) }
      const about = 'Круизы от 4 до 13 ночей по Средиземному и Карибскому морю, Норвегии, Персидскому заливу и Южным морям. Маршруты, корабли, каюты, даты и цены.'
      change(/<html lang="[^"]*"/, '<html lang="ru"')
      change(/<title>[^<]*/, '<title>Azure Voyages | Морские круизы на пяти кораблях')
      change(/(name="description" content=")[^"]*/, `$1${about}`)
      change(/(property="og:description" content=")[^"]*/, '$1Пять кораблей, восемь регионов и 18 маршрутов, с датами и ценами.')
      change(/<noscript>[^<]*/, '<noscript>Для этого сайта нужен JavaScript. Если включить его нельзя, позвоните нам: +44 20 7946 0142.')
      mkdirSync(join(out, 'ru'), { recursive: true })
      writeFileSync(join(out, 'ru/index.html'), html)
    },
  }
}

export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react(), tailwindcss(), russianIndex()],
  resolve: { alias: { '@': new URL('./src', import.meta.url).pathname } },
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          const portable = Boolean(process.env.VITE_PORTABLE)
          if (!id.includes('node_modules')) return portable ? 'app' : undefined
          if (/node_modules\/(gsap|lenis|framer-motion|motion-)/.test(id)) return 'motion'
          if (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(id)) return 'react'
          return undefined
        },
      },
    },
  },
})
