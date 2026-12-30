import { test, expect } from '@playwright/test';

test('completed sector replay leaves the active checkpoint byte-identical', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => window.enimeTestScenario('finish'));
  await expect(page.locator('#complete')).toBeVisible({ timeout: 60000 });
  await page.click('#next');
  await page.waitForFunction(() => window.enime?.level === 2);
  const memory = [];
  const checkpoint = await page.evaluate(() => localStorage.getItem('enime-mech-v1'));
  await page.click('#pause');
  await page.click('#pause-map');
  for (let replay = 0; replay < 3; replay++) {
    await page.click('.campaign-action');
    await page.locator('.campaign-pin.done').first().click();
    await expect(page.locator('.campaign-action')).toHaveText('Zagraj ponownie');
    await page.click('.campaign-action');
    await page.waitForFunction(() => window.enime?.level === 1);
    await page.click('#pause');
    await page.click('#exit-game');
    await expect(page.locator('#campaign-map')).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('enime-mech-v1'))).toBe(checkpoint);
    memory.push(
      await page.evaluate(() => ({
        heap: performance.memory?.usedJSHeapSize,
        geometries: window.enime?.geometries,
        textures: window.enime?.textures,
      })),
    );
  }
  console.log('Replay memory', JSON.stringify(memory));
  await page.reload();
  await page.click('#continue');
  await page.waitForFunction(() => window.enime?.level === 2);
});

test('first choice tutorial freezes simulation and persists acknowledgement', async ({ page }) => {
  await page.goto('/?captureRate=12');
  await page.click('#start');
  await expect(page.locator('#reward-tutorial')).toBeVisible({ timeout: 60000 });
  const time = await page.evaluate(() => window.enime.time);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.enime.time)).toBe(time);
  await page.keyboard.press('Enter');
  await expect(page.locator('#reward-tutorial')).toBeHidden();
  await page.waitForFunction((t) => window.enime.time > t, time);
  expect(await page.evaluate(() => localStorage.getItem('enime-reward-tutorial-v1'))).toBe('yes');
});
