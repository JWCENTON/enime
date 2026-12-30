import { scenarioSimulation, scenario } from '../fixtures-simulation.mjs';
import assert from 'node:assert/strict';
import { Route, footprint } from '../../src/navigation.ts';
import { WorldSpace } from '../../src/world/world-space.ts';
import { geographicWorld } from '../../src/world/geography.ts';
import { advanceProjectile, projectileVelocity } from '../../src/physics/projectile-system.ts';
import { distance, add, scale } from '../../src/physics/vector.ts';
import { updateFlight } from '../../src/ai/drone-ai.ts';
import { AimController } from '../../src/physics/aim-controller.ts';
import { DroneGrid } from '../../src/drone-grid.ts';
import { sampleContactShadow } from '../../src/world/contact-shadow.ts';
import { SimulationClock } from '../../src/core/simulation-clock.ts';
import { SaveGameService, decodeSave } from '../../src/persistence/save-game-service.ts';
import { initialProgression } from '../../src/progression.ts';
import { routeLengthMeters } from '../../src/route-metrics.ts';

const routes = {
  straight: [
    { x: 0, z: 0 },
    { x: 0, z: -60 },
  ],
  turn45: [
    { x: 0, z: 0 },
    { x: 0, z: -3 },
    { x: 30, z: -33 },
  ],
  turn90: [
    { x: 0, z: 0 },
    { x: 0, z: -3 },
    { x: 45, z: -3 },
  ],
  curveS: [
    { x: 0, z: 0 },
    { x: 0, z: -3 },
    { x: 4, z: -7 },
    { x: 0, z: -11 },
    { x: 0, z: -50 },
  ],
};
for (const [name, points] of Object.entries(routes)) {
  for (const fps of [15, 30, 60, 120]) {
    const world = new WorldSpace(new Route(points));
    const game = scenarioSimulation('nova', 42, 'HARD', undefined, () => world);
    scenario(game).configureScenario({ distance: 2 });
    scenario(game).configureScenario({ threats: [] });
    scenario(game).configureScenario({ barriers: [] });
    game.step(1 / fps, 0, 0, () => false);
    const bullet = game.bolts[0];
    const initial = { x: bullet.x, y: bullet.y, z: bullet.z },
      velocity = projectileVelocity(bullet);
    const firstView = world.toView(game.routeDistanceMeters, initial);
    const firstForward = game.forward;
    scenario(game).configureScenario({ threats: [] });
    scenario(game).configureScenario({ barriers: [] });
    for (let i = 0; i < fps; i++) {
      scenario(game).configureScenario({ threats: [] });
      scenario(game).configureScenario({ barriers: [] });
      game.step(1 / fps, i < fps / 2 ? -2 : 2, 0, () => false);
    }
    assert(game.bolts.includes(bullet), name + ' bullet survives turn');
    assert(
      distance(bullet, add(initial, scale(velocity, 1))) < 1e-7,
      name + ' fixed direction ' + fps,
    );
    assert.deepEqual(projectileVelocity(bullet), velocity);
    assert(distance(firstView, world.toView(game.routeDistanceMeters, initial)) > 0.5);
    assert(Math.abs(game.routeDistanceMeters - 2 - (1 + 1 / fps) * 2.2) < 1e-7);
    if (name !== 'straight') assert(distance(firstForward, game.forward) > 0.1);
  }
}
console.log(
  'PASS: straight, 45°, 90°, S curves, left/right, rigid camera transforms, 15/30/60/120 FPS',
);

const target = (id, x, y, z, previous = { x, y, z }) => {
  let hp = 10;
  return {
    id,
    position: { x, y, z },
    previous,
    radius: { x: 0.5, y: 0.5, z: 0.5 },
    alive: () => hp > 0,
    hit: (power) => {
      hp -= power;
    },
    get hp() {
      return hp;
    },
  };
};
let near = target(1, 0, 2, -5),
  far = target(2, 0, 2, -9);
