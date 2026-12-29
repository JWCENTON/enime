import assert from 'node:assert/strict';
import { campaignRegistry } from '../../src/campaign/campaign-registry.ts';
import { CameraController } from '../../src/rendering/camera-controller.ts';
import { geographicWorld } from '../../src/world/geography.ts';

let checked = 0;
for (let level = 1; level <= 15; level++) {
  const world = geographicWorld(level);
  for (const lane of [-3.7, -1.85, 0, 1.85, 3.7]) {
    const controller = new CameraController();
    controller.resize(390, 844);
    for (let distance = 0; distance <= world.route.length; distance += 2) {
      const foot = world.at(distance, lane);
      if (world.solid({ ...foot, y: foot.y + 0.6 }, 0.45)) continue;
      const battle = {
        world,
        routeDistanceMeters: distance,
        physicalHeight: 1.7,
        playerFoot: foot,
        level,
        sector: campaignRegistry.sector(level),
      };
      const dt = 2 / 2.2;
      controller.prepare(battle, dt);
      controller.fit(
        battle,
        (x, y, z, radius) => world.solid(world.fromView(distance, { x, y, z }), radius),
        dt,
      );
      const pose = controller.diagnostics(battle);
      assert.ok(!pose.corrections.some((event) => event.reason === 'obstacle-limit'));
      assert.ok(pose.pilotX > 0 && pose.pilotX < 1);
      assert.ok(pose.pilotY > 0 && pose.pilotY < 1);
      // The nominal Wawel target is 10–12%; steep lateral terrain may briefly reach 13%.
      assert.ok(pose.occupancy > 0.06 && pose.occupancy < (level === 1 ? 0.13 : 0.12));
      checked++;
    }
  }
}
assert.ok(checked > 9000);
console.log('Geographic camera visibility: ' + checked + ' legal samples across all 15 sectors');
