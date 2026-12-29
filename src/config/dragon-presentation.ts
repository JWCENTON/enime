import manifest from '../../assets/environment/dragon-v0981/manifest.json' with { type: 'json' };
import playable from '../../assets/world/krakow/wawel-playable-v0981.json' with { type: 'json' };
// Fixed left-profile orientation balances the approach view and the flame direction.
const yaw = 1.9;
const scale = 5.1 / manifest.dimensions[1];
const base = manifest.anchorsPx.base;
export const dragonPresentation = Object.freeze({
  yaw,
  scale,
  width: manifest.dimensions[0] * scale,
  height: manifest.dimensions[1] * scale,
  base,
  position: playable.dragon,
});
export function dragonAnchor(anchor: 'mouth' | 'eye') {
  const p = manifest.anchorsPx[anchor];
  const x = (p[0] - base[0]) * scale;
  return { x: Math.cos(yaw) * x, z: -Math.sin(yaw) * x, height: (base[1] - p[1]) * scale };
}
