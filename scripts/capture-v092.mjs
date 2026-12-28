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
await page.waitForTimeout(500);
await page.screenshot({ path: 'artifacts/v0.9.2/screenshots/nova-selection.png' });
await page.click('#start');
await page.click('#skip-intro');
await page.waitForFunction(() => window.enime?.time > 0);
await page.screenshot({ path: 'artifacts/v0.9.2/screenshots/start.png' });
console.log(await page.evaluate(() => window.enime));
await page.keyboard.press('F10');
await page.waitForTimeout(400);
await page.screenshot({ path: 'artifacts/v0.9.2/screenshots/overview.png' });
await page.keyboard.press('F10');
await page.keyboard.down('ArrowLeft');
await page.waitForTimeout(500);
await page.keyboard.up('ArrowLeft');
await page.waitForFunction(() => window.enime?.time > 8, {}, { timeout: 120000 });
await page.screenshot({ path: 'artifacts/v0.9.2/screenshots/combat.png' });
console.log(await page.evaluate(() => window.enime));
await browser.close();
