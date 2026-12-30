import assert from 'node:assert/strict';
import { ProjectileCombatSystem } from '../../src/systems/projectile-combat-system.ts';
import { IskraLaserSystem } from '../../src/systems/iskra-laser-system.ts';
import { straightWorld } from '../../src/world/world-space.ts';
const world = straightWorld(100);
function guardian() {
  return {
    id: 1,
    kind: 'heavy',
    bossPart: 'guardian',
    x: 0,
    y: 1.5,
    z: -10,
    hp: 130,
    max: 130,
    headingYaw: 0,
    age: 0,
    readable: 3,
    radius: 1.8,
    vx: 0,
    vy: 0,
    vz: 0,
  };
}
for (const fps of [15, 30, 60, 120]) {
  const t = guardian(),
    system = new ProjectileCombatSystem();
  const frame = {
    player: { x: 0, y: 1, z: 0 },
    world,
    previous: new Map([[t.id, { ...t }]]),
    threats: [t],
    barriers: [],
    level: 1,
    wawel: true,
    nearby: () => [t],
    effect: () => {},
  };
  const fire = (x, from = 0, direction = -30) => {
    let shots = [
      {
        x,
        y: 1,
        z: from,
        power: 10,
        vx: 0,
        vy: 0,
        vz: direction,
        penetration: 2,
        remainingRange: 65,
      },
    ];
    for (let n = 0; n < fps * 2 && shots.length; n++) shots = system.advance(shots, 1 / fps, frame);
  };
  for (let n = 0; n < 5; n++) fire(0.55);
  assert.equal(t.hp, 130, 'armor cannot lose health');
  fire(0);
  assert.equal(t.hp, 120, 'front eye is exposed');
  fire(0, -20, 30);
  assert.equal(t.hp, 120, 'rear shot cannot hit eye');
}
for (const dodge of [false, true]) {
  const t = guardian(),
    laser = new IskraLaserSystem();
  let hits = 0;
  const frame = {
    playerCenter: { x: 0, y: 1, z: 0 },
    forward: { x: 0, y: 0, z: -1 },
    world,
    routeDistanceMeters: 100,
    routeLengthMeters: 100,
    threats: [t],
  };
  for (let n = 0; n < 120; n++) {
    t.age = n / 60;
    if (dodge && n > 30) frame.playerCenter.x = 2;
    laser.advance(frame, () => hits++);
  }
  assert.equal(hits, dodge ? 0 : 1);
}
console.log(
  'PASS: armor and direct eye, rear prevention at 15/30/60/120 FPS, laser pulse and dodge',
);
