import { test, expect } from '@playwright/test';
for (const reward of ['boost-double', 'boost-rate']) {
  test(`final ${reward} capsule holds full benefit for visible guardian`, async ({ page }) => {
    await page.goto('/');
    await page.waitForFunction(() => typeof window.enimeTestScenario === 'function');
    await page.evaluate((r) => window.enimeTestScenario('reward', 'final:' + r), reward);
    await page.waitForFunction((r) => window.enime?.temporaryBoosts?.pending === r, reward);
    await expect(page.locator('#temporary-boosts')).toContainText('na strażnika');
    await page.screenshot({ path: `artifacts/v0.9.8.6/pending-${reward}.png` });
    await page.click('#pause');
    const before = await page.evaluate(() => window.enime.time);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.enime.time)).toBe(before);
    await page.click('#resume-game');
    await page.waitForFunction((r) => {
      const b = window.enime?.temporaryBoosts;
      return b && (r === 'boost-double' ? b.doubleSeconds > 0 : b.rateSeconds > 0);
    }, reward);
    await expect(page.locator('#temporary-boosts')).toContainText(
      reward === 'boost-double' ? 'PODWÓJNY STRZAŁ' : 'SZYBKOSTRZELNOŚĆ',
    );
    await page.screenshot({ path: `artifacts/v0.9.8.6/active-${reward}.png` });
    if (reward === 'boost-double') await expect(page.locator('#energy')).toContainText('2×');
  });
}
