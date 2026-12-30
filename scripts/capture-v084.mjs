import { chromium } from '@playwright/test';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-webgl', '--no-sandbox'],
});
for (const pilot of ['kai', 'nova']) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  await page.goto('http://localhost:5173/');
  await page.waitForFunction(
    () => !document.querySelector('#start').disabled,
    {},
    { timeout: 60000 },
  );
  await page.click('#' + pilot);
  await page.click('#start');
  await page.click('#skip-intro');
  await page.waitForFunction(() => window.enime?.time > 0);
  for (let stage = 1; stage <= 4; stage++) {
    if (stage > 1) {
      await page.keyboard.press('F4');
      await page.waitForFunction((n) => window.enime?.stage >= n, stage);
    }
    await page.screenshot({ path: 'artifacts/v0.8.4/screenshots/' + pilot + '-' + stage + '.png' });
    console.log(pilot, stage, await page.evaluate(() => window.enime));
  }
  await page.close();
}
await browser.close();
