import { chromium } from '@playwright/test';
import fs from 'node:fs';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
try {
  for (const [phase, port] of [
    ['before', 5174],
    ['after', 5173],
  ]) {
    for (const [width, height] of [
      [390, 844],
      [430, 932],
    ]) {
      for (const lane of phase === 'after' && width === 390
        ? ['left', 'center', 'right', 'switch']
        : ['center']) {
        const dir = `artifacts/v0.9.8.8/event-lanes/${phase}/${width}/${lane}`;
        fs.mkdirSync(dir, { recursive: true });
        const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
        await page.addInitScript(() => localStorage.setItem('enime-reward-tutorial-v1', 'yes'));
        await page.goto(`http://localhost:${port}`);
        await page.waitForFunction(() => typeof window.enimeTestScenario === 'function');
        await page.evaluate(() => window.enimeTestScenario('reward-dragon'));
        if (lane !== 'center') {
          const key = lane === 'right' ? 'ArrowRight' : 'ArrowLeft';
          await page.keyboard.down(key);
          await page.waitForTimeout(700);
          await page.keyboard.up(key);
        }
        const samples = [];
        for (const distance of [184, 190.5, 193.5, 195.5, 197.5, 199.5, 202.5]) {
          await page.waitForFunction((d) => window.enime?.distance >= d, distance, {
            timeout: 90000,
          });
          await page.screenshot({ path: `${dir}/${distance}.png` });
          samples.push(
            await page.evaluate(() => ({
              distance: window.enime.distance,
              lane: window.enimeSnapshot().lane,
              events: window.enime.environmentEvents,
              threats: window.enimeSnapshot().threats.map((t) => ({
                hp: t.hp,
                environmentFlight: t.environmentFlight,
                resolution: t.resolution,
              })),
            })),
          );
          if (lane === 'switch' && distance === 190.5) {
            await page.keyboard.down('ArrowRight');
            await page.waitForTimeout(1200);
            await page.keyboard.up('ArrowRight');
          }
        }
        fs.writeFileSync(`${dir}/samples.json`, JSON.stringify(samples, null, 2));
        console.log(phase, width, lane, samples.at(-1));
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}
