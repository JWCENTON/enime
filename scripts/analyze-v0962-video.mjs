import { chromium } from '@playwright/test';
import fs from 'node:fs';
const root = 'artifacts/v0.9.6.2';
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const output = [];
const tags = process.argv.slice(2).length ? process.argv.slice(2) : ['before', 'release'];
try {
  for (const tag of tags) {
    for (const name of [
      'straight-strafe',
      'dragon-turn',
      'slope-fire',
      ...(tag === 'before' ? [] : ['dragon-early']),
    ]) {
      const base = root + '/' + tag + '/' + name;
      const extension = fs.existsSync(base + '.mp4') ? 'mp4' : 'webm';
      const file = base + '.' + extension;
      if (!fs.existsSync(file)) continue;
      const encoded = fs.readFileSync(file).toString('base64');
      const report = await page.evaluate(
        async ({ data, extension }) => {
          const video = document.createElement('video');
          video.muted = true;
          video.playsInline = true;
          document.body.replaceChildren(video);
          document.body.style.margin = '0';
          video.src = URL.createObjectURL(
            new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], {
              type: 'video/' + extension,
            }),
          );
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          let previous,
            unique = 0,
            callbacks = 0,
            presented = 0,
            lastTime = 0,
            still;
          video.playbackRate = 0.5;
          await new Promise((resolve, reject) => {
            const timeout = setTimeout(() => reject(new Error('Video decode timed out')), 120000);
            video.onerror = () => {
              clearTimeout(timeout);
              reject(video.error?.message);
            };
            video.onended = () => {
              clearTimeout(timeout);
              resolve();
            };
            function sample(_now, metadata) {
              if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;
              }
              ctx.drawImage(video, 0, 0);
              const pixels = new Uint32Array(
                ctx.getImageData(0, 0, canvas.width, canvas.height).data.buffer,
              );
              if (!previous || pixels.some((value, index) => value !== previous[index])) unique++;
              previous = pixels;
              callbacks++;
              presented = metadata.presentedFrames;
              lastTime = metadata.mediaTime;
              if (!still && lastTime >= 7) {
                still = canvas.toDataURL('image/png');
              }
              if (!video.ended) video.requestVideoFrameCallback(sample);
            }
            video.requestVideoFrameCallback(sample);
            video.play().catch(reject);
          });
          const duration = Number.isFinite(video.duration) ? video.duration : lastTime;
          URL.revokeObjectURL(video.src);
          video.remove();
          return {
            unique,
            callbacks,
            presented,
            lastTime,
            duration,
            uniqueFps: unique / duration,
            still,
          };
        },
        { data: encoded, extension },
      );
      if (report.still)
        fs.writeFileSync(
          root + '/' + tag + '/' + name + '-decoded.png',
          Buffer.from(report.still.split(',')[1], 'base64'),
        );
      delete report.still;
      output.push({ tag, name, ...report });
      console.log(output.at(-1));
      fs.writeFileSync(
        root + '/video-analysis-' + tags.join('-') + '.json',
        JSON.stringify(output, null, 2),
      );
    }
  }
} finally {
  await browser.close();
}
