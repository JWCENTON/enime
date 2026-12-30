import { chromium } from '@playwright/test';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11', '--enable-webgl', '--no-sandbox'],
});
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  recordVideo: { dir: 'artifacts/v0.9.4/videos/curved-section', size: { width: 390, height: 844 } },
});
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto('http://localhost:5173/');
await page.waitForFunction(
  () => !document.querySelector('#start').disabled,
  {},
  { timeout: 90000 },
);
await page.click('#nova');
await page.click('#start');
await page.click('#skip-intro');
await page.waitForFunction(() => window.enime?.distance >= 28);
await page.keyboard.press('F3');
await page.screenshot({ path: 'artifacts/v0.9.4/screenshots/before-turn.png' });
await page.waitForFunction(() => window.enime?.distance >= 34);
await page.screenshot({ path: 'artifacts/v0.9.4/screenshots/after-turn.png' });
await page.keyboard.press('F3');
await page.keyboard.press('F6');
await page.waitForFunction(() => window.enime?.distance >= 48);
await page.screenshot({ path: 'artifacts/v0.9.4/screenshots/heavy-approach.png' });
await page.waitForTimeout(6000);
await page.close();
await browser.close();
if (errors.length) {
  console.error(errors);
  process.exitCode = 1;
}
