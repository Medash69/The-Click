import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 35000,
  workers: 2,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    ...devices['Desktop Chrome'], baseURL: 'http://127.0.0.1:4173',
    channel: process.env.CLICK_TEST_CHANNEL || undefined,
    trace: 'retain-on-failure', screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run api', url: 'http://127.0.0.1:4173/api/health', timeout: 20000,
    env: { PORT: '4173', HOST: '127.0.0.1', CLICK_DB_PATH: ':memory:' },
  },
})
