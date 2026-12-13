import { defineConfig } from 'vite'
export default defineConfig({
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 500000, chunkSizeWarningLimit: 3600 },
  server: { host: '127.0.0.1' }
})
