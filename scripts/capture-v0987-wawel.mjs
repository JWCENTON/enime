import { chromium } from '@playwright/test';
import fs from 'node:fs';

const root = 'artifacts/v0.9.8.7/visual';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
try {
  for (const [width, height] of [
    [390, 844],
    [430, 932],
  ]) {
    for (const mode of ['normal', 'without-plinth', 'normals']) {
      const directory = `${root}/${width}/${mode}`;
      fs.mkdirSync(directory, { recursive: true });
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(`http://localhost:5173/?masonryInspection=${mode}`);
      await page.waitForFunction(() => typeof window.enimeTestScenario === 'function');
      for (const distance of mode === 'normal'
        ? [66, 85, 100, 120, 142, 185, 240, 248, 251]
        : [85, 100, 120]) {
        await page.evaluate((d) => window.enimeTestScenario('route-hold', d), distance);
        await page.waitForFunction((d) => Math.abs(window.enime?.distance - d) < 0.1, distance);
        await page.waitForTimeout(300);
        await page.screenshot({ path: `${directory}/route-${distance}.png` });
      }
      if (mode === 'normal') {
        await page.evaluate(() => window.enimeTestScenario('guardian'));
        await page.locator('#boss-hud').waitFor({ state: 'visible' });
        await page.waitForFunction(() => window.enime?.guardianHp > 0);
        await page.screenshot({ path: `${directory}/guardian.png` });
      }
      fs.writeFileSync(`${directory}/errors.json`, JSON.stringify(errors));
      await page.close();
    }
  }
} finally {
  await browser.close();
}
