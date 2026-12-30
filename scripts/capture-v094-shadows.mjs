import { chromium } from '@playwright/test';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11', '--enable-webgl', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.goto('http://localhost:5173/');
await page.waitForFunction(
  () => !document.querySelector('#start').disabled,
  {},
  { timeout: 90000 },
);
await page.click('#nova');
for (const distance of [60, 350, 399]) {
  await page.evaluate((d) => window.enimeTerrainScenario(d), distance);
  await page.waitForFunction((d) => window.enime?.distance === d, distance);
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'artifacts/v0.9.4/screenshots/shadow-' + distance + '.png' });
}
await browser.close();
