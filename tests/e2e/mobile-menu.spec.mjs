import { test, expect, devices, webkit } from '@playwright/test';

const checkpoint = {
  version: 1,
  pilot: 'nova',
  level: 1,
  lives: 2,
  stage: 1,
  energy: 0,
  damage: 10,
  lost: false,
  seed: 42,
};

async function openSavedMenu(page, baseURL) {
  await page.addInitScript(
    (save) => localStorage.setItem('enime-mech-v1', JSON.stringify(save)),
    checkpoint,
  );
  await page.goto(baseURL);
  await expect(page.locator('#pilot-turntable')).toHaveAttribute('data-portrait-ready', 'true');
  await expect(page.locator('#continue')).toBeVisible();
}

async function verifyMenuBounds(page, minimumTapHeight = 0, bottomInset = 0) {
  const layout = await page.evaluate(() => {
    const viewport = window.visualViewport;
    const bounds = (id) => document.getElementById(id).getBoundingClientRect();
    const buttons = ['start', 'continue', 'menu-map'].map((id) => {
      const rect = bounds(id);
      const center = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
      return {
        id,
        top: rect.top,
        bottom: rect.bottom,
        height: rect.height,
        clickable: center?.closest('button')?.id === id,
      };
    });
    return {
      viewport: viewport.height,
      gameHeight: bounds('game').height,
      attributionTop: bounds('gugik').top,
      paddingTop: parseFloat(getComputedStyle(document.getElementById('selection')).paddingTop),
      buttons,
    };
  });
  expect(layout.gameHeight).toBeLessThanOrEqual(layout.viewport + 1);
  for (const button of layout.buttons) {
    expect(button.top, button.id).toBeGreaterThanOrEqual(0);
    expect(button.bottom, button.id).toBeLessThanOrEqual(layout.viewport - bottomInset + 1);
    expect(button.height, button.id).toBeGreaterThanOrEqual(minimumTapHeight);
    expect(button.clickable, button.id).toBe(true);
  }
  if (bottomInset) expect(layout.buttons.at(-1).bottom).toBeLessThanOrEqual(layout.attributionTop);
  return layout;
}

async function openMap(page, touch = false) {
  if (touch) await page.locator('#menu-map').tap();
  else await page.locator('#menu-map').click();
  await expect(page.locator('.campaign-board')).toBeVisible();
  await expect(page.locator('.campaign-pin.active')).toHaveText('Kraków');
  await page.locator('#close-map').click();
  await expect(page.locator('#menu-map')).toBeVisible();
}

// Desktop browser engines cannot report native iOS installation mode. Exercise
// the shipped rule in CSSOM while retaining its coarse-pointer condition.
async function activateInstalledMedia(page, mode) {
  const active = await page.evaluate((value) => {
    if (matchMedia(`(display-mode: ${value}) and (pointer: coarse)`).matches) return true;
    for (const sheet of document.styleSheets) {
      for (const rule of sheet.cssRules) {
        if (rule instanceof CSSMediaRule && rule.conditionText.includes(`display-mode: ${value}`)) {
          rule.media.mediaText = '(pointer: coarse)';
          return matchMedia(rule.conditionText).matches;
        }
      }
    }
    return false;
  }, mode);
  expect(active).toBe(true);
}

for (const mode of ['standalone', 'fullscreen']) {
  test(`installed mobile menu: ${mode}, safe area and changing viewport`, async ({
    browser,
    baseURL,
  }, testInfo) => {
    const context = await browser.newContext(devices['iPhone 16']);
    try {
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await cdp.send('Emulation.setEmulatedMedia', {
        features: [{ name: 'display-mode', value: mode }],
      });
      await cdp.send('Emulation.setSafeAreaInsetsOverride', {
        insets: { top: 59, bottom: 34, left: 0, right: 0 },
      });
      await openSavedMenu(page, baseURL);
      await activateInstalledMedia(page, mode);
      // Model a stale large viewport minimum independently of the current dynamic viewport.
      await page.addStyleTag({ content: '#game { min-height: 952px; }' });
      for (const height of [852, 740, 640, 852]) {
        await page.setViewportSize({ width: 393, height });
        const layout = await verifyMenuBounds(page, 44, 34);
        expect(layout.paddingTop).toBeGreaterThanOrEqual(59);
        await openMap(page, true);
        await page.screenshot({ path: testInfo.outputPath(`${mode}-${height}.png`) });
      }
    } finally {
      await context.close();
    }
  });
}

test('Android browser menu remains accessible during viewport resize', async ({
  browser,
  baseURL,
}, testInfo) => {
  const context = await browser.newContext(devices['Pixel 7']);
  try {
    const page = await context.newPage();
    await openSavedMenu(page, baseURL);
    for (const height of [850, 700, 850]) {
      await page.setViewportSize({ width: 412, height });
      await verifyMenuBounds(page);
      await openMap(page, true);
      await page.screenshot({ path: testInfo.outputPath(`android-${height}.png`) });
    }
  } finally {
    await context.close();
  }
});

test('desktop menu retains regular layout and map access', async ({ page, baseURL }, testInfo) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await openSavedMenu(page, baseURL);
  await verifyMenuBounds(page);
  await openMap(page);
  await page.screenshot({ path: testInfo.outputPath('desktop.png') });
});

test('WebKit iPhone profile preserves mobile browser menu and map access', async ({
  baseURL,
}, testInfo) => {
  const browser = await webkit.launch({ executablePath: webkit.executablePath(), args: [] });
  try {
    const context = await browser.newContext(devices['iPhone 16']);
    const page = await context.newPage();
    await openSavedMenu(page, baseURL);
    await page.addStyleTag({ content: '#game { min-height: 952px; }' });
    for (const height of [852, 740, 640, 852]) {
      await page.setViewportSize({ width: 393, height });
      await verifyMenuBounds(page);
      await openMap(page, true);
      await page.screenshot({ path: testInfo.outputPath(`webkit-${height}.png`) });
    }
    await activateInstalledMedia(page, 'standalone');
    await page.setViewportSize({ width: 393, height: 640 });
    await verifyMenuBounds(page, 44);
    await openMap(page, true);
    await page.screenshot({ path: testInfo.outputPath('webkit-standalone-640.png') });
  } finally {
    await browser.close();
  }
});
