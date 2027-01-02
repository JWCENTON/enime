import { test, expect } from '@playwright/test';
for (const viewport of [
  { width: 390, height: 844 },
  { width: 430, height: 932 },
]) {
  test(`Aleja stars, pause and restart at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/');
    await page.waitForFunction(() => typeof window.enimeTestScenario === 'function');
    await page.evaluate(() => window.enimeTestScenario('route', '105:-1.85:2'));
    await page.waitForFunction(() => window.enime?.stars?.count === 1, undefined, {
      timeout: 15000,
    });
    await page.click('#pause');
    const before = await page.evaluate(() => ({
      time: window.enime.time,
      stars: window.enime.stars,
    }));
    await page.waitForTimeout(300);
    expect(
      await page.evaluate(() => ({ time: window.enime.time, stars: window.enime.stars })),
    ).toEqual(before);
    await page.click('#resume-game');
    await page.waitForFunction(() => window.enime.time > 0.1);
    await page.evaluate(() => window.enimeTestScenario('route-hold', '70:0:1'));
    await page.waitForFunction(() => window.enime?.level === 1);
    expect(await page.evaluate(() => window.enime.stars)).toBeUndefined();
  });
}
