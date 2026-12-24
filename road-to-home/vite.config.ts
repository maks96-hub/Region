import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// --mode single собирает всю игру в один HTML-файл (для демо без сервера)
export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
  base: './',
  plugins: [react(), tailwindcss(), ...(single ? [viteSingleFile()] : [])],
  build: {
    outDir: single ? 'dist-single' : 'dist',
    target: 'es2022',
    chunkSizeWarningLimit: 1600,
    ...(single ? {} : {
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (id.includes('node_modules/three') || id.includes('postprocessing') || id.includes('n8ao')) return 'three';
            if (id.includes('node_modules')) return 'vendor';
          },
        },
      },
    }),
  },
  server: {
    port: 5173,
    proxy: {
      '/ws': { target: 'ws://localhost:8787', ws: true },
      '/api': { target: 'http://localhost:8787', changeOrigin: false },
    },
  },
  };
});
