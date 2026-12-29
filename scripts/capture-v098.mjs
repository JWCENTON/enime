import { chromium } from '@playwright/test';
import fs from 'node:fs';
const dir = 'artifacts/v0.9.8/screenshots';
fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.log('ERROR', e.message));
await page.goto('http://localhost:5173');
await page.waitForFunction(
  () => !document.querySelector('#start').disabled,
  {},
  { timeout: 90000 },
);
await page.screenshot({ path: dir + '/kai-menu.png' });
await page.click('#nova');
await page.keyboard.press('ArrowRight');
await page.screenshot({ path: dir + '/nova-menu.png' });
await page.click('#menu-map');
await page.screenshot({ path: dir + '/polska.png' });
await page.click('.campaign-action');
await page.screenshot({ path: dir + '/krakow.png' });
await page.click('#close-map');
for (const d of [0, 50, 100, 150, 185, 225, 400, 480]) {
  await page.evaluate((d) => window.enimeTestScenario('route-hold', d), d);
  await page.waitForTimeout(200);
  await page.screenshot({ path: dir + '/route-' + d + '.png' });
}
await browser.close();
