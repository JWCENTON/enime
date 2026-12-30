import { chromium } from '@playwright/test';
import fs from 'node:fs';
const directory = 'artifacts/v0.9.8.4/pre-dragon';
fs.mkdirSync(directory, { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
try {
  for (const record of [false, true])
    for (const lane of [-2.4, 2.4, 0]) {
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 1,
      });
      await page.addInitScript(() => localStorage.setItem('enime-reward-tutorial-v1', 'yes'));
      await page.goto('http://localhost:5173');
      await page.waitForFunction(() => typeof window.enimeTestScenario === 'function');
      for (const warm of [false, true]) {
        await page.evaluate((lane) => window.enimeTestScenario('reward-dragon', lane), lane);
        const result = await page.evaluate(
          async ({ record, lane }) => {
            const rows = [],
              tasks = [],
              start = performance.now();
            const observer = new PerformanceObserver((list) =>
              tasks.push(
                ...list.getEntries().map((e) => ({ start: e.startTime, duration: e.duration })),
              ),
            );
            observer.observe({ entryTypes: ['longtask'] });
            let recorder, stream;
            const chunks = [];
            if (record) {
              stream = document.querySelector('#game > canvas').captureStream(30);
              recorder = new MediaRecorder(stream, {
                mimeType: 'video/webm;codecs=vp8',
                videoBitsPerSecond: 2500000,
              });
              recorder.ondataavailable = (e) => {
                if (e.data.size) chunks.push(e.data);
              };
              recorder.start(1000);
            }
            let held = '';
            await new Promise((resolve) => {
              function tick(now) {
                const m = window.enime,
                  s = window.enimeSnapshot();
                if (m?.distance >= 131) {
                  const warning = s.threats.find((t) => t.laser?.phase === 'WARNING');
                  const lock = warning?.laser?.target;
                  const lockedLane =
                    lock &&
                    s.lane +
                      (lock.x - m.worldPosition.x) * -s.forward.z +
                      (lock.z - m.worldPosition.z) * s.forward.x;
                  const desired =
                    lockedLane !== undefined && Math.abs(lockedLane - s.lane) < 1.1
                      ? lockedLane > 0
                        ? -2.8
                        : 2.8
                      : lane;
                  const key =
                    desired - s.lane > 0.15
                      ? 'ArrowRight'
                      : desired - s.lane < -0.15
                        ? 'ArrowLeft'
                        : '';
                  if (key !== held) {
                    if (held) window.dispatchEvent(new KeyboardEvent('keyup', { key: held }));
                    if (key) window.dispatchEvent(new KeyboardEvent('keydown', { key }));
                    held = key;
                  }
                  rows.push({
                    elapsed: now - start,
                    distance: m.distance,
                    time: m.time,
                    frameMs: m.rawFrameMs,
                    steps: m.simulationSteps,
                    simulationMs: m.simulationMs,
                    renderingMs: m.renderingMs,
                    claimed: m.claimedCount,
                    event: structuredClone(m.environmentEvents),
                    hp: m.hp,
                    enemies: m.enemies,
                    preparationMs: m.preparationMs,
                    warning: s.threats.filter((t) => t.laser?.phase === 'WARNING').length,
                  });
                  if (
                    m.environmentEvents?.some((e) => e.phase === 'COMPLETE') ||
                    now - start > 45000 ||
                    m.sessionState === 'GAME_OVER'
                  ) {
                    resolve();
                    return;
                  }
                }
                requestAnimationFrame(tick);
              }
              requestAnimationFrame(tick);
            });
            if (held) window.dispatchEvent(new KeyboardEvent('keyup', { key: held }));
            observer.disconnect();
            let data;
            if (recorder) {
              await new Promise((resolve) => {
                recorder.onstop = resolve;
                recorder.stop();
              });
              stream.getTracks().forEach((t) => t.stop());
              data = await new Promise((resolve) => {
                const f = new FileReader();
                f.onload = () => resolve(f.result);
                f.readAsDataURL(new Blob(chunks, { type: recorder.mimeType }));
              });
            }
            return {
              rows,
              tasks,
              data,
              resources: performance.getEntriesByType('resource').map((e) => ({
                name: e.name,
                start: e.startTime,
                duration: e.duration,
                bytes: e.transferSize,
              })),
              marks: performance
                .getEntriesByType('mark')
                .map((e) => ({ name: e.name, start: e.startTime })),
            };
          },
          { record, lane },
        );
        const tag =
          (record ? 'recorded' : 'unrecorded') + '-' + lane + '-' + (warm ? 'warm' : 'cold');
        if (result.data)
          fs.writeFileSync(
            directory + '/' + tag + '.webm',
            Buffer.from(result.data.split(',')[1], 'base64'),
          );
        delete result.data;
        fs.writeFileSync(directory + '/' + tag + '.json', JSON.stringify(result, null, 2));
        const ordered = result.rows.map((r) => r.frameMs).sort((a, b) => a - b);
        console.log(tag, {
          frames: ordered.length,
          p95: ordered[Math.floor(ordered.length * 0.95)],
          p99: ordered[Math.floor(ordered.length * 0.99)],
          max: ordered.at(-1),
          claimed: result.rows.at(-1)?.claimed,
          event: result.rows.at(-1)?.event,
        });
      }
      await page.close();
    }
} finally {
  await browser.close();
}
