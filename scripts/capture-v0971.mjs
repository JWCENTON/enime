import { chromium } from '@playwright/test';
import fs from 'node:fs';
const dir = 'artifacts/v0.9.7.1/comparison-final';
fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
const rows = [];
for (const fov of [44, 48, 52, 58]) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
  });
  page.on('pageerror', (e) => console.log(e.message));
  await page.goto('http://localhost:5173/?cameraFov=' + fov);
  await page.waitForFunction(
    () => !document.querySelector('#start').disabled,
    {},
    { timeout: 90000 },
  );
  for (const d of [4.4, 60, 152, 200, 225, 250, 350, 480, 540]) {
    await page.evaluate((d) => window.enimeTestScenario('route-hold', d), d);
    await page.waitForFunction(
      (d) => window.enime?.distance >= d && window.enime?.distance < d + 3,
      d,
    );
    await page.waitForTimeout(150);
    await page.screenshot({ path: dir + '/' + fov + '-' + d + '.png' });
    rows.push(
      await page.evaluate(
        ({ fov, d }) => ({
          fov,
          d,
          distance: window.enime.distance,
          ...window.enime.cameraTelemetry,
          drawCalls: window.enime.drawCalls,
          triangles: window.enime.triangles,
        }),
        { fov, d },
      ),
    );
  }
  await page.close();
  fs.writeFileSync(dir + '/camera.json', JSON.stringify(rows, null, 2));
}
await browser.close();
