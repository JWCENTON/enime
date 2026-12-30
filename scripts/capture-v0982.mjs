import { chromium } from '@playwright/test';
import fs from 'node:fs';
const dir = 'artifacts/v0.9.8.2/screenshots';
fs.mkdirSync(dir, { recursive: true });
const b = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  await p.goto('http://localhost:5173');
  await p.waitForFunction(() => typeof window.enimeTestScenario === 'function');
  await p.screenshot({ path: `${dir}/menu.png` });
  for (const d of [0, 50, 100, 150, 178, 185, 200, 220, 227]) {
    await p.evaluate((d) => window.enimeTestScenario('route-hold', d), d);
    await p.waitForTimeout(300);
    await p.screenshot({ path: `${dir}/route-${d}.png` });
  }
  await p.evaluate(() => window.enimeTestScenario('reward', 'boost-rate'));
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${dir}/capsule.png` });
  await p.evaluate(() => window.enimeTestScenario('guardian'));
  await p.waitForFunction(() => document.querySelector('#boss-name').textContent.includes('ISKRA'));
  await p.waitForTimeout(5000);
  await p.screenshot({ path: `${dir}/guardian.png` });
} finally {
  await b.close();
}
