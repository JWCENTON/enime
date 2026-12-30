import { chromium } from '@playwright/test';
import fs from 'node:fs';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-webgl', '--no-sandbox'],
});
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  recordVideo: { dir: 'artifacts/v0.9.3/videos/full-route', size: { width: 390, height: 844 } },
});
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text());
});
await page.goto('http://localhost:5173/?captureRate=12');
await page.waitForFunction(
  () => !document.querySelector('#start').disabled,
  {},
  { timeout: 90000 },
);
await page.click('#nova');
await page.click('#start');
await page.click('#skip-intro');
await page.keyboard.press('F9');
for (const mark of [2, 10, 30, 60, 90, 120, 180, 240, 263]) {
  await page.waitForFunction((t) => window.enime?.time >= t || window.enime?.hp <= 0, mark, {
    timeout: 300000,
  });
  await page.screenshot({ path: 'artifacts/v0.9.3/screenshots/route-' + mark + '.png' });
  console.log(mark, await page.evaluate(() => window.enime));
}
await page.waitForFunction(
  () => !document.querySelector('#complete').hidden,
  {},
  { timeout: 180000 },
);
await page.screenshot({ path: 'artifacts/v0.9.3/screenshots/route-end.png' });
fs.writeFileSync(
  'artifacts/v0.9.3/full-route-results.json',
  JSON.stringify(
    {
      metrics: await page.evaluate(() => window.enime),
      errors,
      captureRate: 12,
      invulnerability: true,
    },
    null,
    2,
  ),
);
await page.close();
await browser.close();
if (errors.length) {
  console.error(errors);
  process.exitCode = 1;
}
