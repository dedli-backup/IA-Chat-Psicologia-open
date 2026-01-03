import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1', // Only accessible from localhost (secure for VPS)
    port: 3000,
    strictPort: true,
  },
  preview: {
    host: '0.0.0.0', // Allow external access in preview mode (production)
    port: 3000,
    strictPort: true,
  }
})
