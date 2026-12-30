import { test, expect } from '@playwright/test';
test('approved turntable uses eight exact views and real campaign map starts selected pilot', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('#start')).toBeEnabled({ timeout: 60000 });
  await page.click('#nova');
  const root = page.locator('#pilot-turntable');
  for (let i = 0; i < 8; i++) {
    await expect(root).toHaveAttribute('data-angle', String(i * 45));
    await page.keyboard.press('ArrowRight');
  }
  await expect(root).toHaveAttribute('data-angle', '0');
  await page.click('#menu-map');
  await expect(page.locator('.campaign-board')).toBeVisible();
  await expect(page.locator('.campaign-pin.active')).toHaveText('Kraków');
  await page.click('.campaign-action');
  await expect(page.locator('.campaign-pin.active')).toHaveText('01');
  await expect(page.locator('.campaign-pin.locked')).toHaveCount(3);
  await page.click('.campaign-action');
  await page.locator('#sector-intro').waitFor({ state: 'hidden', timeout: 60000 });
  await page.waitForFunction(() => window.enime?.distance > 0.1);
  expect(await page.evaluate(() => window.enime.pilot)).toBe('nova');
  await page.click('#map');
  await page.click('.campaign-action');
  await expect(page.locator('.campaign-info')).toContainText('Życia 3');
  await page.click('#close-map');
});
test('completed sector unlocks next real map point and checkpoint reload', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#start')).toBeEnabled({ timeout: 60000 });
  await page.evaluate(() => window.enimeTestScenario('finish'));
  await expect(page.locator('#complete')).toBeVisible({ timeout: 60000 });
  await page.click('#map');
  await page.click('.campaign-action');
  await expect(page.locator('.campaign-pin.done')).toHaveText('01');
  await expect(page.locator('.campaign-pin.active')).toHaveText('02');
  await page.click('.campaign-action');
  await page.waitForFunction(() => window.enime?.level === 2);
  await page.reload();
  await expect(page.locator('#continue')).toBeVisible({ timeout: 60000 });
  await page.click('#continue');
  await page.waitForFunction(() => window.enime?.level === 2);
});
