import { chromium } from '@playwright/test';
import fs from 'node:fs';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-webgl', '--no-sandbox'],
});
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  recordVideo: { dir: 'artifacts/v0.9.3/videos', size: { width: 390, height: 844 } },
});
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error' && !m.text().includes('404')) errors.push(m.text());
});
const shot = async (name) => {
  await page.screenshot({ path: 'artifacts/v0.9.3/screenshots/' + name + '.png' });
  console.log(name, await page.evaluate(() => window.enime));
};
await page.goto('http://localhost:5173/');
await page.waitForFunction(
  () => !document.querySelector('#start').disabled,
  {},
  { timeout: 90000 },
);
await page.click('#kai');
await page.waitForTimeout(1000);
await shot('kai-selection');
await page.click('#nova');
await page.waitForTimeout(1000);
await shot('nova-selection');
await page.click('#start');
await page.click('#skip-intro');
await page.waitForFunction(() => window.enime?.time > 0);
await shot('start');
await page.keyboard.press('F10');
await page.waitForTimeout(500);
await shot('overview');
await page.keyboard.press('F10');
await page.waitForFunction(() => window.enime?.time > 5, {}, { timeout: 180000 });
await shot('first-choice');
await page.keyboard.down('ArrowLeft');
await page.waitForTimeout(2000);
await page.keyboard.up('ArrowLeft');
await page.waitForFunction(
  () => window.enime?.time >= 15 || window.enime?.hp <= 0,
  {},
  { timeout: 180000 },
);
await shot('combat');
await page.waitForTimeout(60000);
await shot('later-combat');
fs.writeFileSync(
  'artifacts/v0.9.3/browser-results.json',
  JSON.stringify({ metrics: await page.evaluate(() => window.enime), errors }, null, 2),
);
await page.close();
await browser.close();
if (errors.length) {
  console.error(errors);
  process.exitCode = 1;
}
