import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { proxy: { '/api': 'http://127.0.0.1:3001', '/mcp': 'http://127.0.0.1:3001' } },
  test: {
    include: ['tests/**/*.test.{ts,tsx}', 'backend/**/*.test.ts'],
    coverage: {
      reporter: ['text', 'lcov', 'json-summary'],
      include: ['src/lib/**/*.ts', 'data/**/*.ts', 'backend/**/*.ts'],
      thresholds: { lines: 60 },
    },
  },
})
