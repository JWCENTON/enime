import { chromium } from '@playwright/test';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-webgl', '--no-sandbox'],
});
for (const pilot of ['nova', 'kai']) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    ...(pilot === 'nova'
      ? { recordVideo: { dir: 'artifacts/v0.8.6/videos', size: { width: 390, height: 844 } } }
      : {}),
  });
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') console.log('CONSOLE', m.text());
  });
  try {
    await page.goto('http://localhost:5173/');
    await page.waitForFunction(
      () => !document.querySelector('#start').disabled,
      {},
      { timeout: 90000 },
    );
    await page.click('#' + pilot);
    await page.click('#start');
    await page.click('#skip-intro');
    await page.waitForFunction(() => window.enime?.time > 0);
    for (let armor = 0; armor <= 10; armor++) {
      if (armor) {
        await page.keyboard.press('F2');
        await page.waitForFunction((n) => window.enime?.armor === n, armor);
      }
      await page.waitForTimeout(100);
      await page.screenshot({
        path: 'artifacts/v0.8.6/screenshots/' + pilot + '-armor-' + armor + '.png',
      });
      console.log(pilot, armor, await page.evaluate(() => window.enime));
    }
    if (pilot === 'nova') {
      await page.keyboard.press('F9');
      for (let i = 0; i < 3; i++) {
        await page.keyboard.press('F5');
        await page.waitForTimeout(300);
        await page.screenshot({ path: 'artifacts/v0.8.6/screenshots/lod-' + i + '.png' });
      }
      await page.keyboard.press('F5');
      const end = Date.now() + 65000;
      while (Date.now() < end) {
        await page.keyboard.down('ArrowLeft');
        await page.waitForTimeout(500);
        await page.keyboard.up('ArrowLeft');
        await page.waitForTimeout(2200);
        await page.keyboard.down('ArrowRight');
        await page.waitForTimeout(800);
        await page.keyboard.up('ArrowRight');
        await page.waitForTimeout(2200);
      }
      await page.screenshot({ path: 'artifacts/v0.8.6/screenshots/combat.png' });
      console.log('combat', await page.evaluate(() => window.enime));
    }
  } finally {
    await page.close();
  }
}
await browser.close();
