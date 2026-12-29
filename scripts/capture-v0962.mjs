import { chromium } from '@playwright/test';
import fs from 'node:fs';
const tag = process.argv[2] ?? 'before';
const output = `artifacts/v0.9.6.2/${tag}`;
fs.mkdirSync(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11'],
});
const reports = [];
async function record(name, distance, duration, steering) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://localhost:5173');
  await page.waitForFunction(
    () => !document.querySelector('#start').disabled,
    {},
    { timeout: 90000 },
  );
  await page.evaluate((d) => window.enimeTestScenario('route', d), distance);
  await page.waitForFunction(() => window.enime?.cameraTelemetry && window.enime.time > 0.1);
  await page.evaluate(
    ({ fps, preferredCodec, bitRate, manual }) => {
      const canvas = document.querySelector('#game > canvas');
      const stream = canvas.captureStream(manual ? 0 : fps);
      const track = stream.getVideoTracks()[0];
      let nextCapture = 0;
      const mimeType = [
        preferredCodec,
        'video/webm;codecs=vp8',
        'video/webm;codecs=vp9',
        'video/webm',
      ]
        .filter(Boolean)
        .find((t) => MediaRecorder.isTypeSupported(t));
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: bitRate });
      const chunks = [],
        rows = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      const started = performance.now();
      let handle;
      function sample(now) {
        if (manual && now >= nextCapture) {
          track.requestFrame();
          nextCapture = now + 1000 / fps - 0.25;
        }
        const m = window.enime;
        rows.push({
          elapsed: now - started,
          distance: m.distance,
          time: m.time,
          model: m.model,
          armor: m.armor,
          ...m.cameraTelemetry,
          frameTime: m.p50,
          projectiles: m.projectiles,
          projectilePresentation: m.projectilePresentation,
          gait: m.gait,
          bodyYaw: m.bodyYaw,
          lane: window.enimeSnapshot().lane,
        });
        handle = requestAnimationFrame(sample);
      }
      handle = requestAnimationFrame(sample);
      window.cameraCapture = {
        recorder,
        chunks,
        rows,
        stream,
        stop: () => cancelAnimationFrame(handle),
        started,
      };
      recorder.start();
    },
    {
      fps: Number(process.env.ENIME_CAPTURE_FPS ?? 60),
      preferredCodec: process.env.ENIME_CAPTURE_CODEC ?? '',
      bitRate: Number(process.env.ENIME_CAPTURE_BITRATE ?? 4000000),
      manual: process.env.ENIME_CAPTURE_MANUAL === '1',
    },
  );
  await page.screenshot({ path: `${output}/${name}-start.png` });
  const start = Date.now();
  if (steering)
    for (let i = 0; i < 8; i++) {
      const key = i % 2 ? 'ArrowRight' : 'ArrowLeft';
      await page.keyboard.down(key);
      await page.waitForTimeout(650);
      await page.keyboard.up(key);
      await page.waitForTimeout(300);
    }
  if (name.startsWith('dragon-')) {
    await page.waitForTimeout(7000);
    await page.screenshot({ path: `${output}/${name}-mid.png` });
  }
  await page.waitForTimeout(Math.max(0, duration - (Date.now() - start)));
  await page.screenshot({ path: `${output}/${name}-end.png` });
  const result = await page.evaluate(async () => {
    const c = window.cameraCapture;
    c.stop();
    const elapsed = performance.now() - c.started;
    await new Promise((resolve) => {
      c.recorder.onstop = resolve;
      c.recorder.stop();
    });
    c.stream.getTracks().forEach((t) => t.stop());
    const blob = new Blob(c.chunks, { type: c.recorder.mimeType });
    const data = await new Promise((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.readAsDataURL(blob);
    });
    return { data, rows: c.rows, elapsed, mimeType: c.recorder.mimeType };
  });
  const extension = result.mimeType.startsWith('video/mp4') ? 'mp4' : 'webm';
  fs.writeFileSync(
    `${output}/${name}.${extension}`,
    Buffer.from(result.data.split(',')[1], 'base64'),
  );
  fs.writeFileSync(
    `${output}/${name}-telemetry.json`,
    JSON.stringify({ elapsed: result.elapsed, rows: result.rows, errors }, null, 2),
  );
  const rows = result.rows,
    jumps = rows.slice(1).map((r, i) => Math.abs(r.pilotY - rows[i].pilotY) * 844);
  const occ = rows.map((r) => r.occupancy);
  reports.push({
    name,
    elapsedMs: result.elapsed,
    mimeType: result.mimeType,
    requestedFps: Number(process.env.ENIME_CAPTURE_FPS ?? 60),
    frames: rows.length,
    fps: (rows.length * 1000) / result.elapsed,
    maximumPilotJumpPx: Math.max(...jumps),
    occupancy: [Math.min(...occ), Math.max(...occ)],
    corrections: rows.reduce((n, r) => n + (r.corrections?.length ?? 0), 0),
    errors,
  });
  await page.close();
}
try {
  const only = process.env.ENIME_CAPTURE_SCENARIO;
  if (!only || only === 'straight-strafe') await record('straight-strafe', 60, 12000, true);
  if (!only || only === 'dragon-turn') await record('dragon-turn', 224, 23000, false);
  if ((!only || only === 'dragon-early') && tag !== 'before')
    await record('dragon-early', 210, 15000, false);
  if (!only || only === 'slope-fire') await record('slope-fire', 310, 12000, false);
} finally {
  await browser.close();
  fs.writeFileSync(`${output}/summary.json`, JSON.stringify(reports, null, 2));
  console.log(reports);
}
