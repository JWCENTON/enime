import { chromium } from '@playwright/test';
import fs from 'node:fs';
const directory = 'artifacts/v0.9.8.10/videos';
const tag = process.env.ENIME_RECORD_TAG ?? 'wawel-v09810-final';
fs.mkdirSync(directory, { recursive: true });
fs.mkdirSync('artifacts/v0.9.8.10/screenshots', { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
const recordReplay = process.env.ENIME_RECORD_REPLAY === '1';
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
  ...(recordReplay && { recordVideo: { dir: directory, size: { width: 390, height: 844 } } }),
});
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
try {
  await page.goto('http://localhost:5173');
  await page.waitForFunction(
    () => !document.querySelector('#start').disabled,
    {},
    { timeout: 90000 },
  );
  await page.click('#kai');
  await page.screenshot({ path: 'artifacts/v0.9.8.10/screenshots/flow-menu.png' });
  await page.click('#menu-map');
  await page.screenshot({ path: 'artifacts/v0.9.8.10/screenshots/flow-polska.png' });
  await page.click('.campaign-action');
  await page.screenshot({ path: 'artifacts/v0.9.8.10/screenshots/flow-krakow.png' });
  await page.click('.campaign-action');
  await page.click('#skip-intro');
  await page.waitForFunction(() => window.enime?.time > 0.1);
  await page.evaluate(() => {
    const canvas = document.querySelector('#game > canvas'),
      stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp8',
      videoBitsPerSecond: 2500000,
    });
    const longTasks = [];
    const observer = new PerformanceObserver((list) =>
      longTasks.push(
        ...list.getEntries().map((e) => ({ start: e.startTime, duration: e.duration })),
      ),
    );
    observer.observe({ entryTypes: ['longtask'] });
    const chunks = [],
      rows = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    const start = performance.now();
    let handle;
    function sample(now) {
      const m = window.enime;
      rows.push({
        elapsed: now - start,
        time: m.time,
        distance: m.distance,
        hp: m.hp,
        lives: m.lives,
        enemies: m.enemies,
        visible: m.visibleEnemies,
        occupancy: m.occupancy,
        event: structuredClone(m.environmentEvents),
        drawCalls: m.drawCalls,
        triangles: m.triangles,
        frameMs: m.rawFrameMs,
        steps: m.simulationSteps,
        simulationMs: m.simulationMs,
        renderingMs: m.renderingMs,
        preparationMs: m.preparationMs,
        claimed: m.claimedCount,
        boost: m.temporaryBoosts,
        shots: m.shots,
        weapon: m.weapon,
        projectiles: m.projectiles,
        guardian: m.guardianHp,
        guardianDefeat: m.guardianDefeat,
        finale: m.projectilePresentation?.finale,
        resultVisible: !document.querySelector('#complete').hidden,
      });
      handle = requestAnimationFrame(sample);
    }
    handle = requestAnimationFrame(sample);
    recorder.start(1000);
    window.sliceCapture = {
      recorder,
      chunks,
      rows,
      stream,
      stop: () => cancelAnimationFrame(handle),
      start,
      longTasks,
      observer,
    };
  });
  const duration = Number(process.env.ENIME_RECORD_SECONDS ?? 70) * 1000;
  const start = Date.now();
  let prior = '';
  let capturedTower = false;
  while (Date.now() - start < duration) {
    if (await page.locator('#tutorial-ok').isVisible()) await page.click('#tutorial-ok');
    const decision = await page.evaluate((finalReward) => {
      const m = window.enime,
        s = window.enimeSnapshot();
      const choice =
        s.barriers.find(
          (t) =>
            t.distanceMeters >= 230 &&
            t.distanceMeters - s.distance > -0.9 &&
            t.distanceMeters - s.distance < 20 &&
            t.reward === finalReward,
        ) ??
        s.barriers.find(
          (t) =>
            t.distanceMeters - s.distance > -0.9 &&
            t.distanceMeters - s.distance < 20 &&
            t.reward === 'boost-shield',
        ) ??
        s.barriers.find(
          (t) => t.distanceMeters - s.distance > -0.9 && t.distanceMeters - s.distance < 20,
        );
      const nearby = s.threats
        .map((t) => ({
          x: (t.x - m.worldPosition.x) * -s.forward.z + (t.z - m.worldPosition.z) * s.forward.x,
          z: (t.x - m.worldPosition.x) * s.forward.x + (t.z - m.worldPosition.z) * s.forward.z,
        }))
        .filter((t) => t.z > 0 && t.z < 27 && Math.abs(t.x) < 4)
        .sort((a, b) => a.z - b.z);
      const guardian = s.threats.find((t) => t.bossPart === 'guardian' && t.hp > 0);
      const eye = guardian && {
        x: guardian.x + Math.sin(guardian.headingYaw ?? 0) * 1.055,
        z: guardian.z + Math.cos(guardian.headingYaw ?? 0) * 1.055,
      };
      const warning = s.threats.find((t) => t.laser?.phase === 'WARNING');
      const lock = warning?.laser?.target;
      const lockedLane =
        lock &&
        s.lane +
          (lock.x - m.worldPosition.x) * -s.forward.z +
          (lock.z - m.worldPosition.z) * s.forward.x;
      const dodge =
        lockedLane !== undefined && Math.abs(lockedLane - s.lane) < 1.1
          ? lockedLane > 0
            ? -2.8
            : 2.8
          : undefined;
      const target =
        dodge ??
        (s.distance > 60 && s.distance < 72
          ? 3
          : eye
            ? s.lane -
              0.214 +
              (eye.x - m.worldPosition.x) * -s.forward.z +
              (eye.z - m.worldPosition.z) * s.forward.x
            : choice
              ? choice.lane
              : nearby[0]
                ? s.lane - 0.214 + nearby[0].x
                : Math.sin(m.time * 0.5) * 1.8);
      return {
        distance: s.distance,
        lane: s.lane,
        ended: m.sessionState === 'GAME_OVER' || m.sessionState === 'SECTOR_COMPLETED',
        key: target - s.lane > 0.2 ? 'ArrowRight' : target - s.lane < -0.2 ? 'ArrowLeft' : '',
      };
    }, process.env.ENIME_FINAL_REWARD ?? 'boost-double');
    if (!capturedTower && decision.distance >= 66.8 && decision.distance <= 67.4) {
      await page.screenshot({ path: 'artifacts/v0.9.8.10/screenshots/' + tag + '-kai-67m.png' });
      capturedTower = true;
    }
    const key = decision.key;
    if (key !== prior) {
      if (prior) await page.keyboard.up(prior);
      if (key) await page.keyboard.down(key);
      prior = key;
    }
    if (decision.ended) break;
    await page.waitForTimeout(100);
  }
  if (prior) await page.keyboard.up(prior);
  if (await page.evaluate(() => window.enime?.sessionState === 'SECTOR_COMPLETED')) {
    await page.locator('#complete').waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForTimeout(500);
  }
  const result = await page.evaluate(async () => {
    const c = window.sliceCapture;
    c.stop();
    await new Promise((r) => {
      c.recorder.onstop = r;
      c.recorder.stop();
    });
    c.stream.getTracks().forEach((t) => t.stop());
    const blob = new Blob(c.chunks, { type: c.recorder.mimeType });
    const data = await new Promise((r) => {
      const f = new FileReader();
      f.onload = () => r(f.result);
      f.readAsDataURL(blob);
    });
    c.observer.disconnect();
    return {
      data,
      rows: c.rows,
      elapsed: performance.now() - c.start,
      longTasks: c.longTasks,
      marks: performance
        .getEntriesByType('mark')
        .map((e) => ({ name: e.name, start: e.startTime })),
    };
  });
  fs.writeFileSync(
    directory + '/' + tag + '.webm',
    Buffer.from(result.data.split(',')[1], 'base64'),
  );
  fs.writeFileSync(
    directory + '/' + tag + '.json',
    JSON.stringify(
      {
        elapsed: result.elapsed,
        rows: result.rows,
        errors,
        longTasks: result.longTasks,
        marks: result.marks,
      },
      null,
      2,
    ),
  );
  await page.screenshot({ path: 'artifacts/v0.9.8.10/screenshots/' + tag + '-end.png' });
  if (await page.locator('#complete').isVisible()) {
    await page.click('#map');
    await page.click('.campaign-action');
    await page.screenshot({ path: 'artifacts/v0.9.8.10/screenshots/flow-completed-map.png' });
    await page.click('.campaign-action');
    await page.waitForFunction(() => window.enime?.level === 2, {}, { timeout: 30000 });
    await page.screenshot({ path: 'artifacts/v0.9.8.10/screenshots/flow-sector-2.png' });
    if (recordReplay) {
      const checkpoint = await page.evaluate(() => localStorage.getItem('enime-mech-v1'));
      await page.click('#pause');
      await page.click('#pause-map');
      await page.click('.campaign-action');
      await page.locator('.campaign-pin.done').first().click();
      await page.click('.campaign-action');
      await page.waitForFunction(() => window.enime?.level === 1);
      await page.waitForTimeout(2000);
      await page.screenshot({ path: 'artifacts/v0.9.8.10/screenshots/real-campaign-replay.png' });
      await page.click('#pause');
      await page.click('#exit-game');
      await page.locator('#selection').waitFor();
      const restored = await page.evaluate(() => localStorage.getItem('enime-mech-v1'));
      if (restored !== checkpoint) throw Error('Replay changed the active campaign checkpoint');
      fs.writeFileSync(
        directory + '/' + tag + '-replay.json',
        JSON.stringify({ checkpoint, restored }),
      );
      await page.click('#nova');
      await page.screenshot({ path: 'artifacts/v0.9.8.10/screenshots/flow-changed-pilot.png' });
      await page.click('#continue');
      await page.waitForFunction(() => window.enime?.level === 2);
    }
    await page.click('#pause');
    await page.click('#exit-game');
    await page.screenshot({ path: 'artifacts/v0.9.8.10/screenshots/flow-exit.png' });
    await page.reload();
    await page.waitForFunction(
      () => !document.querySelector('#start').disabled,
      {},
      { timeout: 90000 },
    );
    await page.click('#continue');
    await page.waitForFunction(() => window.enime?.level === 2);
    await page.screenshot({ path: 'artifacts/v0.9.8.10/screenshots/flow-resume.png' });
  }
  console.log({
    frames: result.rows.length,
    elapsed: result.elapsed,
    last: result.rows.at(-1),
    errors,
  });
} finally {
  const video = page.video();
  if (video) {
    await page.close();
    await video.saveAs(directory + '/' + tag + '-ui.webm');
  }
  await browser.close();
}
