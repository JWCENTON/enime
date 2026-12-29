import { test, expect } from '@playwright/test';

test('stable rig during repeated lateral reversal and directional animation', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#start')).toBeEnabled({ timeout: 60000 });
  await expect(page.locator('#menu-settings')).toHaveCount(0);
  await page.evaluate(() => window.enimeTestScenario('route', 60));
  await page.waitForFunction(() => window.enime?.distance >= 60);
  for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight']) {
    await page.keyboard.down(key);
    const side = key === 'ArrowLeft' ? 'left' : 'right';
    await page.waitForFunction((s) => window.enime?.gait?.[s] > 0.3, side, { timeout: 5000 });
    const metric = await page.evaluate(() => window.enime);
    expect(metric.cameraTelemetry.fov).toBe(52);
    expect(metric.occupancy).toBeGreaterThan(0.1);
    expect(metric.occupancy).toBeLessThan(0.12);
    expect(metric.cameraTelemetry.pilotX).toBeGreaterThan(0);
    expect(metric.cameraTelemetry.pilotX).toBeLessThan(1);
    expect(metric.aimTarget).toBeFalsy();
    await page.keyboard.up(key);
  }
  await page.click('#pause');
  await expect(page.locator('#pause-settings')).toHaveCount(0);
  await expect(page.locator('#pause-menu')).toBeVisible();
});

test('technical graphics override remains available without player menu', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('enime-quality', 'ULTRA'));
  await page.goto('/');
  await expect(page.locator('#start')).toBeEnabled({ timeout: 60000 });
  await page.evaluate(() => window.enimeTestScenario('projectile-clearance'));
  await page.waitForFunction(() => window.enime?.qualityProfile);
  expect(await page.evaluate(() => window.enime.qualityProfile)).toBe('ULTRA');
  await page.waitForFunction(
    () => window.enime?.projectilePresentation?.lifted > 0,
    {},
    { timeout: 30000 },
  );
  expect(await page.evaluate(() => window.enime.projectilePresentation.maxLift)).toBeGreaterThan(0);
});
