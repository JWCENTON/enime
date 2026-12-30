import { test, expect } from '@playwright/test';
const ready = async (page) => {
  await page.goto('/');
  await expect(page.locator('#start')).toBeEnabled({ timeout: 60000 });
};
const begin = async (page) => {
  await ready(page);
  await page.click('#nova');
  await page.click('#start');
  await page.locator('#sector-intro').waitFor({ state: 'hidden', timeout: 60000 });
  await page.waitForFunction(() => window.enime?.distance > 0.1);
};
const scenario = async (page, kind, value) => {
  await ready(page);
  await page.evaluate(([k, v]) => window.enimeTestScenario(k, v), [kind, value]);
};
test('character selection: KAI and NOVA are independently previewed', async ({ page }) => {
  await ready(page);
  await page.click('#nova');
  await expect(page.locator('#nova')).toHaveClass('selected');
  await page.click('#kai');
  await expect(page.locator('#kai')).toHaveClass('selected');
});
test('campaign start: portrait 430x932', async ({ page }) => {
  await page.setViewportSize({ width: 430, height: 932 });
  await begin(page);
  expect(await page.evaluate(() => window.enime.lives)).toBe(3);
});
test('reward selection: only selected shield can be collected', async ({ page }) => {
  await scenario(page, 'reward', 'armor');
  await page.waitForFunction(() => window.enime?.armor === 1, {}, { timeout: 20000 });
  expect(await page.evaluate(() => window.enime.claimedCount)).toBe(1);
});
test('weapon changes: dual pistol acquired and rendered', async ({ page }) => {
  await scenario(page, 'reward', 'boost-double');
  await page.waitForFunction(
    () => window.enime?.weapon === 'weapon-dual-pistol',
    {},
    { timeout: 20000 },
  );
  expect(await page.evaluate(() => window.enime.shots)).toBe(2);
});
test('armor assembly: actual equipped modules', async ({ page }) => {
  await scenario(page, 'reward', 'armor');
  await page.waitForFunction(() => window.enime?.armorParts > 0, {}, { timeout: 20000 });
  expect(await page.evaluate(() => window.enime.armor)).toBe(1);
});
test('defeat consumes one life', async ({ page }) => {
  await begin(page);
  await page.evaluate(() => window.enimeTestScenario('death'));
  await expect(page.locator('#defeat')).toBeVisible();
  expect(await page.evaluate(() => window.enime.lives)).toBe(2);
});
test('checkpoint retry and reload preserve lives', async ({ page }) => {
  await begin(page);
  await page.evaluate(() => window.enimeTestScenario('death'));
  await expect(page.locator('#defeat')).toBeVisible();
  await page.reload();
  await expect(page.locator('#continue')).toBeVisible();
  await page.click('#continue');
  await expect(page.locator('#defeat')).toBeVisible();
  await page.click('#retry');
  await page.waitForFunction(() => window.enime?.distance > 0.1);
  expect(await page.evaluate(() => window.enime.lives)).toBe(2);
});
test('turn: launched projectile world velocity remains unchanged', async ({ page }) => {
  await scenario(page, 'turn');
  await page.waitForFunction(() => window.enimeSnapshot().bolts.length > 0);
  const evidence = await page.evaluate(async () => {
    const start = window.enimeSnapshot().distance;
    let previous = window.enimeSnapshot();
    let retained = false;
    for (let frame = 0; frame < 60; frame++) {
      await new Promise(requestAnimationFrame);
      const current = window.enimeSnapshot();
      retained ||= current.bolts.some((t) =>
        previous.bolts.some(
          (s) =>
            s.vx === t.vx &&
            s.vy === t.vy &&
            s.vz === t.vz &&
            Math.hypot(s.x - t.x, s.z - t.z) > 0 &&
            Math.hypot(s.x - t.x, s.z - t.z) < 5,
        ),
      );
      previous = current;
    }
    return { progress: previous.distance - start, retained };
  });
  expect(evidence.progress).toBeGreaterThan(0);
  expect(evidence.retained).toBeTruthy();
});
test('drone remains physically continuous during real turn', async ({ page }) => {
  await scenario(page, 'turn');
  const a = await page.evaluate(() => window.enimeSnapshot());
  await page.waitForTimeout(500);
  const b = await page.evaluate(() => window.enimeSnapshot());
  const before = a.threats[0],
    after = b.threats.find((t) => t.id === before.id);
  expect(after).toBeTruthy();
  expect(Math.hypot(after.x - before.x, after.y - before.y, after.z - before.z)).toBeLessThan(8);
});
test('corrected promenade remains open near Dragon and the new paved finale', async ({ page }) => {
  // The owner-authorized finale now ends on the open boulevard.
  await scenario(page, 'route', 178);
  await page.waitForFunction(() => window.enime?.distance > 180);
  expect(await page.evaluate(() => window.enimeSnapshot().playerBlocked)).toBe(false);
  // Verify the newly authored paved endpoint rather than the removed facade loop.
  await page.evaluate(() => window.enimeTestScenario('route', 218));
  await page.waitForFunction(() => window.enime?.distance > 225);
  expect(await page.evaluate(() => window.enimeSnapshot().playerBlocked)).toBe(false);
});
test('normal completion gate transitions to sector two', async ({ page }) => {
  await scenario(page, 'finish');
  await expect(page.locator('#complete')).toBeVisible({ timeout: 20000 });
  await page.click('#next');
  await page.waitForFunction(() => window.enime?.level === 2);
  expect(await page.evaluate(() => window.enime.lives)).toBe(3);
});
test('watcher encounter begins and shows multipart boss HUD', async ({ page }) => {
  await scenario(page, 'boss');
  await expect(page.locator('#boss-hud')).toBeVisible({ timeout: 20000 });
  await expect(page.locator('#boss-name')).toHaveText('WATCHER');
});
