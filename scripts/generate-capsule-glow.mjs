import fs from 'node:fs';

/** Shared, neutral radial alpha atlas. Categories apply color in the renderer. */
const size = 32;
const rgba = [];
for (let y = 0; y < size; y++) {
  for (let x = 0; x < size; x++) {
    const radius = Math.hypot((x + 0.5) / size - 0.5, (y + 0.5) / size - 0.5) * 2;
    rgba.push(255, 255, 255, Math.round(140 * Math.max(0, 1 - radius) ** 2));
  }
}
fs.writeFileSync('assets/textures/capsule-glow-v0983.json', JSON.stringify({ size, rgba }));
