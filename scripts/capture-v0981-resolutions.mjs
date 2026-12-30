import { chromium } from '@playwright/test';
import fs from 'node:fs';
const dir = 'artifacts/v0.9.8.1/screenshots';
fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
try {
  for (const [width, height] of [
    [390, 844],
    [430, 932],
    [1920, 1080],
  ]) {
    for (const pilot of ['kai', 'nova']) {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
      await page.goto('http://localhost:5173');
      await page.waitForFunction(() => !document.querySelector('#start').disabled);
      await page.click('#' + pilot);
      await page.waitForFunction(() => document.querySelector('.pilot-frame')?.naturalWidth > 0);
      await page.screenshot({ path: `${dir}/${pilot}-${width}x${height}-menu.png` });
      await page.click('#start');
      await page.click('#skip-intro');
      await page.waitForFunction(() => window.enime?.distance > 1);
      await page.screenshot({ path: `${dir}/${pilot}-${width}x${height}-game.png` });
      console.log(
        pilot,
        width,
        height,
        await page.evaluate(() => ({
          hp: window.enime.hp,
          lives: window.enime.lives,
          occupancy: window.enime.occupancy,
        })),
      );
      await page.close();
    }
  }
} finally {
  await browser.close();
}
