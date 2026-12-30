import { chromium } from '@playwright/test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const dir = 'artifacts/v0.9.8.4/videos';
fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  recordVideo: { dir, size: { width: 390, height: 844 } },
});
const page = await context.newPage();
const samples = [];
try {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => typeof window.enimeTestScenario === 'function');
  await page.evaluate(() => window.enimeTestScenario('finish'));
  await page.locator('#complete').waitFor({ timeout: 90000 });
  await page.click('#next');
  await page.waitForFunction(() => window.enime?.level === 2);
  const checkpoint = await page.evaluate(() => localStorage.getItem('enime-mech-v1'));
  await page.click('#pause');
  await page.click('#pause-map');
  for (let replay = 0; replay < 3; replay++) {
    await page.click('.campaign-action');
    await page.locator('.campaign-pin.done').first().click();
    await page.click('.campaign-action');
    await page.waitForFunction(() => window.enime?.level === 1);
    await page.waitForTimeout(1200);
    await page.click('#pause');
    await page.click('#exit-game');
    await page.locator('#campaign-map').waitFor();
    const sample = await page.evaluate(() => ({
      checkpoint: localStorage.getItem('enime-mech-v1'),
      heap: performance.memory?.usedJSHeapSize,
      geometries: window.enime?.geometries,
      textures: window.enime?.textures,
    }));
    assert.equal(sample.checkpoint, checkpoint);
    samples.push(sample);
  }
  await page.reload();
  await page.click('#continue');
  await page.waitForFunction(() => window.enime?.level === 2);
  await page.waitForTimeout(1000);
  fs.writeFileSync(dir + '/replay-three-returns.json', JSON.stringify(samples, null, 2));
  console.log(samples.map(({ checkpoint, ...sample }) => sample));
} finally {
  const video = page.video();
  await context.close();
  await video?.saveAs(dir + '/replay-three-returns.webm');
  await browser.close();
}
