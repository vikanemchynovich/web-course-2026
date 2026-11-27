import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Относительные пути в сборке: папку dist можно открыть из любой подпапки (например, на GitHub Pages)
  base: './',
})
