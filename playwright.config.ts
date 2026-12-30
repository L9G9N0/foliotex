import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'e2e',
  use: { baseURL: 'http://localhost:5173/foliotex/', launchOptions: { executablePath: process.env.CHROME_PATH || undefined } },
  webServer: { command: 'npm run dev -- --port 5173 --strictPort', url: 'http://localhost:5173/foliotex/', reuseExistingServer: !process.env.CI },
});
