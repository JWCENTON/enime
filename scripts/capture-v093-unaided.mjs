import { chromium } from '@playwright/test';
import fs from 'node:fs';
const hardware = process.argv.includes('--hardware');
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=' + (hardware ? 'd3d11' : 'swiftshader'), '--enable-webgl', '--no-sandbox'],
});
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  recordVideo: {
    dir: 'artifacts/v0.9.3/videos/' + (hardware ? 'hardware' : 'unaided'),
    size: { width: 390, height: 844 },
  },
});
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto('http://localhost:5173/' + (hardware ? '' : '?captureRate=12'));
await page.waitForFunction(
  () => !document.querySelector('#start').disabled,
  {},
  { timeout: 90000 },
);
await page.click('#kai');
await page.waitForTimeout(500);
await page.screenshot({ path: 'artifacts/v0.9.3/screenshots/final-kai-selection.png' });
await page.click('#nova');
await page.waitForTimeout(500);
await page.screenshot({ path: 'artifacts/v0.9.3/screenshots/final-nova-selection.png' });
await page.click('#start');
await page.click('#skip-intro');
async function move(delta) {
  await page.mouse.move(195, 600);
  await page.mouse.down();
  await page.mouse.move(195 + delta, 600);
  await page.mouse.up();
}
await move(-110);
let last = 0;
for (const mark of [2, 5, 10, 20, 60, 90, 110, 150, 180, 200, 230, 263]) {
  await page.waitForFunction((t) => window.enime?.time >= t || window.enime?.hp <= 0, mark, {
    timeout: 300000,
  });
  const m = await page.evaluate(() => window.enime);
  console.log(mark, m);
  await page.screenshot({
    path: 'artifacts/v0.9.3/screenshots/' + (hardware ? 'hardware-' : 'unaided-') + mark + '.png',
  });
  if (m.hp <= 0) break;
  if (mark === 20) await move(110);
  if (mark === 90) await move(110);
  if (mark === 110) await move(-110);
  if (mark === 180) await move(-110);
  if (mark === 200) await move(110);
  last = mark;
}
const metrics = await page.evaluate(() => window.enime);
const completed = await page.locator('#complete').isVisible();
fs.writeFileSync(
  'artifacts/v0.9.3/' + (hardware ? 'hardware' : 'unaided') + '-results.json',
  JSON.stringify(
    { metrics, errors, completed, captureRate: hardware ? 1 : 12, invulnerability: false, last },
    null,
    2,
  ),
);
await page.close();
await browser.close();
if (errors.length) process.exitCode = 1;
