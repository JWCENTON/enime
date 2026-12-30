import { test, expect } from '@playwright/test';

test('menu and map remain interactive while mission models are held', async ({ page }) => {
  let release;
  const blocked = new Promise((resolve) => {
    release = resolve;
  });
  const requested = [];
  await page.route(/\.glb(?:\?.*)?$/, async (route) => {
    if (route.request().resourceType() !== 'fetch') return route.continue();
    requested.push(route.request().url());
    await blocked;
    await route.continue();
  });
  try {
    await page.goto('/');
    await expect(page.locator('#pilot-turntable .pilot-frame')).toBeVisible();
    await expect(page.locator('#start')).toBeEnabled();
    await page.click('#nova');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#pilot-turntable')).toHaveAttribute('data-angle', '45');
    await expect(page.locator('#pilot-turntable output')).toHaveCount(0);
    await page.click('#menu-map');
    await expect(page.locator('.campaign-board')).toBeVisible();
    await page.click('.campaign-action');
    await expect(page.locator('.campaign-pin.active')).toHaveText('01');
    await page.click('#close-map');
    await page.click('#start');
    await expect(page.locator('#sector-intro')).toBeVisible();
    await page.locator('#start').dispatchEvent('click');
    await expect(page.locator('#loading')).toBeVisible();
    await expect(page.locator('#selection')).toBeVisible();
    await expect(page.locator('#game canvas')).toHaveCount(0);
    expect(requested.some((url) => /watcher|gatekeeper|barbican|sukiennice/.test(url))).toBe(false);
    await page.click('#skip-intro');
    await expect(page.locator('#sector-intro')).toBeVisible();
    release();
    await page.waitForFunction(() =>
      document.querySelector('#distance-label').textContent.match(/DYSTANS [1-9]/),
    );
    await expect(page.locator('#stage')).toHaveText('NOVA');
    await expect(page.locator('#game canvas')).toHaveCount(1);
  } finally {
    release();
  }
});
