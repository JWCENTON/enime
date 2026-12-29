import type { GameplayView } from './gameplay-view.ts';
/** Smooth heading in world space before converting to the independent camera-relative view. */
export class RouteOrientationController {
  private previousWorld?: GameplayView['world'];
  private distance = 0;
  private yaw = 0;
  update(battle: GameplayView, dt: number) {
    const forward = battle.world.forward(battle.routeDistanceMeters);
    const desired = Math.atan2(forward.x, forward.z);
    const reset =
      this.previousWorld !== battle.world ||
      battle.routeDistanceMeters < this.distance ||
      battle.routeDistanceMeters - this.distance > 8;
    this.previousWorld = battle.world;
    this.distance = battle.routeDistanceMeters;
    if (reset) this.yaw = desired;
    else {
      const difference = Math.atan2(Math.sin(desired - this.yaw), Math.cos(desired - this.yaw));
      this.yaw += difference * (1 - Math.exp(-dt * 12));
    }
    const view = battle.world.vectorToView(battle.routeDistanceMeters, {
      x: Math.sin(this.yaw),
      y: 0,
      z: Math.cos(this.yaw),
    });
    return Math.atan2(view.x, view.z);
  }
  reset() {
    this.previousWorld = undefined;
  }
}
