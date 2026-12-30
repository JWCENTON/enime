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
    await expect(page.locator('#selection')).toBeVisible();
    await expect(page.locator('#campaign-map')).toBeHidden();
    expect(await page.evaluate(() => localStorage.getItem('enime-mech-v1'))).toBe(checkpoint);
    memory.push(
      await page.evaluate(() => ({
        heap: performance.memory?.usedJSHeapSize,
        geometries: window.enime?.geometries,
        textures: window.enime?.textures,
      })),
    );
    await page.click('#menu-map');
  }
  console.log('Replay memory', JSON.stringify(memory));
  expect(memory[2].textures).toBe(memory[0].textures);
  expect(memory[2].geometries).toBe(memory[0].geometries);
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

test('early aligned shots pause the tutorial before either shield opens', async ({ page }) => {
  await page.goto('/');
  await page.click('#start');
  await page.locator('#sector-intro').waitFor({ state: 'hidden', timeout: 60000 });
  await page.waitForFunction(() => window.enime?.time > 0.1);
  await page.mouse.move(195, 700);
  await page.mouse.down();
  await page.mouse.move(86, 700);
  await page.mouse.up();
  await expect(page.locator('#reward-tutorial')).toBeVisible({ timeout: 30000 });
  const state = await page.evaluate(() => window.enimeSnapshot());
  expect(state.distance).toBeLessThan(28);
  expect(state.barriers.slice(0, 2).every((barrier) => barrier.hp > 0)).toBe(true);
  await expect(page.locator('#tutorial-choices')).toContainText('LEWA');
  await expect(page.locator('#tutorial-choices')).toContainText('PRAWA');
  await page.click('#tutorial-ok');
  await expect(page.locator('#reward-tutorial')).toBeHidden();
});
