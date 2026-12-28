import { chromium } from '@playwright/test';
import { pathToFileURL } from 'node:url';
const root = 'artifacts/v0.9.6/owner-review';
const video =
  'artifacts/v0.9.6/videos/complete-sector-defensive-owner-xz/page@525b45c3fd9b18af62a0c76cc639cdc2.webm';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(pathToFileURL(video).href);
  await page.waitForFunction(() => document.querySelector('video')?.readyState >= 2);
  for (const seconds of [20, 85, 130, 200, 270]) {
    await page.evaluate(async (seconds) => {
      const v = document.querySelector('video');
      v.pause();
      await new Promise((r) => {
        v.addEventListener('seeked', r, { once: true });
        v.currentTime = seconds;
      });
      v.controls = false;
    }, seconds);
    await page.screenshot({ path: `${root}/recording-${seconds}.png` });
  }
} finally {
  await browser.close();
}
