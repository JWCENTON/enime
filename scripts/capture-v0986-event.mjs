import { chromium } from '@playwright/test';
import fs from 'node:fs';

const directory = 'artifacts/v0.9.8.7/event-lanes';
fs.mkdirSync(directory, { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
try {
  for (const lane of ['left', 'center', 'right', 'switch']) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto('http://localhost:5173');
    await page.waitForFunction(() => typeof window.enimeTestScenario === 'function');
    await page.evaluate(() => window.enimeTestScenario('route', 174));
    const key = lane === 'left' || lane === 'switch' ? 'ArrowLeft' : 'ArrowRight';
    if (lane !== 'center') {
      await page.keyboard.down(key);
      await page.waitForTimeout(650);
      await page.keyboard.up(key);
    }
    const samples = [];
    for (const distance of [184, 190.5, 193.5, 195.5, 197.5, 199.5, 202.5]) {
      await page.waitForFunction((d) => window.enime?.distance >= d, distance);
      await page.screenshot({ path: `${directory}/${lane}-${distance}.png` });
      samples.push(
        await page.evaluate(() => ({
          distance: window.enime.distance,
          time: window.enime.time,
          lane: window.enimeSnapshot().lane,
          event: window.enime.environmentEvents,
        })),
      );
      if (lane === 'switch' && distance === 190.5) {
        await page.keyboard.down('ArrowRight');
        await page.waitForTimeout(1200);
        await page.keyboard.up('ArrowRight');
      }
    }
    fs.writeFileSync(`${directory}/${lane}.json`, JSON.stringify(samples, null, 2));
    await page.close();
  }
} finally {
  await browser.close();
}
