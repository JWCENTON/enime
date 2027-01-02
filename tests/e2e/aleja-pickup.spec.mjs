import { test, expect } from '@playwright/test';
for (const skip of [false, true]) {
  test(`Aleja opened double shot ${skip ? 'can be skipped' : 'requires collection'}`, async ({
    page,
  }) => {
    await page.goto('/');
    await page.waitForFunction(() => typeof window.enimeTestScenario === 'function');
    await page.evaluate(() => window.enimeTestScenario('reward', 'double'));
    await expect(page.getByText('WEJDŹ, BY ZEBRAĆ', { exact: true })).toBeVisible({
      timeout: 20000,
    });
    expect(await page.evaluate(() => window.enime.shots)).toBe(1);
    if (skip) await page.keyboard.down('ArrowRight');
    await page.waitForFunction(() => window.enime.distance > 100, {}, { timeout: 15000 });
    if (skip) await page.keyboard.up('ArrowRight');
    expect(await page.evaluate(() => window.enime.shots)).toBe(skip ? 1 : 2);
    expect(await page.evaluate(() => window.enime.claimedCount)).toBe(skip ? 0 : 1);
    if (!skip) await expect(page.locator('#notice')).toHaveText('PODWÓJNY STRZAŁ · 2×');
    await expect(page.getByText('WEJDŹ, BY ZEBRAĆ', { exact: true })).toHaveCount(0);
  });
}
