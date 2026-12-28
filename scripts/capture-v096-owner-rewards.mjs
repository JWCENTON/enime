import { chromium } from '@playwright/test';
const root = 'artifacts/v0.9.6/owner-review';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    recordVideo: { dir: `${root}/weapon-acquisition`, size: { width: 390, height: 844 } },
  });
  await page.goto('http://localhost:5173');
  await page.waitForFunction(
    () => !document.querySelector('#start').disabled,
    {},
    { timeout: 90000 },
  );
  await page.evaluate(() => window.enimeTestScenario('reward', 'double'));
  await page.screenshot({ path: `${root}/double-shield.png` });
  await page.waitForFunction(
    () => window.enimeSnapshot().barriers.some((b) => b.unlocked),
    {},
    { timeout: 30000 },
  );
  await page.screenshot({ path: `${root}/double-unlocked.png` });
  await page.waitForFunction(
    () => window.enime.weapon === 'weapon-dual-pistol',
    {},
    { timeout: 30000 },
  );
  await page.screenshot({ path: `${root}/double-equipped.png` });
  await page.waitForTimeout(1000);
  await page.close();
} finally {
  await browser.close();
}
