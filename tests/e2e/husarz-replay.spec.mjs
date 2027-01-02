import { test, expect } from '@playwright/test';
const save = (level) =>
  JSON.stringify({
    version: 2,
    hp: 79,
    shield: 12,
    pilot: 'nova',
    level,
    lives: 2,
    lost: false,
    seed: 667024213,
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
  });
async function city(page, selector) {
  await page.click(selector);
  await page.locator('.campaign-pin', { hasText: 'Kraków' }).click();
  await expect(page.locator('.campaign-pin.active')).not.toHaveText('Kraków');
}
async function replay(page, level) {
  await page
    .locator('.campaign-pin.done')
    .filter({ hasText: new RegExp(`^0${level}`) })
    .click();
  await expect(page.locator('.campaign-action')).toBeEnabled();
  await page.locator('.campaign-action').evaluate((button) => {
    button.click();
    button.click();
  });
  await page.waitForFunction(
    (n) => window.enime?.level === n && document.querySelector('#campaign-map').hidden,
    level,
    { timeout: 60000 },
  );
  // The intro can finish during a click action on software-rendered CI. Wait for readiness.
  await page.locator('#sector-intro').waitFor({ state: 'hidden', timeout: 60000 });
}
for (const [level, fromMenu, chain] of [
  [4, true, [1, 2, 3, 1, 3, 2]],
  [4, false, [1, 2, 3, 1, 3, 2]],
  [3, false, [1, 2, 1]],
]) {
  test(`HUSARZ direct Krakow and replay chain from ${fromMenu ? 'menu' : 'active'} sector ${level}`, async ({
    page,
  }) => {
    // Each replay prepares a real world; keep individual readiness deadlines bounded.
    test.setTimeout(90000 + chain.length * 90000);
    await page.goto('/');
    await page.evaluate((value) => localStorage.setItem('enime-mech-v1', value), save(level));
    await page.reload();
    if (!fromMenu) {
      await page.click('#continue');
      await page.waitForFunction((n) => window.enime?.level === n, level, { timeout: 60000 });
    }
    await city(page, fromMenu ? '#menu-map' : '#map');
    const checkpoint = await page.evaluate(() => localStorage.getItem('enime-mech-v1'));
    for (const n of chain) {
      await expect(page.locator('.campaign-pin.active')).toHaveText(`0${level}`);
      if (level === 3) {
        await page.locator('.campaign-pin.locked').first().click();
        await expect(page.locator('.campaign-action')).toBeDisabled();
      }
      await replay(page, n);
      expect(await page.evaluate(() => localStorage.getItem('enime-mech-v1'))).toBe(checkpoint);
      await city(page, '#map');
    }
    await page.locator('.campaign-pin.active').click();
    await page.click('.campaign-action');
    await page.waitForFunction(
      (n) => window.enime?.level === n && document.querySelector('#campaign-map').hidden,
      level,
      { timeout: 60000 },
    );
    expect(await page.evaluate(() => window.enime.lives)).toBe(2);
    const resumed = await page.evaluate(() => localStorage.getItem('enime-mech-v1'));
    expect(JSON.parse(resumed)).toEqual(JSON.parse(checkpoint));
    await page.reload();
    await expect(page.locator('#continue')).toBeVisible();
  });
}
