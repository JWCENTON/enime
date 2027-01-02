import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { alejaProps, createAlejaWorld } from '../src/world/aleja-geography.ts';
const world = createAlejaWorld(),
  length = world.route.length;
const width = 320,
  height = 3072,
  raw = Buffer.alloc(height * (width * 3 + 1));
const lamps = alejaProps
  .filter((p) => p.kind === 'lamp')
  .map((p) => {
    const f = world.route.frame(p.distance);
    const lateral = (p.x - f.x) * Math.cos(f.angle) + (p.z - f.z) * Math.sin(f.angle);
    return { d: p.distance, l: lateral * 0.81 };
  });
const clamp = (x) => Math.min(1, Math.max(0, x));
const band = (x, w) => clamp((w + 0.045 - Math.abs(x)) / 0.09);
for (let j = 0; j < height; j++) {
  const d = (256 * (j + 0.5)) / height,
    near = lamps.filter((p) => Math.abs(p.d - d) < 4);
  for (let i = 0; i < width; i++) {
    const x = ((i + 0.5) * 20) / width - 10,
      y = d - length - 6;
    let warm = 0;
    for (const p of near) {
      const q = ((d - p.d) / 3.65) ** 2 + ((x - p.l) / 2.35) ** 2;
      warm += 0.88 * clamp(1 - q) ** 3;
    }
    const r = Math.hypot(x, y),
      a = Math.atan2(x, y);
    const f = (Math.abs((((a * 5) / (2 * Math.PI) + 5.5) % 1) - 0.5) * Math.PI * 2) / 5;
    const star = (4.55 * Math.cos(1.25663706)) / Math.cos(1.25663706 - f);
    const inlay = Math.max(
      band(r - 6.65, 0.085),
      band(r - 6.22, 0.04),
      band(r - 5.22, 0.055),
      band(r - star, 0.115),
      band(r - 0.76, 0.075),
      band(r - 5.72, 0.23) * band(Math.sin(a * 30), 0.22),
    );
    const cool = Math.max(
      band(r - 7, 0.045) * clamp(5 * Math.cos(a * 5)),
      band(Math.abs(x) - 8, 0.06) * clamp((d - length + 10) / 5) * clamp((length + 18 - d) / 4),
    );
    const k = j * (width * 3 + 1) + 1 + 3 * i;
    raw[k] = Math.min(255, 176 * warm + 165 * inlay + 19 * cool);
    raw[k + 1] = Math.min(255, 131 * warm + 116 * inlay + 168 * cool);
    raw[k + 2] = Math.min(255, 74 * warm + 53 * inlay + 191 * cool);
  }
}
function chunk(type, data) {
  const b = Buffer.alloc(data.length + 12);
  b.writeUInt32BE(data.length);
  b.write(type, 4);
  data.copy(b, 8);
  b.writeUInt32BE(crc32(b.subarray(4, -4)), b.length - 4);
  return b;
}
const hdr = Buffer.alloc(13);
hdr.writeUInt32BE(width);
hdr.writeUInt32BE(height, 4);
hdr[8] = 8;
hdr[9] = 2;
writeFileSync(
  new URL('../assets/textures/aleja-court.png', import.meta.url),
  Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', hdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]),
);
