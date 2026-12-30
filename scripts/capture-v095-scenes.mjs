import { chromium } from '@playwright/test';
import fs from 'node:fs';
const root = 'artifacts/v0.9.5';
fs.mkdirSync(root + '/screenshots', { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  recordVideo: { dir: root + '/videos/scenarios', size: { width: 390, height: 844 } },
});
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto('http://localhost:5173');
await page.waitForFunction(
  () => !document.querySelector('#start').disabled,
  {},
  { timeout: 90000 },
);
for (const [kind, value, name, wait] of [
  ['turn', null, 'curved-projectiles', 2000],
  ['route', 365, 'former-cave-bypass', 2500],
  ['route', 595, 'podzamcze-endpoint', 2000],
  ['reward', 'armor', 'armor-acquisition', 5500],
  ['reward', 'double', 'weapon-acquisition', 5500],
  ['boss', 5, 'watcher', 7000],
  ['boss', 10, 'relay', 7000],
  ['boss', 15, 'gatekeeper', 7000],
  ['mixed', null, 'mixed-enemies', 12000],
  ['finish', null, 'sector-completion', 1200],
]) {
  await page.evaluate(([k, v]) => window.enimeTestScenario(k, v), [kind, value]);
  if (kind === 'turn') await page.keyboard.press('F3');
  await page.waitForTimeout(wait);
  await page.screenshot({ path: `${root}/screenshots/${name}.png` });
  if (kind === 'turn') await page.keyboard.press('F3');
  if (kind === 'finish' && (await page.locator('#complete').isVisible())) {
    await page.click('#next');
    await page.waitForFunction(() => window.enime?.level === 2);
    await page.screenshot({ path: `${root}/screenshots/sector-transition.png` });
    await page.waitForTimeout(1000);
  }
}
await page.close();
await browser.close();
if (errors.length) {
  console.error(errors);
  process.exitCode = 1;
}
