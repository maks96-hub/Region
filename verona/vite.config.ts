import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2022',
    // three.js уходит в отдельный ленивый чанк и не грузится, пока гость не дошёл до 3D-сцены
    chunkSizeWarningLimit: 900,
  },
})
