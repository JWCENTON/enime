import { chromium } from '@playwright/test';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--enable-webgl', '--use-angle=swiftshader', '--no-sandbox'],
});
for (const [width, height] of [
  [390, 844],
  [360, 800],
  [430, 932],
  [1920, 1080],
]) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  await page.goto('http://localhost:5173/');
  await page.waitForFunction(() => window.enime);
  const capture = async (tag) => {
    await page.screenshot({ path: 'artifacts/screenshots/v0.2/' + width + '-' + tag + '.png' });
    console.log(width, tag, await page.evaluate(() => window.enime));
  };
  await capture('start');
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(1700);
  await page.keyboard.up('ArrowLeft');
  await capture('left');
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(2400);
  await page.keyboard.up('ArrowRight');
  await capture('right');
  if (width === 390) {
    await page.keyboard.down('ArrowLeft');
    await page.waitForTimeout(500);
    await page.keyboard.up('ArrowLeft');
    await page.waitForFunction(() => window.enime.time >= 5);
    await capture('5s');
    await page.waitForFunction(() => window.enime.time >= 15 || window.enime.ended);
    await capture('15s');
    await page.waitForFunction(() => window.enime.time >= 30 || window.enime.ended);
    await capture('30s');
    await page.waitForFunction(() => window.enime.ended, {}, { timeout: 90000 });
    await capture('gameover');
  }
  await page.close();
}
await browser.close();
