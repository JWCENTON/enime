import { chromium } from '@playwright/test';
import fs from 'node:fs';
const root = 'artifacts/v0.9.6/owner-review';
fs.mkdirSync(root, { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    recordVideo: { dir: root, size: { width: 390, height: 844 } },
  });
  await page.goto('http://localhost:5173');
  await page.waitForFunction(
    () => !document.querySelector('#start').disabled,
    {},
    { timeout: 90000 },
  );
  await page.evaluate(() => window.enimeTestScenario('route', 239));
  for (const distance of [241, 245, 249, 253, 257, 261, 265]) {
    await page.waitForFunction((d) => window.enime.distance >= d, distance, { timeout: 30000 });
    await page.screenshot({ path: `${root}/dragon-${distance}.png` });
  }
  await page.close();
} finally {
  await browser.close();
}
