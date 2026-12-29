import { chromium } from '@playwright/test';
import fs from 'node:fs';
const dir = 'artifacts/v0.9.8.1/iskra';
fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
try {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => typeof window.enimeBenchmark === 'function');
  for (const count of [1, 6, 12]) {
    await page.evaluate((n) => window.enimeBenchmark(n), count);
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${dir}/swarm-${count}.png` });
  }
  await page.evaluate(() => window.enimeTestScenario('guardian'));
  await page.waitForFunction(
    () =>
      window.enime?.bossName || document.querySelector('#boss-name').textContent.includes('ISKRA'),
    {},
    { timeout: 30000 },
  );
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${dir}/guardian.png` });
} finally {
  await browser.close();
}
