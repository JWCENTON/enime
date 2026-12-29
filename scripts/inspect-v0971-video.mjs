import { chromium } from '@playwright/test';
import fs from 'node:fs';
const root = 'artifacts/v0.9.7.1/videos';
const tag = process.env.ENIME_RECORD_TAG ?? 'wawel-real-time';
const times =
  tag === 'wawel-real-time'
    ? [2, 12, 35, 70, 99.8, 100.6, 101.2, 102, 121, 160, 220, 244, 265, 270]
    : [2, 12, 35, 70, 85];
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.goto('http://localhost:5173');
const frames = await page.evaluate(
  async ({ tag, times }) => {
    const video = document.createElement('video');
    video.muted = true;
    video.preload = 'auto';
    video.src = '/artifacts/v0.9.7.1/videos/' + tag + '.webm';
    document.body.replaceChildren(video);
    await new Promise((resolve, reject) => {
      video.onloadedmetadata = resolve;
      video.onerror = () => reject(video.error?.message);
    });
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    const frames = [];
    for (const time of times) {
      await new Promise((resolve) => {
        video.onseeked = resolve;
        video.currentTime = time;
      });
      ctx.drawImage(video, 0, 0);
      frames.push({ time, data: canvas.toDataURL('image/png') });
    }
    return frames;
  },
  { tag, times },
);
for (const f of frames)
  fs.writeFileSync(
    root + '/' + (tag === 'wawel-real-time' ? '' : tag + '-') + 'decoded-' + f.time + '.png',
    Buffer.from(f.data.split(',')[1], 'base64'),
  );
console.log(
  'Decoded actual video frames:',
  frames.map((f) => f.time),
);
await browser.close();
