import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// /api calls go to the Express server, so the login cookie stays same-origin.
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': 'http://localhost:5000' } },
})
