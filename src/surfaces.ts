import * as THREE from 'three';
export function surfaceTexture(kind: 'asphalt' | 'stone' | 'grass' | 'facade') {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d')!;
  const colors = { asphalt: '#56616a', stone: '#a69682', grass: '#647b4c', facade: '#c7b9a1' };
  c.fillStyle = colors[kind];
  c.fillRect(0, 0, 256, 256);
  let seed = 217;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 11000; i++) {
    c.fillStyle = i % 2 ? '#ffffff0d' : '#10202b17';
    c.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 2, 1 + rnd() * 2);
  }
  if (kind === 'asphalt') {
    c.strokeStyle = '#29343d85';
    c.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      let x = rnd() * 256,
        y = rnd() * 256;
      c.beginPath();
      c.moveTo(x, y);
      for (let n = 0; n < 5; n++) {
        x += (rnd() - 0.5) * 18;
        y += rnd() * 15;
        c.lineTo(x, y);
      }
      c.stroke();
    }
  }
  if (kind === 'stone' || kind === 'facade') {
    c.strokeStyle = '#504c4560';
    c.lineWidth = 2;
    for (let y = 0; y < 256; y += 24) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(256, y);
      c.stroke();
      for (let x = y % 48 ? 16 : 0; x < 256; x += 32) {
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x, y + 24);
        c.stroke();
      }
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = normalCanvas.height = 256;
  const nc = normalCanvas.getContext('2d')!,
    data = nc.createImageData(256, 256),
    source = c.getImageData(0, 0, 256, 256).data;
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      const i = (y * 256 + x) * 4,
        dx = source[(y * 256 + ((x + 1) % 256)) * 4] - source[(y * 256 + ((x + 255) % 256)) * 4],
        dy = source[(((y + 1) % 256) * 256 + x) * 4] - source[(((y + 255) % 256) * 256 + x) * 4];
      data.data[i] = 128 - dx * 0.4;
      data.data[i + 1] = 128 + dy * 0.4;
      data.data[i + 2] = 255;
      data.data[i + 3] = 255;
    }
  nc.putImageData(data, 0, 0);
  const normal = new THREE.CanvasTexture(normalCanvas);
  normal.wrapS = normal.wrapT = THREE.RepeatWrapping;
  return { map, normalMap: normal, normalScale: new THREE.Vector2(0.35, 0.35) };
}
