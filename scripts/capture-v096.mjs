import { chromium } from '@playwright/test';
import fs from 'node:fs';
const strategy = process.env.ENIME_CAPTURE_STRATEGY ?? 'advanced';
const runTag = process.env.ENIME_CAPTURE_TAG ?? 'retry';
fs.mkdirSync('artifacts/v0.9.6/screenshots', { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11', '--enable-webgl', '--no-sandbox'],
});
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  recordVideo: {
    dir: 'artifacts/v0.9.6/videos/complete-sector-' + strategy + '-' + runTag,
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

let nextSample = 0;
for (let t = 0.1; t <= 360; t += 0.1) {
  await page.waitForFunction(
    (s) =>
      window.enime?.time >= s ||
      window.enime?.hp <= 0 ||
      !document.querySelector('#complete').hidden,
    t,
    { timeout: 180000 },
  );
  const m = await page.evaluate(() => window.enime);
  t = Math.max(t, m.time);
  if (m.time >= nextSample || m.hp <= 0 || (await page.locator('#complete').isVisible())) {
    nextSample = m.time + 10;
    samples.push(m);
    console.log(t, m.hp, m.weapon, m.distance);
    await page.screenshot({
      path:
        'artifacts/v0.9.6/screenshots/' +
        runTag +
        '-' +
        strategy +
        '-sector-' +
        Math.floor(m.time) +
        '.png',
    });
  }
  if (m.hp <= 0 || (await page.locator('#complete').isVisible())) break;
  const state = await page.evaluate(() => window.enimeSnapshot());
  const forward = state.forward,
    position = m.worldPosition;
  const enemies = state.threats
    .map((t) => ({
      t,
      side: (t.x - position.x) * -forward.z + (t.z - position.z) * forward.x,
      ahead: (t.x - position.x) * forward.x + (t.z - position.z) * forward.z,
    }))
    .filter((t) => t.ahead > 2 && t.ahead < 40 && Math.abs(t.side + state.lane) < 3.7);
  const boss = enemies.find((t) => t.t.bossPart);
  const danger = enemies.find((t) => t.t.state === 'INTERCEPT' && t.ahead < 9);
  const choices = state.barriers.filter(
    (b) => b.distanceMeters - m.distance < 25 && b.distanceMeters >= m.distance - 1,
  );
  const weaponRewards = [
    'rate',
    'damage',
    'double',
    'triple',
    'pierce',
    'explosive',
    'electricity',
  ];
  const choice =
    choices.find((b) =>
      strategy === 'defensive'
        ? !weaponRewards.includes(b.reward)
        : weaponRewards.includes(b.reward),
    ) ?? choices[0];
  if (boss) await moveTo(Math.max(-3.2, Math.min(3.2, state.lane + boss.side)));
  else if (choice) await moveTo(choice.lane);
  else if (danger) await moveTo(danger.side + state.lane > 0 ? -3 : 3);
  else {
    const target = enemies.sort((a, b) => a.ahead - b.ahead)[0];
    await moveTo(
      target ? Math.max(-3.2, Math.min(3.2, state.lane + target.side)) : Math.sin(t * 0.9) * 2,
    );
  }
}
const metrics = await page.evaluate(() => window.enime),
  completed = await page.locator('#complete').isVisible();
fs.writeFileSync(
  'artifacts/v0.9.6/gameplay-results-' + strategy + '-' + runTag + '.json',
  JSON.stringify(
    { metrics, errors, completed, captureRate: 1, invulnerability: false, samples },
    null,
    2,
  ),
);
if (completed) {
  await page.click('#next');
  await page.waitForFunction(() => window.enime?.level === 2);
  await page.screenshot({ path: 'artifacts/v0.9.6/screenshots/sector-2-transition.png' });
  await page.waitForTimeout(3000);
}
await page.close();
await browser.close();
if (errors.length) process.exitCode = 1;
