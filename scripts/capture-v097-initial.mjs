import { chromium } from '@playwright/test';
import fs from 'node:fs';
const out = 'artifacts/v0.9.7/screenshots';
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.log(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text());
});
await page.goto('http://localhost:5173');
await page.waitForFunction(
  () => !document.querySelector('#start').disabled,
  {},
  { timeout: 90000 },
);
await page.waitForTimeout(1200);
await page.screenshot({ path: out + '/iteration1-kai.png' });
await page.click('#nova');
await page.waitForTimeout(800);
await page.screenshot({ path: out + '/iteration1-nova.png' });
await page.click('#start');
await page.click('#skip-intro');
await page.waitForTimeout(1500);
await page.screenshot({ path: out + '/iteration1-game.png' });
console.log(await page.evaluate(() => window.enime));
await browser.close();
