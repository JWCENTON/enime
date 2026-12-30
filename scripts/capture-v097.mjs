import { chromium } from '@playwright/test';
import fs from 'node:fs';
const folder = 'artifacts/v0.9.7/screenshots';
fs.mkdirSync(folder, { recursive: true });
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
await page.waitForTimeout(500);
await page.screenshot({ path: folder + '/kai-menu.png' });
await page.click('#nova');
await page.waitForTimeout(500);
await page.screenshot({ path: folder + '/nova-menu.png' });
await page.click('#start');
await page.click('#skip-intro');
await page.waitForTimeout(4500);
await page.screenshot({ path: folder + '/stage1-start.png' });
for (const distance of [40, 100, 152, 225, 250, 350, 480]) {
  await page.evaluate((d) => window.enimeTestScenario('route', d), distance);
  await page.waitForTimeout(1000);
  await page.screenshot({ path: folder + '/wawel-' + distance + '.png' });
}
await page.evaluate(() => window.enimeBenchmark(12, 'scout'));
await page.waitForTimeout(850);
await page.screenshot({ path: folder + '/iskra-swarm.png' });
await page.evaluate(() => window.enimeTestScenario('reward', 'boost-double'));
await page.waitForTimeout(1700);
await page.screenshot({ path: folder + '/reward-double.png' });
await browser.close();
