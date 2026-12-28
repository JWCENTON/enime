import { chromium } from '@playwright/test';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-webgl', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
await page.goto('http://localhost:5173/');
await page.waitForFunction(
  () => !document.querySelector('#start').disabled,
  {},
  { timeout: 90000 },
);
await page.click('#nova');
await page.click('#start');
await page.click('#skip-intro');
for (let i = 1; i <= 15; i++) {
  if (i > 1) await page.keyboard.press('F8');
  await page.waitForFunction((n) => window.enime?.level === n, i);
  await page.screenshot({
    path: 'artifacts/v0.9.0/screenshots/sector-' + String(i).padStart(2, '0') + '.png',
  });
  console.log(i, await page.evaluate(() => window.enime));
}
await page.click('#map');
await page.screenshot({ path: 'artifacts/v0.9.0/screenshots/map.png' });
await browser.close();