const shot = () => ({
  x: 0,
  y: 2,
  z: 0,
  power: 10,
  vx: 0,
  vy: 0,
  vz: -30,
  remainingRange: 65,
  hitIds: [],
});
assert.equal(
  advanceProjectile(shot(), 0.5, [far, near], () => false),
  false,
);
assert.equal(near.hp, 0);
assert.equal(far.hp, 10);
near = target(1, 0, 2, -5);
far = target(2, 0, 2, -9);
assert.equal(
  advanceProjectile({ ...shot(), penetration: 1 }, 0.5, [far, near], () => false),
  false,
);
assert.equal(near.hp, 0);
assert.equal(far.hp, 0);
const wallTarget = target(3, 0, 2, -10);
const wallWorld = new WorldSpace(new Route(routes.straight), () => 0, [
  footprint(
    [
      { x: -2, z: -4 },
      { x: 2, z: -4 },
      { x: 2, z: -4.4 },
      { x: -2, z: -4.4 },
    ],
    5,
  ),
]);
assert.equal(
  advanceProjectile(shot(), 0.5, [wallTarget], (p, r) => wallWorld.solid(p, r)),
  false,
);
assert.equal(wallTarget.hp, 10);
const moving = target(4, 2, 2, -6, { x: -2, y: 2, z: -6 });
assert.equal(
  advanceProjectile(shot(), 0.4, [moving], () => false),
  false,
);
assert.equal(moving.hp, 0);
console.log('PASS: earliest impact, piercing, actual footprint obstacle, moving aerial target');

const geographic = geographicWorld(1);
for (let level = 1; level <= 15; level++)
  assert(Math.abs(geographicWorld(level).route.length - routeLengthMeters(level)) < 0.001);
const b = scenarioSimulation('nova', 7, 'HARD', undefined, geographicWorld);
const capsule = b.barriers[0],
  position = { x: capsule.x, y: capsule.y, z: capsule.z };
scenario(b).spawnThreat('scout', -18, 0, 1.3);
const initial = b.threats[0],
  first = { x: initial.x, y: initial.y, z: initial.z };
b.step(1 / 60, -2);
assert.deepEqual({ x: capsule.x, y: capsule.y, z: capsule.z }, position);
assert(distance(first, initial) < 3);
const remote = { ...initial, x: 1000, z: 1000 },
  other = { ...remote, x: 1000.1, id: remote.id + 1 };
new DroneGrid().separate([remote, other], 1 / 60);
assert(remote.x > 990 && other.z > 990);
const old = b.world.toView(0, position),
  later = b.world.toView(40, position);
assert(distance(old, later) > 10);
assert.deepEqual({ x: capsule.x, y: capsule.y, z: capsule.z }, position);
console.log(
  'PASS: independent drones, static capsules, actual route lengths and geographic view transform',
);

const slope = new WorldSpace(
  new Route(routes.straight),
  (x, z) => x * 0.2 - z * 0.12,
  [],
  1.45,
  0.12,
);
const low = sampleContactShadow(slope, { x: 0, y: 1, z: -5 }, 1),
  high = sampleContactShadow(slope, { x: 0, y: 6, z: -5 }, 1);
assert(low.position.y > slope.surfaceHeight(low.position.x, low.position.z));
assert(high.radius > low.radius && high.opacity < low.opacity);
assert(Math.abs(low.normal.x + 0.2) < 1e-6 && Math.abs(low.normal.z - 0.12) < 1e-6);
assert(
  sampleContactShadow(geographic, geographic.at(60, 0, 4), 1).position.y >
    geographic.ground(geographic.at(60).x, geographic.at(60).z) - 1,
);
for (const fps of [15, 30, 60, 120]) {
  const clock = new SimulationClock();
  let steps = 0;
  for (let i = 0; i < fps; i++) clock.advance(1 / fps, 1, true, () => steps++);
  assert.equal(steps, 60);
}
console.log(
  'PASS: terrain/pavement shadow, slope normal, altitude fade and deterministic fixed clock',
);

const legacy = {
  version: 1,
  pilot: 'nova',
  level: 1,
  lives: 2,
  stage: 5,
  energy: 12,
  damage: 20,
  lost: false,
  seed: 1,
};
assert.equal(decodeSave(JSON.stringify(legacy)).status, 'valid');
const saved = {
  version: 2,
  pilot: 'nova',
  level: 1,
  lives: 3,
  progression: initialProgression(),
  lost: false,
  seed: 42,
};
let raw = JSON.stringify(saved);
const storage = {
  getItem: () => raw,
  setItem: (_key, value) => {
    raw = value;
  },
};
const service = new SaveGameService(storage);
assert.equal(service.load().status, 'valid');
const game = scenarioSimulation('kai', 1, 'HARD', service.load().save, geographicWorld);
const formation = game.threats.map((t) => [t.x, t.y, t.z]);
scenario(game).configureScenario({ hp: 0 });
game.step(0.01, 0);
service.store(game.persistent());
const restored = scenarioSimulation('kai', 1, 'HARD', service.load().save, geographicWorld);
assert.equal(restored.lives, 2);
assert.equal(restored.pilot, 'nova');
assert(restored.retry());
assert.deepEqual(
  restored.threats.map((t) => [t.x, t.y, t.z]),
  formation,
);
scenario(restored).configureScenario({ completed: true });
service.store(restored.persistent());
assert.equal(service.load().save.level, 2);
raw = '{broken';
assert.equal(service.load().status, 'invalid');
assert.equal(raw, '{broken');
assert.equal(decodeSave(JSON.stringify({ ...saved, progression: {} })).status, 'invalid');
console.log(
  'PASS: validated old saves, deterministic retry, consumed lives, completed checkpoint and corrupt save preservation',
);

