import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:5000';

export default defineConfig({
  testDir: './tests',
  workers: 1,
  forbidOnly: !!process.env.CI,
  expect: { timeout: 10000 },
  use: {
    baseURL,
    launchOptions: { executablePath: process.env.CHROME_PATH },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'firebase emulators:start --only hosting --project demo-aspenleafshelties',
    url: baseURL,
    timeout: 60000,
  },
});
