import { test, expect } from '@playwright/test';
const ready = async (page) => {
  await page.goto('/');
  await expect(page.locator('#start')).toBeEnabled({ timeout: 60000 });
};
const start = async (page) => {
  await ready(page);
  await page.click('#start');
  await page.locator('#sector-intro').waitFor({ state: 'hidden', timeout: 60000 });
  await page.waitForFunction(() => window.enime?.distance > 0.1);
};
test('pause, map restoration, restart and persistent lives', async ({ page }) => {
  await start(page);
  await page.click('#pause');
  await expect(page.locator('#pause-menu')).toBeVisible();
  const time = await page.evaluate(() => window.enime.time);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.enime.time)).toBe(time);
  await page.click('#pause-map');
  await expect(page.locator('#campaign-map')).toBeVisible();
  await page.click('#close-map');
  await expect(page.locator('#pause-menu')).toBeVisible();
  expect(await page.evaluate(() => window.enime.sessionState)).toBe('PAUSED');
  page.once('dialog', (dialog) => dialog.dismiss());
  await page.click('#restart-sector');
  expect(await page.evaluate(() => window.enime.lives)).toBe(3);
  page.once('dialog', (dialog) => dialog.accept());
  await page.click('#restart-sector');
  await page.waitForFunction(() => window.enime.lives === 2);
  await page.click('#pause');
  await page.click('#exit-game');
  await expect(page.locator('#selection')).toBeVisible();
  await page.click('#continue');
  await page.waitForFunction(() => window.enime.lives === 2);
});
test('first sector cannot complete before physical guardian defeat', async ({ page }) => {
  await ready(page);
  await page.evaluate(() => window.enimeTestScenario('finish'));
  await expect(page.locator('#boss-hud')).toBeVisible({ timeout: 25000 });
  await expect(page.locator('#boss-name')).toHaveText('ISKRA PANCERNA');
  await expect(page.locator('#complete')).toBeVisible({ timeout: 40000 });
  await expect(page.locator('#sector-reward')).toBeVisible();
  await expect(page.locator('#sector-reward')).toContainText(
    'Obrażenia pocisku +5% na stałe · 1000.00 → 1050.00',
  );
});
