import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: '/perps-atlas/',
  plugins: [react()],
  server: {
    port: 8889,
    host: '0.0.0.0',
    proxy: {
      // All API calls go to Node.js gateway (auth, orders, positions, market data)
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
      },
      // WebSocket goes to Node.js gateway
      '/ws': {
        target: 'ws://127.0.0.1:3001',
        ws: true,
      },
      // Direct engine access (HFT path, not used by UI)
      '/engine': {
        target: 'http://127.0.0.1:9002',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/engine/, '/api'),
      },
    }
  },
  build: {
    outDir: '../surge-ui-dist',
  }
})
