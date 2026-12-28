import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
const localChrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 90000,
  use: {
    baseURL: 'http://localhost:5174',
    viewport: { width: 390, height: 844 },
    launchOptions: existsSync(localChrome)
      ? { executablePath: localChrome, args: ['--use-angle=d3d11'] }
      : {},
  },
  webServer: {
    command: 'npm run dev -- --port 5174 --strictPort',
    url: 'http://localhost:5174',
    reuseExistingServer: true,
  },
});