const thinWall = new WorldSpace(new Route(routes.straight), () => 0, [
  footprint(
    [
      { x: -2, z: -4.051 },
      { x: 2, z: -4.051 },
      { x: 2, z: -4.054 },
      { x: -2, z: -4.054 },
    ],
    5,
  ),
]);
const behindThin = target(20, 0, 2, -10);
assert.equal(
  advanceProjectile(
    shot(),
    0.5,
    [behindThin],
    (p, r) => thinWall.solid(p, r),
    (a, b, r) => thinWall.sweepFootprints(a, b, r),
  ),
  false,
);
assert.equal(behindThin.hp, 10);
console.log('PASS: swept polygon contact for a wall thinner than the sampling interval');

const THREE = await import('three');
const { disposeOwnedWorld } = await import('../../src/rendering/world-view.ts');
const scene = new THREE.Scene(),
  group = new THREE.Group(),
  geometry = new THREE.BoxGeometry(1, 1, 1),
  material = new THREE.MeshBasicMaterial();
let geometryDisposed = 0,
  materialDisposed = 0,
  sharedDisposed = 0;
geometry.addEventListener('dispose', () => geometryDisposed++);
material.addEventListener('dispose', () => materialDisposed++);
group.add(new THREE.Mesh(geometry, material), new THREE.Mesh(geometry, material));
const shared = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
shared.userData.sharedAsset = true;
shared.geometry.addEventListener('dispose', () => sharedDisposed++);
group.add(shared);
scene.add(group);
disposeOwnedWorld(scene, group);
assert.equal(geometryDisposed, 1);
assert.equal(materialDisposed, 1);
assert.equal(sharedDisposed, 0);
assert.equal(scene.children.length, 0);
console.log('PASS: shared asset ownership and deduplicated sector resource disposal');

const expired = { ...shot(), remainingRange: 1e-14 };
assert.equal(
  advanceProjectile(expired, 1 / 60, [], () => false),
  false,
);
const finiteShot = shot();
let active = true;
for (let step = 0; step < 180 && active; step++)
  active = advanceProjectile(finiteShot, 1 / 60, [], () => false);
assert(!active);
assert(Math.abs(finiteShot.z + 65) < 1e-6);
console.log('PASS: physical range expires without floating-point residual accumulation');

// A formation member uses its captured approach vector, regardless of route heading.
const formationDrone = {
  ...initial,
  x: 8,
  y: 3,
  z: -35,
  state: 'APPROACH',
  age: 0,
  startGap: 45,
  vx: 0,
  vy: 0,
  vz: 1.65,
  approachDirection: { x: 0, y: 0, z: 1 },
};
const turned = { ...formationDrone };
const common = {
  player: { x: 0, y: 1, z: 0 },
  velocity: { x: 0, y: 0, z: 0 },
  readable: true,
  speedScale: 1,
  trackAfter: 0.68,
  mayTrack: false,
};
updateFlight(formationDrone, 0.5, { ...common, forward: { x: 0, y: 0, z: -1 } });
updateFlight(turned, 0.5, { ...common, forward: { x: 1, y: 0, z: 0 } });
assert.deepEqual(turned, formationDrone);
const aim = new AimController();
const forward = { x: 0, y: 0, z: -1 };
const direction = aim.update(
  { x: 0, y: 1, z: 0 },
  forward,
  [{ id: 1, position: { x: 1, y: 3, z: -10 }, radius: 0.5, priority: false, alive: true }],
  1,
  'AIM_ASSIST',
);
assert(direction.x > 0 && direction.y > 0 && direction.z < 0);
assert.deepEqual(forward, { x: 0, y: 0, z: -1 });
console.log(
  'PASS: independent formation velocity through heading change, diagonal elevated aiming independent of locomotion',
);
