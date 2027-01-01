import { defineConfig } from '@playwright/test';

const e2eDatabase = `data/e2e-${Date.now()}.db`;

export default defineConfig({
  testDir: './e2e',
  globalTeardown: './e2e/global-teardown.js',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:3100',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm start',
    url: 'http://localhost:3100/api/health',
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      PORT: '3100',
      NODE_ENV: 'production',
      DATABASE_PATH: e2eDatabase,
      JWT_SECRET: 'playwright-e2e-jwt-secret-0123456789abcdef',
      CLIENT_URL: 'http://localhost:3100',
    },
  },
});
