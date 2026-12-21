import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      // Forwards API calls to the ASP.NET Core app (http profile in launchSettings.json).
      // The Host header is kept, so the API sees the address the browser uses.
      '/api': { target: process.env.API_URL ?? 'http://localhost:5004', changeOrigin: false },
    },
  },
})
