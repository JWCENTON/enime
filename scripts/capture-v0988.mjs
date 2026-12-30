import { chromium } from '@playwright/test';
import fs from 'node:fs';

const version = process.env.ENIME_CAPTURE_PHASE ?? 'after';
const root = `artifacts/v0.9.8.8/${version}`;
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
    const dir = `${root}/${width}`;
    fs.mkdirSync(dir, { recursive: true });
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('http://localhost:5173');
    await page.waitForFunction(() => typeof window.enimeTestScenario === 'function');
    for (const [distance, lane] of [
      [8, 0],
      [32, 0],
      [98, 3],
      [112, 3],
      [125, 3],
      [138, 3],
      [185, 0],
      [240, -3],
      [248, 3],
      [251, 3],
    ]) {
      await page.evaluate(
        ([d, l]) => window.enimeTestScenario('route-hold', `${d}:${l}`),
        [distance, lane],
      );
      await page.waitForFunction((d) => Math.abs(window.enime?.distance - d) < 0.1, distance);
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${dir}/route-${distance}-${lane}.png` });
    }
    await page.evaluate(() => window.enimeTestScenario('guardian'));
    await page.waitForFunction(() => window.enime?.guardianHp > 0);
    const start = await page.evaluate(() => window.enime.time);
    for (const t of [0, 1, 2, 3]) {
      await page.waitForFunction((t) => window.enime.time >= t, start + t);
      await page.screenshot({ path: `${dir}/guardian-${t}.png` });
    }
    fs.writeFileSync(`${dir}/errors.json`, JSON.stringify(errors));
    await page.close();
  }
} finally {
  await browser.close();
}
