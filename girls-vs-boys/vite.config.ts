import preact from '@preact/preset-vite';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [preact()],
  // сжатие CSS выключено: оно склеивает font и font-stretch в запись, которую браузер отбрасывает вместе с размером шрифта
  build: { cssMinify: false, outDir: 'dist', target: 'es2022', chunkSizeWarningLimit: 1200, assetsInlineLimit: 0 },
  server: {
    port: 5173,
    proxy: {
      '/ws': { target: 'ws://localhost:8788', ws: true },
      '/api': { target: 'http://localhost:8788', changeOrigin: false },
    },
  },
});
