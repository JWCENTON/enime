import { chromium } from '@playwright/test';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-webgl', '--no-sandbox'],
});
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  recordVideo: { dir: 'artifacts/v0.8.5/videos', size: { width: 390, height: 844 } },
});
page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
await page.goto('http://localhost:5173/');
await page.waitForFunction(
  () => !document.querySelector('#start').disabled,
  {},
  { timeout: 60000 },
);
await page.click('#nova');
await page.click('#start');
await page.click('#skip-intro');
await page.waitForFunction(() => window.enime?.time > 0);
await page.screenshot({ path: 'artifacts/v0.8.5/screenshots/start-nova.png' });
console.log(await page.evaluate(() => window.enime));
await page.keyboard.down('ArrowLeft');
await page.waitForTimeout(500);
await page.keyboard.up('ArrowLeft');
await page.waitForFunction(
  () => window.enime?.time >= 5 || window.enime?.hp <= 0,
  {},
  { timeout: 90000 },
);
await page.screenshot({ path: 'artifacts/v0.8.5/screenshots/first-choice.png' });
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(1000);
await page.keyboard.up('ArrowRight');
await page.waitForFunction(
  () => window.enime?.time >= 15 || window.enime?.hp <= 0,
  {},
  { timeout: 120000 },
);
await page.screenshot({ path: 'artifacts/v0.8.5/screenshots/second-choice.png' });
console.log(await page.evaluate(() => window.enime));
await page.waitForFunction(
  () => window.enime?.time >= 60 || window.enime?.hp <= 0,
  {},
  { timeout: 240000 },
);
await page.screenshot({ path: 'artifacts/v0.8.5/screenshots/sector-end.png' });
console.log(await page.evaluate(() => window.enime));
await page.close();
await browser.close();
