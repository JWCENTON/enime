import { chromium } from '@playwright/test';
import fs from 'node:fs';
const root = 'artifacts/v0.9.6/owner-review';
fs.mkdirSync(root, { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
try {
  for (const pilot of ['kai', 'nova']) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      recordVideo: { dir: `${root}/${pilot}-movement`, size: { width: 390, height: 844 } },
    });
    await page.goto('http://localhost:5173');
    await page.waitForFunction(
      () => !document.querySelector('#start').disabled,
      {},
      { timeout: 90000 },
    );
    await page.click(`#${pilot}`);
    await page.click('#start');
    await page.click('#skip-intro');
    await page.waitForFunction(() => window.enime.distance > 3);
    for (const key of ['ArrowLeft', 'ArrowRight']) {
      await page.keyboard.down(key);
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${root}/${pilot}-${key}.png` });
      await page.keyboard.up(key);
      await page.waitForTimeout(800);
    }
    await page.screenshot({ path: `${root}/${pilot}-forward.png` });
    await page.close();
  }
} finally {
  await browser.close();
}
