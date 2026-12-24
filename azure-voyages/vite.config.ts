import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': new URL('./src', import.meta.url).pathname } },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          const portable = Boolean(process.env.VITE_PORTABLE)
          if (!id.includes('node_modules')) return portable && !/src\/(three|features\/ship\/ShipViewer3D)/.test(id) ? 'app' : undefined
          if (/node_modules\/(three|@react-three|three-stdlib|meshoptimizer)/.test(id)) return 'three'
          if (/node_modules\/(gsap|lenis|framer-motion|motion-)/.test(id)) return 'motion'
          if (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(id)) return 'react'
          return undefined
        },
      },
    },
  },
})
