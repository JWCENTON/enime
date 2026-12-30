import { chromium } from '@playwright/test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const dir = 'artifacts/v0.9.8.5/production';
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
const base = 'http://127.0.0.1:4173';
const checkpoint = JSON.parse(
  fs.readFileSync('docs/evidence/v0.9.8.4/real-campaign-replay.json', 'utf8'),
).checkpoint;
const screenshots = async (name) => page.screenshot({ path: `${dir}/${name}.png` });
try {
  await page.goto(base);
  await page.click('#start');
  await page.locator('#sector-intro').waitFor();
  await page.waitForFunction(() => document.querySelector('#intro-art').naturalWidth > 0);
  await screenshots('new-intro');
  await page.locator('#sector-intro').waitFor({ state: 'hidden', timeout: 60000 });
  await screenshots('new-first-frame');
  await page.waitForFunction(() =>
    /DYSTANS [1-9]/.test(document.querySelector('#distance-label').textContent),
  );
  await screenshots('new-playing');
  await page.evaluate(
    (checkpoint) => localStorage.setItem('enime-mech-v1', checkpoint),
    checkpoint,
  );
  await page.reload();
  await page.click('#menu-map');
  await page.click('.campaign-action');
  await page.locator('.campaign-pin.done').first().click();
  await page.click('.campaign-action');
  await page.locator('#sector-intro').waitFor();
  await screenshots('replay-intro');
  await page.click('#skip-intro');
  await page.locator('#sector-intro').waitFor({ state: 'hidden', timeout: 60000 });
  await screenshots('replay-first-frame');
  await page.click('#pause');
  await page.click('#pause-map');
  await page.click('.campaign-action');
  await screenshots('replay-map');
  await page.click('.campaign-action');
  await page.waitForFunction(() =>
    document.querySelector('#level').textContent.includes('SEKTOR 2'),
  );
  await screenshots('returned-campaign');
  assert.equal(await page.evaluate(() => localStorage.getItem('enime-mech-v1')), checkpoint);
  console.log(
    'Production intro natural end, replay skip, campaign return and checkpoint verified.',
  );
} finally {
  const video = page.video();
  await context.close();
  await video.saveAs(dir + '/intro-and-replay.webm');
  await browser.close();
}
