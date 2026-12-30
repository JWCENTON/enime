import { chromium } from '@playwright/test';
import fs from 'node:fs';

const root = 'artifacts/v0.9.8.3/videos';
const tag = process.env.ENIME_RECORD_TAG ?? 'wawel-v0983-final-real-time';
const trace = JSON.parse(fs.readFileSync(root + '/' + tag + '.json', 'utf8'));
const lastClaim = trace.rows.find((r) => r.claimed === 4);
const fireEnd = trace.rows.find((r) => r.event.some((e) => e.phase === 'COMPLETE'));
if (!lastClaim || !fireEnd) throw Error('Missing reward/fire window');
const start = Math.max(0, lastClaim.elapsed / 1000 - 5),
  end = fireEnd.elapsed / 1000;
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
});
try {
  const page = await browser.newPage();
  await page.route('http://localhost:5173/__video-inspection', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }),
  );
  await page.goto('http://localhost:5173/__video-inspection');
  const result = await page.evaluate(
    async ({ tag, start, end }) => {
      const video = document.createElement('video');
      video.muted = true;
      video.preload = 'auto';
      video.src = '/artifacts/v0.9.8.3/videos/' + tag + '.webm';
      document.body.append(video);
      await new Promise((resolve, reject) => {
        video.onloadedmetadata = resolve;
        video.onerror = () => reject(video.error?.message);
      });
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const samples = [];
      for (let time = start; time <= end; time += 0.1) {
        await new Promise((resolve) => {
          video.onseeked = resolve;
          video.currentTime = time;
        });
        ctx.drawImage(video, 0, 0);
        const bytes = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let hash = 2166136261;
        for (let i = 0; i < bytes.length; i++) hash = Math.imul(hash ^ bytes[i], 16777619);
        samples.push({ time, hash: hash >>> 0 });
      }
      return { samples, width: canvas.width, height: canvas.height };
    },
    { tag, start, end },
  );
  let duplicate = 0,
    longest = 0,
    run = 0;
  for (let i = 1; i < result.samples.length; i++) {
    if (result.samples[i].hash === result.samples[i - 1].hash) {
      duplicate++;
      run++;
      longest = Math.max(longest, run);
    } else run = 0;
  }
  const summary = {
    start,
    end,
    samples: result.samples.length,
    duplicate,
    longestUnchangedSeconds: longest * 0.1,
    width: result.width,
    height: result.height,
  };
  fs.writeFileSync(
    root + '/' + tag + '-decoded-samples.json',
    JSON.stringify({ summary, ...result }, null, 2),
  );
  console.log(summary);
} finally {
  await browser.close();
}
