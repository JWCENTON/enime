import { test, expect } from '@playwright/test';
test('resume label and world overlays do not survive exit to pilot menu', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#continue')).toBeHidden();
  await page.evaluate(() => window.enimeTestScenario('finish'));
  await expect(page.locator('#complete')).toBeVisible({ timeout: 30000 });
  await page.click('#next');
  await page.waitForFunction(() => window.enime?.level === 2);
  await expect(page.locator('.reward-card')).toHaveCount(0);
  await expect(page.locator('.reward-card').first()).toBeVisible({ timeout: 45000 });
  await page.click('#pause');
  await page.click('#exit-game');
  await expect(page.locator('#selection')).toBeVisible();
  await expect(page.locator('.reward-card')).toHaveCount(0);
  await expect(page.locator('#continue')).toHaveText('Wznów · Sektor 2 · NOVA');
  await page.click('#nova');
  await expect(page.locator('#continue')).toHaveText('Wznów · Sektor 2');
  await expect(page.locator('.reward-card')).toHaveCount(0);
});
