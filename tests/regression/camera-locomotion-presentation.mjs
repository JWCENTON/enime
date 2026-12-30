import assert from 'node:assert/strict';
import playable from '../../assets/world/krakow/wawel-playable-v0981.json' with { type: 'json' };
import { Vector3 } from 'three';
import { geographicWorld } from '../../src/world/geography.ts';
import { landmarkFraming } from '../../src/rendering/landmark-framing.ts';
import { CameraController } from '../../src/rendering/camera-controller.ts';
import { RouteOrientationController } from '../../src/rendering/route-orientation-controller.ts';
import { CameraClearance } from '../../src/rendering/camera-clearance.ts';
import { gaitWeights } from '../../src/rendering/character-locomotion-controller.ts';
import { projectileLift } from '../../src/rendering/projectile-presentation.ts';
import { selectQuality, technicalQuality } from '../../src/rendering/graphics-quality.ts';
import { Route } from '../../src/navigation.ts';
import { WorldSpace } from '../../src/world/world-space.ts';
import { environmentalEvents } from '../../src/config/environmental-events.ts';

for (const fps of [15, 30, 60, 120]) {
  const dt = 1 / fps;
  const camera = new CameraController();
  camera.resize(390, 844);
  const world = new WorldSpace(
    new Route([
      { x: 0, z: 0 },
      { x: 0, z: -100 },
      { x: 50, z: -100 },
    ]),
  );
  let strafe = 0;
  let previous;
  for (let i = 0; i < fps * 6; i++) {
    const distance = 10 + i * dt * 2.2;
    const lane = Math.sin(i * dt * 4) * 3.7;
    const battle = {
      world,
      routeDistanceMeters: distance,
      physicalHeight: 1.7,
      playerFoot: world.at(distance, lane),
      level: 2,
    };
    camera.prepare(battle, dt);
    camera.fit(battle, () => false, dt);
    const data = camera.diagnostics(battle);
    assert.ok(data.occupancy >= 0.08 && data.occupancy <= 0.1, JSON.stringify(data));
    assert.equal(data.fov, 58);
    assert.ok(data.pilotX > 0 && data.pilotX < 1);
    if (previous) {
      assert.ok(Math.abs(data.pilotY - previous.pilotY) < 1e-10);
      assert.ok(Math.abs(data.position[1] - previous.position[1]) < 1e-10);
      assert.ok(Math.abs(data.position[2] - previous.position[2]) < 1e-10);
    }
    previous = data;
    const gait = gaitWeights(2.2, Math.cos(i * dt * 4) * 7, strafe, dt);
    strafe = gait.strafe;
    assert.ok(Math.abs(gait.left + gait.right + gait.forward + gait.idle - 1) < 1e-9);
  }
  const incline = new WorldSpace(world.route, (x, z) => x * 0.06 - z * 0.08);
  const turned = new CameraController();
  const orientation = new RouteOrientationController();
  turned.resize(390, 844);
  for (let i = 0; i < fps * 10; i++) {
    const distance = 90 + i * dt * 2.2;
    const battle = {
      world: incline,
      routeDistanceMeters: distance,
      physicalHeight: 1.7,
      playerFoot: incline.at(distance),
      level: 2,
    };
    turned.prepare(battle, dt);
    turned.fit(battle, () => false, dt);
    const data = turned.diagnostics(battle);
    assert.equal(data.fov, 58);
    assert.ok(data.occupancy > 0.06 && data.occupancy < 0.12);
    assert.ok(data.pilotX > 0 && data.pilotX < 1 && data.pilotY > 0 && data.pilotY < 1);
    assert.ok(Number.isFinite(orientation.update(battle, dt)));
  }
  const clearance = new CameraClearance();
  assert.ok(clearance.update(dt, (offset) => offset < 3).offset >= 3);
  assert.equal(clearance.update(dt, () => false).offset, 3);
  for (let i = 0; i < fps * 2; i++) clearance.update(dt, () => false);
  assert.ok(clearance.offset < 0.03);
  for (const slope of [-0.5, 0, 0.5]) {
    const position = { x: 1, y: -1, z: -2 };
    const velocity = { x: 0, y: 0, z: -25 };
    const before = JSON.stringify([position, velocity]);
    assert.ok(projectileLift(position, velocity, (_x, z) => slope * z) >= 0.12);
    assert.equal(JSON.stringify([position, velocity]), before);
  }
}
const realWorld = geographicWorld(1);
const landmarkCamera = new CameraController();
landmarkCamera.resize(390, 844);
let visibleSeconds = 0;
for (let distance = 169; distance < 190; distance += 2.2 / 60) {
  const battle = {
    world: realWorld,
    routeDistanceMeters: distance,
    physicalHeight: 1.7,
    playerFoot: realWorld.at(distance),
    level: 1,
  };
  landmarkCamera.prepare(battle, 1 / 60);
  landmarkCamera.fit(battle, () => false, 1 / 60);
  const cue = landmarkFraming(battle);
  if (cue) {
    const p = new Vector3(cue.point.x, cue.point.y, cue.point.z).project(landmarkCamera.camera);
    if (Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && Math.abs(p.z) < 1) visibleSeconds += 1 / 60;
  }
  assert.ok(landmarkCamera.camera.fov <= 61);
}
assert.ok(visibleSeconds >= 6 && visibleSeconds <= 10, String(visibleSeconds));
console.log('Dragon reference in portrait frustum:', visibleSeconds.toFixed(2), 'seconds');
for (const lane of [-3.6, 0, 3.6, 'switch']) {
  const camera = new CameraController();
  camera.resize(390, 844);
  for (let distance = 168.5; distance <= 206; distance += 2.2 / 60) {
    const lateral =
      typeof lane === 'number' ? lane : Math.max(-3.6, Math.min(3.6, distance - 193.5));
    const battle = {
      world: realWorld,
      routeDistanceMeters: distance,
      physicalHeight: 1.7,
      playerFoot: realWorld.at(distance, lateral),
      level: 1,
      sector: { routeId: 'krk-01' },
    };
    camera.prepare(battle, 1 / 60);
    camera.fit(battle, () => false, 1 / 60);
    if (distance < environmentalEvents['krk-01'][0].triggerDistance) continue;
    const cue = landmarkFraming(battle);
    const point = new Vector3(cue.point.x, cue.point.y, cue.point.z).project(camera.camera);
    const data = camera.diagnostics(battle);
    assert.ok(Math.abs(point.x) < 0.85 && Math.abs(point.y) < 1, `${lane}: ${distance}`);
    const { destination, formation } = environmentalEvents['krk-01'][0];
    for (const offset of formation) {
      const target = realWorld.toView(
        distance,
        realWorld.at(destination.distance, destination.lane + offset, destination.height),
      );
      const fireTarget = new Vector3(target.x, target.y, target.z).project(camera.camera);
      assert.ok(
        Math.abs(fireTarget.x) < 0.95 && Math.abs(fireTarget.y) < 1,
        `${lane}: fire target`,
      );
    }
    assert.ok(data.pilotX > 0.1 && data.pilotX < 0.9 && data.occupancy < 0.15);
  }
}
console.log(
  'PASS: Dragon telegraph and fire remain framed in both outer lanes and during reversal',
);
assert.equal(selectQuality('SwiftShader', 16, 16), 'LOW');
assert.equal(selectQuality('Intel UHD 620', 8, 8), 'MEDIUM');
assert.equal(technicalQuality('ULTRA'), 'ULTRA');
assert.equal(technicalQuality('invalid'), undefined);
console.log('Camera, locomotion and projectile presentation: 15/30/60/120 FPS');
