import assert from 'node:assert/strict';
import { iskra, iskraCombatActive } from '../../src/config/iskra.ts';
import { ProjectileCombatSystem } from '../../src/systems/projectile-combat-system.ts';
import { WorldSpace } from '../../src/world/world-space.ts';
import { Route, footprint } from '../../src/navigation.ts';

const route = new Route([
  { x: 0, z: 0 },
  { x: 0, z: -100 },
]);
const ground = (x, z) => -z * 0.12;
const wall = footprint(
  [
    { x: -2, z: -5 },
    { x: 2, z: -5 },
    { x: 2, z: -6 },
    { x: -2, z: -6 },
  ],
  8,
);
for (const blocked of [false, true]) {
  const world = new WorldSpace(route, ground, blocked ? [wall] : []);
  for (const altitude of [
    iskra.maxAltitude + 0.001,
    iskra.maxAltitude,
    iskra.maxAltitude - 0.001,
    1.2,
  ]) {
    const target = {
      id: 1,
      kind: 'scout',
      x: 0,
      y: ground(0, -10) + altitude,
      z: -10,
      hp: 10,
      max: 10,
    };
    const active = iskraCombatActive(target, world.surfaceHeight(target.x, target.z));
    assert.equal(active, altitude < iskra.maxAltitude);
    const system = new ProjectileCombatSystem();
    const frame = {
      player: { x: 0, y: 1, z: 0 },
      world,
      previous: new Map(),
      threats: [target],
      barriers: [],
      level: 1,
      wawel: true,
      nearby: () => [],
      effect: () => {},
    };
    let shots = [{ x: 0, y: 1, z: 0, power: 10, vx: 0, vy: 0, vz: -30, remainingRange: 65 }];
    for (let i = 0; i < 60 && shots.length; i++) shots = system.advance(shots, 1 / 60, frame);
    assert.equal(target.hp, active && !blocked ? 0 : 10);
  }
}
console.log('PASS: shared approach cutoff, first active shot, slope and wall occlusion');
