import { chromium } from '@playwright/test';
import fs from 'node:fs';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
try {
  const page = await browser.newPage({
    viewport: { width: 430, height: 932 },
    deviceScaleFactor: 1,
  });
  await page.goto('http://localhost:5173');
  await page.waitForFunction(() => window.enimeTestScenario);
  await page.evaluate(() => window.enimeTestScenario('route-hold', 0));
  await page.waitForTimeout(1000);
  await page.evaluate(() => {
    for (const element of document.querySelectorAll('#game > :not(canvas)'))
      element.style.visibility = 'hidden';
  });
  const png = await page.locator('#game > canvas').screenshot();
  const webp = await page.evaluate(
    async (data) => {
      const image = new Image();
      image.src = data;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      canvas.getContext('2d').drawImage(image, 0, 0);
      return canvas.toDataURL('image/webp', 0.88);
    },
    'data:image/png;base64,' + png.toString('base64'),
  );
  fs.writeFileSync(
    'assets/environment/golden-hour/start.webp',
    Buffer.from(webp.split(',')[1], 'base64'),
  );
} finally {
  await browser.close();
}
