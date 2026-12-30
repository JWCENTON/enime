import { chromium } from '@playwright/test';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-webgl', '--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
await page.goto('http://localhost:5173/');
await page.locator('#start').waitFor();
await page.waitForFunction(
  () => !document.querySelector('#start').disabled,
  {},
  { timeout: 60000 },
);
await page.screenshot({ path: 'artifacts/v0.8.3/screenshots/kai.png' });
await page.click('#nova');
await page.waitForTimeout(500);
await page.screenshot({ path: 'artifacts/v0.8.3/screenshots/nova.png' });
await page.click('#start');
await page.waitForTimeout(500);
await page.screenshot({ path: 'artifacts/v0.8.3/screenshots/panorama.png' });
await page.click('#skip-intro');
await page.waitForFunction(() => window.enime?.time > 1);
await page.screenshot({ path: 'artifacts/v0.8.3/screenshots/human.png' });
console.log('human', await page.evaluate(() => window.enime));
await page.keyboard.press('F7');
await page.keyboard.press('F4');
await page.waitForTimeout(1000);
await page.screenshot({ path: 'artifacts/v0.8.3/screenshots/exoskeleton.png' });
await page.keyboard.press('F4');
await page.keyboard.press('F4');
await page.waitForTimeout(1000);
await page.screenshot({ path: 'artifacts/v0.8.3/screenshots/mech.png' });
console.log('mech', await page.evaluate(() => window.enime));
await browser.close();
