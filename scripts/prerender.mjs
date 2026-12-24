// Превращает сборку в готовые HTML-страницы: поисковики и соцсети видят весь текст без JavaScript
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { build } from 'vite'
import { metaFor, paths, render } from '../.ssr/entry-server.js'

const dist = new URL('../dist/', import.meta.url)
const site = process.env.SITE_URL ?? 'https://nexora.example'
const template = readFileSync(new URL('index.html', dist), 'utf8')
const font = readdirSync(new URL('assets/', dist)).find((f) => /^mona-sans-latin-wdth-normal.*woff2$/.test(f))
const base = process.env.SITE_BASE ?? '/'
/* код, который оживляет первый кадр, лежит внутри самой страницы: ему не нужно ждать ни одного файла */
const [{ output }] = await build({ configFile: false, logLevel: 'error', build: { write: false, target: 'es2022', lib: { entry: 'src/stage/prelude-inline.ts', formats: ['iife'], name: 'prelude' } } })
const prelude = output[0].code
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

for (const path of [...paths, '/404']) {
  const m = metaFor(path)
  const url = site + path
  const head = [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}">`,
    font && `<link rel="preload" href="${base}assets/${font}" as="font" type="font/woff2" crossorigin>`,
    path !== '/404' ? `<link rel="canonical" href="${url}">` : '<meta name="robots" content="noindex">',
    `<meta property="og:type" content="website"><meta property="og:site_name" content="Nexora Global Logistics">`,
    `<meta property="og:title" content="${esc(m.title)}"><meta property="og:description" content="${esc(m.description)}">`,
    `<meta property="og:url" content="${url}"><meta property="og:image" content="${site}/${m.image}"><meta name="twitter:card" content="summary_large_image">`,
    path === '/' && `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Organization', name: 'Nexora Global Logistics', url: site, description: m.description })}</script>`,
  ].filter(Boolean).join('\n    ')
  const html = template.replace(/<title>[\s\S]*?<\/title>\s*<meta name="description"[^>]*>/, head).replace('<div id="root"></div>', () => `<div id="root" data-path="${path}">${render(path)}</div>`)
  const page = path === '/' ? html.replace('</body>', () => `<script>${prelude}</script>\n  </body>`) : html
  const file = new URL(path === '/' ? 'index.html' : `.${path}.html`, dist)
  mkdirSync(new URL('.', file), { recursive: true })
  writeFileSync(file, page)
}
writeFileSync(new URL('sitemap.xml', dist), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `  <url><loc>${site}${p}</loc></url>`).join('\n')}\n</urlset>\n`)
writeFileSync(new URL('robots.txt', dist), `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`)
rmSync(new URL('../.ssr', import.meta.url), { recursive: true, force: true })
console.log(`готово: ${paths.length + 1} страниц`)
