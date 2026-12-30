import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 430, height: 932 }, hasTouch: true, isMobile: true });
for (const pilot of ['kai', 'nova']) {
  test(pilot + ' walks diagonally with touch and keyboard', async ({ page }) => {
    // The movement scenario starts after the separate first-choice tutorial.
    await page.addInitScript(() => localStorage.setItem('enime-reward-tutorial-v1', 'yes'));
    await page.goto('/');
    await page.click('#' + pilot);
    await page.click('#start');
    await page.locator('#sector-intro').waitFor({ state: 'hidden', timeout: 60000 });
    await page.waitForFunction(() => window.enime?.time > 0.1);
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, x) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y: 720 }],
      });
    await touch('touchStart', 215);
    await touch('touchMove', 90);
    await expect.poll(() => page.evaluate(() => window.enimeSnapshot().lane)).toBeLessThan(-0.2);
    await touch('touchMove', 350);
    await expect.poll(() => page.evaluate(() => window.enimeSnapshot().lane)).toBeGreaterThan(0.2);
    await touch('touchEnd', 350);
    await page.keyboard.down('ArrowLeft');
    await expect.poll(() => page.evaluate(() => window.enime.gait.left)).toBeGreaterThan(0.25);
    await page.keyboard.up('ArrowLeft');
    await page.keyboard.down('ArrowRight');
    await expect.poll(() => page.evaluate(() => window.enime.gait.right)).toBeGreaterThan(0.25);
    await page.keyboard.up('ArrowRight');
    expect(await page.evaluate(() => window.enime.pilot)).toBe(pilot);
  });
}
