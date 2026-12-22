import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: './' - сайт работает из любой папки: Vercel, GitHub Pages, обычный хостинг
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
})
