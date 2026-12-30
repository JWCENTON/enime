import { chromium } from '@playwright/test';
import fs from 'node:fs';

const directory = 'artifacts/v0.9.8.6/shield-gait';
fs.mkdirSync(directory, { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
try {
  for (const pilot of ['kai', 'nova']) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto('http://localhost:5173');
    await page.click(`#${pilot}`);
    await page.click('#start');
    await page.waitForFunction(() => window.enime?.distance > 0);
    const scout = await page.evaluate(async () => {
      const samples = {};
      while (window.enime.time < 5) {
        const m = window.enime;
        const t = window.enimeSnapshot().threats.find((enemy) => enemy.initialScout);
        if (t && !t.arrivalRemaining && m.visibleEnemies > 0) samples.visible ??= m.time;
        if (t?.laser?.phase === 'WARNING') samples.warning ??= m.time;
        if (t?.laser?.phase === 'PULSE') samples.pulse ??= m.time;
        if (m.hp < 100) samples.damage ??= m.time;
        await new Promise(requestAnimationFrame);
      }
      return samples;
    });
    fs.writeFileSync(`${directory}/${pilot}-scout.json`, JSON.stringify(scout, null, 2));
    await page.screenshot({ path: `${directory}/${pilot}-unshielded.png` });
    let key = '';
    while (
      await page.evaluate(() => window.enime.distance < 65 && !window.enime.temporaryBoosts.shield)
    ) {
      if (await page.locator('#tutorial-ok').isVisible()) await page.click('#tutorial-ok');
      const desired = await page.evaluate(() => {
        const lane = window.enimeSnapshot().lane;
        return lane > -2.2 ? 'ArrowLeft' : lane < -2.6 ? 'ArrowRight' : '';
      });
      if (desired !== key) {
        if (key) await page.keyboard.up(key);
        if (desired) await page.keyboard.down(desired);
        key = desired;
      }
      await page.waitForTimeout(100);
    }
    if (key) await page.keyboard.up(key);
    if (!(await page.evaluate(() => window.enime.temporaryBoosts.shield)))
      throw Error('Shield not collected');
    for (const direction of ['ArrowRight', 'ArrowLeft']) {
      await page.keyboard.down(direction);
      for (let i = 0; i < 4; i++) {
        await page.waitForTimeout(120);
        await page.screenshot({ path: `${directory}/${pilot}-${direction}-${i}.png` });
      }
      await page.keyboard.up(direction);
    }
    await page.close();
  }
} finally {
  await browser.close();
}
