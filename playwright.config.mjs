import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
const localChrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 90000,
  use: {
    baseURL: process.env.ENIME_E2E_URL ?? 'http://localhost:5173',
    viewport: { width: 390, height: 844 },
    launchOptions: existsSync(localChrome)
      ? { executablePath: localChrome, args: ['--use-angle=d3d11'] }
      : {},
  },
  webServer: process.env.ENIME_E2E_URL
    ? undefined
    : {
        command: 'npm run dev -- --port 5173 --strictPort',
        url: 'http://localhost:5173',
        reuseExistingServer: true,
      },
});
