import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import basicSsl from '@vitejs/plugin-basic-ssl'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), basicSsl()],
  base: '/scan-test/',
  build: {
    outDir: '../../release/bin/static/scan-test',
    emptyOutDir: true,
  },
  server: {
    host: '0.0.0.0',
  },
})
