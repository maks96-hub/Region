import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// мессенджерам нужен полный адрес картинки: на Vercel домен известен во время сборки
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL
const ogUrl: Plugin = {
  name: 'og-url',
  transformIndexHtml: (html) => (host ? html.replace('content="/og.jpg"', `content="https://${host}/og.jpg"`) : html),
}

export default defineConfig({
  plugins: [react(), tailwindcss(), ogUrl],
  build: {
    target: 'es2022',
    // three.js уходит в отдельный ленивый чанк и не грузится, пока гость не дошёл до 3D-сцены
    chunkSizeWarningLimit: 900,
  },
})
