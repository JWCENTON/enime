import { chromium } from '@playwright/test';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-webgl', '--no-sandbox'],
});
for (const width of [390, 430, 1920]) {
  const page = await browser.newPage({
    viewport: { width, height: width === 390 ? 844 : width === 430 ? 932 : 1080 },
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://localhost:5173/');
  await page.waitForFunction(
    () => !document.querySelector('#start').disabled,
    {},
    { timeout: 90000 },
  );
  await page.click('#kai');
  await page.waitForTimeout(1000);
  if (width === 390)
    await page.screenshot({ path: 'artifacts/v0.9.3/screenshots/final-kai-selection.png' });
  await page.click('#nova');
  await page.waitForTimeout(1000);
  if (width === 390)
    await page.screenshot({ path: 'artifacts/v0.9.3/screenshots/final-nova-selection.png' });
  await page.click('#start');
  await page.click('#skip-intro');
  await page.waitForFunction(() => window.enime?.time > 0.2);
  await page.screenshot({ path: 'artifacts/v0.9.3/screenshots/final-start-' + width + '.png' });
  await page.waitForFunction(() => window.enime?.time > 5, {}, { timeout: 180000 });
  await page.screenshot({ path: 'artifacts/v0.9.3/screenshots/final-rewards-' + width + '.png' });
  console.log(width, await page.evaluate(() => window.enime), errors);
  await page.close();
  if (errors.length) process.exitCode = 1;
}
await browser.close();
