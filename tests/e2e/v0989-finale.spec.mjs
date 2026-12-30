import { test, expect } from '@playwright/test';

for (const pilot of ['kai', 'nova']) {
  test(`saved ${pilot} selection, slow turntable and country map`, async ({ page }) => {
    await page.addInitScript(
      (p) =>
        localStorage.setItem(
          'enime-mech-v1',
          JSON.stringify({
            version: 2,
            hp: 100,
            shield: 0,
            pilot: p,
            level: 2,
            lives: 3,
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
              shieldLevel: 0,
              technologyLevel: 0,
              flightUnlocked: false,
              unlockedAbilities: ['wawel-first-clear'],
            },
            lost: false,
            seed: 12345,
          }),
        ),
      pilot,
    );
    await page.route('**/v098/pilots/*.png', async (route) => {
      await new Promise((r) => setTimeout(r, 200));
      await route.continue();
    });
    await page.goto('/');
    await expect(page.locator('#' + pilot)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.pilot-frame')).toHaveAttribute('alt', pilot.toUpperCase());
    const other = pilot === 'kai' ? 'nova' : 'kai';
    await page.click('#' + other);
    await page.keyboard.press('ArrowRight');
    await page.click('#' + pilot);
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.pilot-frame')).toBeVisible();
    await expect(page.locator('.pilot-frame')).toHaveAttribute(
      'src',
      new RegExp(`${pilot}-45\\.png`),
    );
    await page.click('#menu-map');
    await expect(page.locator('.campaign-paging button:visible')).toHaveCount(0);
    await page.click('.campaign-action');
    await expect(page.locator('.campaign-paging button:visible')).toHaveCount(3);
    await page.click('#close-map');
    await page.click('#' + other);
    await expect(page.locator('#continue')).toContainText(pilot.toUpperCase());
    await page.click('#continue');
    await page.waitForFunction(
      (p) => window.enime?.pilot === p && window.enime?.level === 2,
      pilot,
    );
  });
}

test('guardian defeat drives transient effect before compact result', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => typeof window.enimeTestScenario === 'function');
  await page.evaluate(() => window.enimeTestScenario('finish'));
  await page.waitForFunction(() => window.enime?.guardianDefeat);
  await expect(page.locator('#complete')).toBeHidden();
  expect(
    await page.evaluate(() => performance.getEntriesByName('sector-2-assets-start').length),
  ).toBe(0);
  const result = await page.evaluate(() => ({
    origin: window.enime.guardianDefeat,
    burst: window.enime.projectilePresentation.finale.burst,
    hp: window.enime.hp,
  }));
  expect(result.burst.x).toBe(result.origin.x);
  await page.locator('#map').evaluate((e) => e.click());
  await expect(page.locator('#campaign-map')).toBeHidden();
  await expect(page.locator('#complete')).toBeVisible();
  await expect(page.locator('#chapter-title')).toHaveText('Gratulacje!');
  await expect(page.locator('#sector-medal')).toBeHidden();
  await expect(page.locator('#sector-reward')).toHaveText('+5% do obrażeń pocisków na stałe');
  expect(await page.evaluate(() => window.enime.hp)).toBe(result.hp);
  expect(
    await page.evaluate(() => window.enime.projectilePresentation.finale.burst),
  ).toBeUndefined();
});
