import { test, expect } from '@playwright/test';
for (let level = 1; level < 15; level++) {
  test(`streaming boundary ${level} to ${level + 1}`, async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#start')).toBeEnabled({ timeout: 60000 });
    await page.evaluate((n) => window.enimeTestScenario('boundary', n), level);
    await expect(page.locator('#complete')).toBeVisible();
    await page.click('#next');
    await page.waitForFunction((n) => window.enime?.level === n, level + 1, { timeout: 30000 });
    const result = await page.evaluate(() => ({
      level: window.enime.level,
      lives: window.enime.lives,
      transitionMs: window.enime.transitionMs,
      preparationMs: window.enime.preparationMs,
    }));
    expect(result.lives).toBe(3);
    expect(result.transitionMs).toBeGreaterThanOrEqual(0);
    console.log(JSON.stringify(result));
  });
}
