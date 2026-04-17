import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  base: '/',
  build: {
    outDir: '../../release/bin/static/default',
    emptyOutDir: true,
  },
  server: {
    host: '0.0.0.0',
    proxy: {
      '/ws': { target: 'ws://localhost:17081', ws: true },
      '/owner': 'http://localhost:17081',
      '/admin': 'http://localhost:17081',
      '/health': 'http://localhost:17081',
    },
  },
})
