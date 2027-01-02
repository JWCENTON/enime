import { test, expect } from '@playwright/test';
test('replay map retains active campaign and returns to it', async ({ page }) => {
  // Multiple mission loads and two intros share this end-to-end budget on software-rendered CI.
  // Individual action and readiness deadlines below stay bounded.
  test.setTimeout(240000);
  await page.goto('/');
  await page.waitForFunction(() => typeof window.enimeTestScenario === 'function');
  await page.evaluate(() => window.enimeTestScenario('finish'));
  await page.locator('#complete').waitFor();
  await page.click('#next');
  await page.waitForFunction(() => window.enime?.level === 2);
  const checkpoint = await page.evaluate(() => localStorage.getItem('enime-mech-v1'));
  await page.click('#pause');
  await page.click('#pause-map');
  await page.click('.campaign-action');
  await page.locator('.campaign-pin.done').first().click();
  await page.click('.campaign-action');
  await page.waitForFunction(() => window.enime?.level === 1);
  await page.locator('#sector-intro').waitFor({ state: 'hidden', timeout: 60000 });
  await page.click('#pause');
  await page.click('#pause-map');
  await page.click('.campaign-action');
  await page.screenshot({ path: 'artifacts/v0.9.8.5/replay-map.png' });
  await expect(page.locator('.campaign-pin.active')).toHaveText('02');
  await expect(page.locator('.campaign-action')).toContainText('Wróć do sektora 2');
  await page.click('.campaign-action');
  await page.waitForFunction(() => window.enime?.level === 2);
  const time = await page.evaluate(() => window.enime.time);
  await page.waitForFunction((t) => window.enime.time > t, time);
  expect(await page.evaluate(() => localStorage.getItem('enime-mech-v1'))).toBe(checkpoint);
  await page.click('#pause');
  await page.click('#pause-map');
  await page.click('.campaign-action');
  await page.locator('.campaign-pin.done').first().click();
  await page.click('.campaign-action');
  await page.waitForFunction(() => window.enime?.level === 1);
  await page.locator('#sector-intro').waitFor({ state: 'hidden', timeout: 60000 });
  await page.evaluate(() => window.enimeTestScenario('finish-replay'));
  await expect(page.locator('#complete')).toBeVisible({ timeout: 40000 });
  await expect(page.locator('#sector-reward')).toBeHidden();
  await expect(page.locator('#next')).toHaveText('Wróć do kampanii');
  await page.click('#next');
  await expect(page.locator('#campaign-map')).toBeVisible();
  await page.click('.campaign-action');
  await expect(page.locator('.campaign-pin.active')).toHaveText('02');
  await expect(page.locator('.campaign-pin.locked').first()).toHaveText('03');
  expect(await page.evaluate(() => localStorage.getItem('enime-mech-v1'))).toBe(checkpoint);
});

test('menu replay restart and defeat preserve later campaign checkpoint', async ({ page }) => {
  const saved = {
    version: 2,
    hp: 67,
    shield: 12,
    pilot: 'nova',
    level: 7,
    lives: 2,
    progression: {
      evolutionStage: 1,
      physicalHeight: 1.7,
      weaponType: 'Pistolet energ.',
      weaponLevel: 1,
      fireRate: 1.5,
      projectileDamage: 10.5,
      projectileCount: 1,
      armorLevel: 0,
      maxHealth: 100,
      shieldLevel: 30,
      technologyLevel: 0,
      flightUnlocked: false,
      unlockedAbilities: ['wawel-first-clear'],
    },
    lost: false,
    seed: 667024213,
  };
  const checkpoint = JSON.stringify(saved);
  await page.goto('/');
  await page.evaluate((value) => localStorage.setItem('enime-mech-v1', value), checkpoint);
  await page.reload();
  await page.click('#menu-map');
  await page.click('.campaign-action');
  await expect(page.locator('.campaign-pin.active')).toHaveText('07');
  await page.locator('.campaign-paging button').nth(1).click();
  await page.locator('.campaign-pin.done').first().click();
  await page.click('.campaign-action');
  await page.waitForFunction(() => window.enime?.level === 1);
  await page.locator('#sector-intro').waitFor({ state: 'hidden', timeout: 60000 });
  await page.click('#pause');
  page.once('dialog', (dialog) => dialog.accept());
  await page.click('#restart-sector');
  await page.waitForFunction(() => window.enime?.time > 0);
  await page.evaluate(() => window.enimeTestScenario('death'));
  await expect(page.locator('#defeat')).toBeVisible();
  await page.click('#retry');
  await expect(page.locator('#campaign-map')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('enime-mech-v1'))).toBe(checkpoint);
  await page.click('.campaign-action');
  await expect(page.locator('.campaign-pin.active')).toHaveText('07');
  await page.click('.campaign-action');
  await page.waitForFunction(() => window.enime?.level === 7);
  expect(await page.evaluate(() => localStorage.getItem('enime-mech-v1'))).toBe(checkpoint);
});
