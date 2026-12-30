import { chromium } from '@playwright/test';
import fs from 'node:fs';
const root = 'artifacts/v0.9.6';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
const scenarios = [
  ['dragon-turn', 'route', 240, 28000],
  ['guardian', 'finish', undefined, 18000],
  ['watcher', 'boss-equipped', 5, 18000],
  ['relay', 'boss-equipped', 10, 18000],
  ['gatekeeper', 'boss-equipped', 15, 18000],
  ['armor', 'reward', 'armor', 12000],
  ['dual', 'reward', 'double', 12000],
];
const reports = [];
try {
  for (const [name, kind, value, duration] of scenarios) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      recordVideo: { dir: `${root}/videos/${name}`, size: { width: 390, height: 844 } },
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('http://localhost:5173');
    await page.waitForFunction(
      () => !document.querySelector('#start').disabled,
      {},
      { timeout: 90000 },
    );
    await page.evaluate(([k, v]) => window.enimeTestScenario(k, v), [kind, value]);
    let lane = 0;
    const start = Date.now();
    let nextCapture = 0;
    while (Date.now() - start < duration) {
      const state = await page.evaluate(() => ({ m: window.enime, s: window.enimeSnapshot() }));
      if (Date.now() - start >= nextCapture) {
        await page.screenshot({
          path: `${root}/screenshots/${name}-${Math.floor(nextCapture / 1000)}.png`,
        });
        nextCapture += 5000;
      }
      if ((await page.locator('#complete').isVisible()) || state.m.hp <= 0) break;
      const target = state.s.threats.find((t) => t.bossPart);
      if (target) {
        const p = state.m.worldPosition,
          f = state.s.forward;
        const relative = (target.x - p.x) * -f.z + (target.z - p.z) * f.x;
        const desired = Math.max(-3.2, Math.min(3.2, lane + relative));
        const delta = Math.max(-140, Math.min(140, (desired - lane) / 0.022));
        if (Math.abs(delta) > 3) {
          await page.mouse.move(195, 600);
          await page.mouse.down();
          await page.mouse.move(195 + delta, 600);
          await page.mouse.up();
          lane += delta * 0.022;
        }
      }
      await page.waitForTimeout(300);
    }
    const completed = await page.locator('#complete').isVisible();
    reports.push({ name, completed, errors, metrics: await page.evaluate(() => window.enime) });
    if (completed && name === 'guardian') {
      await page.click('#next');
      await page.waitForFunction(() => window.enime.level === 2, {}, { timeout: 30000 });
      await page.screenshot({ path: `${root}/screenshots/sector-2-transition.png` });
    }
    await page.close();
    console.log(name, completed, errors);
  }
} finally {
  await browser.close();
  fs.writeFileSync(`${root}/scenario-results.json`, JSON.stringify(reports, null, 2));
}
