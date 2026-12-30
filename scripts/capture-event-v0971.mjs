import { chromium } from '@playwright/test';
import fs from 'node:fs';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.log(e.message));
await page.goto('http://localhost:5173');
await page.waitForFunction(
  () => !document.querySelector('#start').disabled,
  {},
  { timeout: 90000 },
);
fs.mkdirSync('artifacts/v0.9.7.1/screenshots', { recursive: true });
await page.evaluate(() => window.enimeTestScenario('route', 540));
await page.waitForFunction(() => window.enime?.distance >= 540);
await page.screenshot({ path: 'artifacts/v0.9.7.1/screenshots/castle-540.png' });
await page.evaluate(() => window.enimeTestScenario('route', 195));
await page.waitForFunction(() => window.enime?.distance > 205, {}, { timeout: 30000 });
await page.screenshot({ path: 'artifacts/v0.9.7.1/screenshots/flyby.png' });
await page.waitForFunction(
  () => window.enime?.environmentEvents?.[0]?.phase === 'TELEGRAPH',
  {},
  { timeout: 30000 },
);
await page.screenshot({ path: 'artifacts/v0.9.7.1/screenshots/telegraph.png' });
await page.waitForFunction(
  () => window.enime?.environmentEvents?.[0]?.phase === 'ACTIVE',
  {},
  { timeout: 30000 },
);
await page.screenshot({ path: 'artifacts/v0.9.7.1/screenshots/flame.png' });
await page.waitForTimeout(500);
await page.screenshot({ path: 'artifacts/v0.9.7.1/screenshots/flame-2.png' });
console.log(await page.evaluate(() => window.enime.environmentEvents));
await browser.close();
