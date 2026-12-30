import { chromium } from '@playwright/test';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--enable-webgl', '--use-angle=swiftshader', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
await page.goto('http://localhost:5173/');
await page.waitForFunction(() => window.enime);
const capture = async (tag) => {
  await page.screenshot({ path: 'artifacts/screenshots/v0.5/' + tag + '.png' });
  console.log(tag, await page.evaluate(() => window.enime));
};
await capture('start');
await page.waitForFunction(() => window.enime.time >= 3);
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(1000);
await page.keyboard.up('ArrowRight');
await page.waitForFunction(() => window.enime.time >= 10);
await capture('10s');
await page.keyboard.down('ArrowLeft');
await page.waitForTimeout(1800);
await page.keyboard.up('ArrowLeft');
await page.waitForFunction(() => window.enime.time >= 20);
await capture('20s');
await page.waitForFunction(() => window.enime.time >= 30 || window.enime.ended);
await capture('30s');
await page.waitForFunction(
  () => window.enime.time >= 60 || window.enime.ended,
  {},
  { timeout: 180000 },
);
await capture('60s');
await browser.close();
