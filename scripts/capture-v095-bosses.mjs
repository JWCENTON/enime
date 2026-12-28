import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
const root = 'artifacts/v0.9.5';
mkdirSync(root + '/screenshots', { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
const results = [];
try {
  for (const level of [5, 10, 15]) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      recordVideo: { dir: `${root}/videos/boss-${level}`, size: { width: 390, height: 844 } },
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('http://localhost:5173');
    await page.waitForFunction(
      () => !document.querySelector('#start').disabled,
      {},
      { timeout: 90000 },
    );
    await page.evaluate((n) => window.enimeTestScenario('boss-equipped', n), level);
    let lane = 0,
      priorParts = 0;
    const start = Date.now();
    while (Date.now() - start < 55000) {
      const state = await page.evaluate(() => ({ m: window.enime, s: window.enimeSnapshot() }));
      const parts = state.s.threats.filter((t) => t.bossPart);
      if (parts.length !== priorParts) {
        await page.screenshot({
          path: `${root}/screenshots/boss-${level}-parts-${parts.length}-${Math.round(state.m.time)}.png`,
        });
        priorParts = parts.length;
      }
      if (state.m.hp <= 0 || (await page.locator('#complete').isVisible())) break;
      if (parts.length) {
        const target = parts[0],
          p = state.m.worldPosition,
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
    await page.screenshot({ path: `${root}/screenshots/boss-${level}-result.png` });
    const result = {
      level,
      metrics: await page.evaluate(() => window.enime),
      completed: await page.locator('#complete').isVisible(),
      errors,
      scenario: 'explicit equipped checkpoint, no invulnerability',
      elapsedMs: Date.now() - start,
    };
    results.push(result);
    console.log(level, result.completed, result.metrics.hp);
    await page.close();
  }
} finally {
  await browser.close();
  writeFileSync(root + '/boss-capture-results.json', JSON.stringify(results, null, 2));
}
