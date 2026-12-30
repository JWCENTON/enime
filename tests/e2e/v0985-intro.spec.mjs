import { test, expect } from '@playwright/test';
for (const width of [390, 430])
  test(`intro freezes first mission at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 932 });
    await page.goto('/');
    await page.click('#start');
    await expect(page.locator('#sector-intro')).toBeVisible();
    await expect(page.locator('#skip-intro')).toBeVisible();
    await page.waitForFunction(() => document.querySelector('#intro-art').naturalWidth > 0);
    await page.screenshot({ path: `artifacts/v0.9.8.5/intro-${width}.png` });
    await page.waitForFunction(() => window.enime?.level === 1);
    if (await page.locator('#sector-intro').isVisible()) {
      expect(await page.evaluate(() => window.enime.distance)).toBe(0);
      expect(await page.evaluate(() => window.enimeSnapshot().bolts.length)).toBe(0);
      await page.click('#skip-intro');
    }
    await expect(page.locator('#sector-intro')).toBeHidden();
    await page.waitForFunction(() => window.enime?.distance > 0);
  });
