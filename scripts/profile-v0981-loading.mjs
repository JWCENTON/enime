import { chromium } from '@playwright/test';
import fs from 'node:fs';
const base = process.env.ENIME_PROFILE_URL ?? 'http://127.0.0.1:4173';
const tag = process.env.ENIME_PROFILE_TAG ?? 'candidate';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
});
const results = [];
try {
  for (const cache of ['cold', 'warm']) {
    const page = await context.newPage();
    await page.goto(base);
    await page.waitForFunction(() => document.querySelector('.pilot-frame')?.naturalWidth > 0);
    const firstImage = await page.evaluate(() => performance.now());
    await page.waitForFunction(() => !document.querySelector('#start').disabled);
    const menuReady = await page.evaluate(() => performance.now());
    const snapshot = () =>
      page.evaluate(() => {
        const entries = performance.getEntriesByType('resource');
        return {
          bytes: entries.reduce((a, e) => a + e.encodedBodySize, 0),
          decoded: entries.reduce((a, e) => a + e.decodedBodySize, 0),
          transfer: entries.reduce((a, e) => a + e.transferSize, 0),
          glbs: entries
            .filter((e) => /\.glb(?:\?|$)/.test(e.name))
            .map((e) => new URL(e.name).pathname),
          heap: performance.memory?.usedJSHeapSize,
        };
      });
    const menu = await snapshot();
    await page.click('#start');
    await page.click('#skip-intro');
    await page.waitForFunction(() =>
      document.querySelector('#distance-label').textContent.match(/DYSTANS [1-9]/),
    );
    const playable = await page.evaluate(() => performance.now());
    results.push({ cache, firstImage, menuReady, playable, menu, mission: await snapshot() });
    await page.close();
  }
} finally {
  await browser.close();
}
fs.mkdirSync('artifacts/v0.9.8.1', { recursive: true });
fs.writeFileSync(`artifacts/v0.9.8.1/loading-${tag}.json`, JSON.stringify(results, null, 2));
console.log(
  results.map(({ cache, firstImage, menuReady, playable, menu, mission }) => ({
    cache,
    firstImage,
    menuReady,
    playable,
    menuBytes: menu.bytes,
    missionBytes: mission.bytes,
    models: mission.glbs.length,
  })),
);
