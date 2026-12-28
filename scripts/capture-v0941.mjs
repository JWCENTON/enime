import { chromium } from '@playwright/test';
import fs from 'node:fs';
const strategy = process.env.ENIME_CAPTURE_STRATEGY ?? 'balanced';
fs.mkdirSync('artifacts/v0.9.4.1/screenshots', { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11', '--enable-webgl', '--no-sandbox'],
});
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  recordVideo: {
    dir: 'artifacts/v0.9.4.1/videos/complete-sector-' + strategy,
    size: { width: 390, height: 844 },
  },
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
let targetX = 0;
async function moveTo(x) {
  let delta = (x - targetX) / 0.022;
  while (Math.abs(delta) > 1) {
    const step = Math.sign(delta) * Math.min(150, Math.abs(delta));
    await page.mouse.move(195, 600);
    await page.mouse.down();
    await page.mouse.move(195 + step, 600);
    await page.mouse.up();
    delta -= step;
  }
  targetX = x;
}
await moveTo(2.4);
const samples = [];
let lastDistance = 0;
for (let t = 0.5; t <= 330; t += 0.5) {
  await page.waitForFunction(
    (s) =>
      window.enime?.time >= s ||
      window.enime?.hp <= 0 ||
      !document.querySelector('#complete').hidden,
    t,
    { timeout: 180000 },
  );
  const m = await page.evaluate(() => window.enime);
  if (t % 10 === 0 || m.hp <= 0 || m.distance >= m.routeLength) {
    samples.push(m);
    console.log(t, m.hp, m.weapon, m.distance);
    await page.screenshot({
      path: 'artifacts/v0.9.4.1/screenshots/' + strategy + '-sector-' + t + '.png',
    });
  }
  if (m.hp <= 0 || m.distance >= m.routeLength) break;
  const choice = t < 14 || (t >= 92 && t < 105) || (t >= 183 && t < 195);
  if (m.distance - lastDistance < 0.5) await moveTo(0);
  else if (choice) await moveTo(strategy === `defensive` && t >= 92 && t < 105 ? -2.4 : 2.4);
  else await moveTo(Math.sin(t * 0.9) * 2.5);
  lastDistance = m.distance;
}
const metrics = await page.evaluate(() => window.enime),
  completed = await page.locator('#complete').isVisible();
fs.writeFileSync(
  'artifacts/v0.9.4.1/gameplay-results-' + strategy + '.json',
  JSON.stringify(
    { metrics, errors, completed, captureRate: 1, invulnerability: false, samples },
    null,
    2,
  ),
);
if (completed) {
  await page.click('#next');
  await page.waitForFunction(() => window.enime?.level === 2);
  await page.screenshot({ path: 'artifacts/v0.9.4.1/screenshots/sector-2-transition.png' });
  await page.waitForTimeout(3000);
}
await page.close();
await browser.close();
if (errors.length) process.exitCode = 1;
