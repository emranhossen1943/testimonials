import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Forward API calls to the ASP.NET Core app (http profile in launchSettings.json)
      '/api': 'http://localhost:5004',
    },
  },
})
