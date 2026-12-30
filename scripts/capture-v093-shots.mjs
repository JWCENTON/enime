import { chromium } from '@playwright/test';
import fs from 'node:fs';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-webgl', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [],
  results = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto('http://localhost:5173/?captureRate=4');
await page.waitForFunction(
  () => !document.querySelector('#start').disabled,
  {},
  { timeout: 90000 },
);
await page.click('#nova');
for (const distance of [5, 10, 20, 30, 40, 50]) {
  await page.evaluate((d) => window.enimeShotScenario(d), distance);
  await page.waitForFunction((d) => window.enime?.shotTest?.distance === d, distance);
  await page.screenshot({ path: 'artifacts/v0.9.3/screenshots/shot-' + distance + 'm.png' });
  await page.click('#pause');
  await page.waitForFunction(
    (d) =>
      window.enime?.shotTest?.distance === d &&
      (window.enime?.shotTest?.resolution || window.enime?.time > 6),
    distance,
    { timeout: 120000 },
  );
  const m = await page.evaluate(() => window.enime);
  results.push({ distance, ...m.shotTest, time: m.time });
  console.log(results.at(-1));
}
fs.writeFileSync(
  'artifacts/v0.9.3/shot-browser-results.json',
  JSON.stringify({ results, errors }, null, 2),
);
await browser.close();
if (errors.length || results.some((r) => r.resolution !== 'SHOT_DOWN')) process.exitCode = 1;
