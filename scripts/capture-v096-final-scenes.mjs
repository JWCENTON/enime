import { chromium } from '@playwright/test';
import fs from 'node:fs';
const root = 'artifacts/v0.9.6/final-scenes';
fs.mkdirSync(`${root}/screenshots`, { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
const reports = [];
async function pageFor(name, width = 390, height = 844) {
  const page = await browser.newPage({
    viewport: { width, height },
    recordVideo: { dir: `${root}/videos/${name}`, size: { width, height } },
  });
  await page.goto('http://localhost:5173');
  await page.waitForFunction(
    () => !document.querySelector('#start').disabled,
    {},
    { timeout: 90000 },
  );
  return page;
}
try {
  for (const [pilot, width, height] of [
    ['kai', 430, 932],
    ['nova', 390, 844],
  ]) {
    const page = await pageFor(pilot, width, height);
    await page.click(`#${pilot}`);
    await page.screenshot({ path: `${root}/screenshots/${pilot}-selection.png` });
    await page.click('#start');
    await page.click('#skip-intro');
    await page.waitForFunction(() => window.enime.distance >= 15, {}, { timeout: 90000 });
    await page.screenshot({ path: `${root}/screenshots/${pilot}-running.png` });
    if (pilot === 'kai') {
      await page.click('#pause');
      await page.screenshot({ path: `${root}/screenshots/pause.png` });
      await page.click('#pause-map');
      await page.screenshot({ path: `${root}/screenshots/map.png` });
      await page.click('#close-map');
      await page.click('#pause-settings');
      await page.screenshot({ path: `${root}/screenshots/settings.png` });
      await page.click('#close-settings');
      page.once('dialog', (d) => d.accept());
      await page.click('#restart-sector');
      await page.waitForFunction(() => window.enime.lives === 2);
      await page.screenshot({ path: `${root}/screenshots/restart.png` });
      await page.click('#pause');
      await page.click('#exit-game');
      await page.screenshot({ path: `${root}/screenshots/return-menu.png` });
    }
    reports.push({ name: pilot, metrics: await page.evaluate(() => window.enime) });
    await page.close();
  }
  for (const level of [5, 10, 15]) {
    const page = await pageFor('boss-' + level);
    await page.evaluate((n) => window.enimeTestScenario('boss-equipped', n), level);
    let lane = 0,
      priorParts = 0;
    const start = Date.now();
    while (Date.now() - start < 60000) {
      const state = await page.evaluate(() => ({ m: window.enime, s: window.enimeSnapshot() }));
      const parts = state.s.threats.filter((t) => t.bossPart);
      if (parts.length !== priorParts) {
        await page.screenshot({
          path: `${root}/screenshots/boss-${level}-parts-${parts.length}-${Math.floor(state.m.time)}.png`,
        });
        priorParts = parts.length;
      }
      if ((await page.locator('#complete').isVisible()) || state.m.hp <= 0) break;
      if (parts.length) {
        const target = parts[0],
          p = state.m.worldPosition,
          f = state.s.forward;
        const relative = (target.x - p.x) * -f.z + (target.z - p.z) * f.x;
        const desired = Math.max(-3.2, Math.min(3.2, state.s.lane + relative));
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
    await page.screenshot({ path: `${root}/screenshots/boss-${level}-result.png` });
    reports.push({
      name: `boss-${level}`,
      completed,
      metrics: await page.evaluate(() => window.enime),
    });
    await page.close();
    console.log(level, completed);
  }
  const page = await pageFor('desktop-lod', 1920, 1080);
  await page.evaluate(() => window.enimeBenchmark(100, 'mixed'));
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('F5');
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${root}/screenshots/lod-${i}.png` });
  }
  await page.close();
} finally {
  await browser.close();
  fs.writeFileSync(`${root}/results.json`, JSON.stringify(reports, null, 2));
}
