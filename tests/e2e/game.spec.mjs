import { test, expect } from '@playwright/test';
test('pilot selection and active gameplay', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('#start')).toBeEnabled({ timeout: 60000 });
  await page.click('#nova');
  await page.click('#start');
  await page.locator('#sector-intro').waitFor({ state: 'hidden', timeout: 60000 });
  await page.waitForFunction(() => window.enime?.distance > 2);
  expect(await page.evaluate(() => window.enime.pilot)).toBe('nova');
  expect(errors).toEqual([]);
});
