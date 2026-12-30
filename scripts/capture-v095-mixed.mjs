import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
const root = 'artifacts/v0.9.5';
mkdirSync(root + '/screenshots', { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    recordVideo: { dir: root + '/videos/mixed-final', size: { width: 390, height: 844 } },
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://localhost:5173');
  await page.waitForFunction(
    () => !document.querySelector('#start').disabled,
    {},
    { timeout: 90000 },
  );
  await page.evaluate(() => window.enimeTestScenario('mixed'));
  for (let t = 1; t <= 8; t++) {
    await page.waitForTimeout(1000);
    if ([1, 3, 5, 8].includes(t))
      await page.screenshot({ path: `${root}/screenshots/mixed-final-${t}.png` });
  }
  writeFileSync(
    root + '/mixed-capture-results.json',
    JSON.stringify({ metrics: await page.evaluate(() => window.enime), errors }, null, 2),
  );
  await page.close();
} finally {
  await browser.close();
}
