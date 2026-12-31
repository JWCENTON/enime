import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { WorldSpace } from '../world/world-space';
import playable from '../../assets/world/krakow/wawel-playable-v0981.json';
import { court, courtCoordinates } from '../world/wawel-court';
import layout from '../../assets/environment/golden-hour/terrace-layout.json';
import { wawelProps } from '../world/wawel-props';
import { WAWEL_ORIGIN } from '../world/geography';
import { createCourtSurface } from './court-surface';
import { StaticModuleBatches, type ModulePlacement as Placement } from './static-module-batches';

const unit = new THREE.Vector3(1, 1, 1);
export function courtFootprint(world: WorldSpace, padding = -0.3) {
  const project = courtCoordinates(world.route);
  return (point: { x: number; z: number }) => {
    const { lateral, forward } = project(point);
    return (
      Math.abs(lateral) < court.width / 2 + padding && Math.abs(forward) < court.depth / 2 + padding
    );
  };
}
/** Named module selection and shared static batches. The library scene is never attached. */
export class GoldenHourKit {
  readonly group = new THREE.Group();
  private readonly modules: StaticModuleBatches;
  private courtMesh?: THREE.Mesh;
  constructor(
    private readonly assets: ReadonlyMap<string, GLTF>,
    private readonly world: WorldSpace,
  ) {
    this.modules = new StaticModuleBatches(assets, this.group);
    this.walls();
    this.panorama();
    this.vegetation();
    this.terrace();
    this.riverVessels();
  }
  private walls() {
    const positions: Placement[] = [];
    for (const wall of playable.walls) {
      if (wall.length < 1) continue;
      const n = Math.max(1, Math.round(wall.length / 6));
      for (let i = 0; i < n; i++) {
        const along = wall.length * ((i + 0.5) / n - 0.5);
        positions.push({
          x: wall.x + Math.sin(wall.angle) * along,
          y: wall.y,
          z: wall.z + Math.cos(wall.angle) * along,
          yaw: wall.angle + Math.PI / 2,
          scale: new THREE.Vector3(wall.length / n / 6, wall.height / 5.155, 1),
        });
      }
    }
    this.modules.detailBatches('wawel02', 'Wall6', positions);
    const footings = positions
      .filter((p) => p.y - this.world.ground(p.x, p.z) > 1)
      .map((p) => ({
        ...p,
        y: p.y - 1.55 * p.scale.y,
        scale: new THREE.Vector3(
          p.scale.x,
          Math.max(1, (p.y - this.world.ground(p.x, p.z)) / 4),
          p.scale.z,
        ),
      }));
    this.modules.batch('wawel02', 'Footing6', footings);
    this.modules.batch(
      'wawel02',
      'Buttress',
      positions.filter((p, i) => i % 3 === 0 && p.scale.x > 0.75),
    );
    const tower = wawelProps.find((p) => p.kind === 'brick-watchtower');
    if (tower)
      this.modules.detailBatches('wawel02', 'GateTower', [
        {
          ...tower,
          yaw: tower.angle,
          scale: new THREE.Vector3(1.18, 1.08, 1.18),
        },
      ]);
  }
  private panorama() {
    // Artistic skyline additions remain behind the existing defensive wall.
    const sites = [
      ['RoyalWing12', 40, 16],
      ['RoyalWing12', 52, 16],
      ['GoldenChapel', 65, 14],
      ['ClockTower', 56, 20],
      ['BellTower', 76, 19],
    ] as const;
    for (const [name, distance, lane] of sites) {
      const p = this.world.at(distance, lane);
      this.modules.detailBatches('wawel03', name, [
        {
          ...p,
          y: this.world.ground(p.x, p.z),
          yaw: -this.world.route.frame(distance).angle - Math.PI / 2,
          scale: unit,
        },
      ]);
    }
  }
  private vegetation() {
    const trees = wawelProps.filter((p) => ['linden', 'maple', 'poplar'].includes(p.kind));
    for (const kind of ['Linden', 'Chestnut']) {
      this.modules.detailBatches(
        'green04',
        kind,
        trees
          .filter((p) => (kind === 'Linden' ? p.kind === 'linden' : p.kind !== 'linden'))
          .map((p) => ({
            ...p,
            yaw: p.angle,
            scale: new THREE.Vector3(p.scaleX, p.scaleY, p.scaleZ),
          })),
      );
    }
    const plants: Placement[] = [];
    for (let distance = 12; distance < 250; distance += 5.5) {
      if (distance > 202 && distance < 226) continue;
      const p = this.world.at(distance, 7.2 + 1.8 * Math.sin(distance * 0.9));
      p.y = this.world.ground(p.x, p.z);
      plants.push({ ...p, yaw: distance * 0.81, scale: new THREE.Vector3(0.7, 0.7, 0.7) });
    }
    const nearCourt = courtFootprint(this.world, 1.5);
    const clear = (p: Placement) =>
      !nearCourt(p) && this.world.sweepFootprints(p, p, p.scale.x, true) === Infinity;
    const clearPlants = plants.filter(clear);
    // Frame the court with smaller, varied crowns on solid land behind the arena.
    const skyline = [
      [5.8, 24, 0.62],
      [8.4, 30, 0.82],
      [4.1, 35, 0.55],
    ]
      .map(([lane, forward, size], i) => {
        const p = this.world.offset(this.world.route.length, lane, 0, forward);
        p.y = this.world.ground(p.x, p.z);
        return {
          ...p,
          yaw: i * 1.7,
          scale: new THREE.Vector3(size, size * (1.1 + i * 0.12), size),
        };
      })
      .filter((p) => p.y > 0.8 && clear(p));
    this.modules.detailBatches('green04', 'Chestnut', skyline);
    this.modules.batch('green04', 'Shrub', clearPlants);
    this.modules.batch(
      'green04',
      'Shrub',
      Array.from({ length: 8 }, (_, i) => {
        const d = 166 + i * 4.5;
        const p = this.world.at(d, 10 + Math.sin(i * 2.7) * 1.5);
        p.y = this.world.ground(p.x, p.z);
        return { ...p, yaw: i * 1.6, scale: new THREE.Vector3(1.6, 1.3, 1.6) };
      }).filter(clear),
    );
    this.modules.batch(
      'green04',
      'Grass',
      clearPlants
        .filter((_, i) => i % 2 === 0)
        .map((p) => ({
          ...p,
          x: p.x + 0.65,
          z: p.z + 0.5,
          scale: new THREE.Vector3(0.65, 0.65, 0.65),
        }))
        .filter(clear),
    );
    this.modules.batch(
      'green04',
      'Groundcover',
      clearPlants
        .filter((_, i) => i % 3 === 0)
        .map((p) => ({ ...p, scale: new THREE.Vector3(0.85, 0.85, 0.85) })),
    );
    this.modules.batch(
      'green04',
      'Daisy',
      clearPlants.filter((_, i) => i % 4 === 0).map((p) => ({ ...p, x: p.x - 0.5, z: p.z - 0.5 })),
    );
  }
  private riverVessels() {
    const placements: Placement[] = [];
    for (const boat of playable.buildings.filter((b) => b.kind === 'boat')) {
      let angle = 0,
        length = 0;
      for (let i = 1; i < boat.points.length; i++) {
        const dx = boat.points[i][0] - boat.points[i - 1][0];
        const dz = boat.points[i][1] - boat.points[i - 1][1];
        if (Math.hypot(dx, dz) > length) {
          length = Math.hypot(dx, dz);
          angle = Math.atan2(dz, dx);
        }
      }
      const c = Math.cos(angle),
        s = Math.sin(angle);
      const xs = boat.points.map(([x, z]) => x * c + z * s),
        zs = boat.points.map(([x, z]) => -x * s + z * c);
      const a = (Math.min(...xs) + Math.max(...xs)) / 2,
        b = (Math.min(...zs) + Math.max(...zs)) / 2;
      placements.push({
        x: a * c - b * s - WAWEL_ORIGIN.x,
        y: 0.27,
        z: a * s + b * c - WAWEL_ORIGIN.z,
        yaw: -angle,
        scale: new THREE.Vector3(
          (Math.max(...xs) - Math.min(...xs)) / 6.6,
          boat.height / 1.94,
          (Math.max(...zs) - Math.min(...zs)) / 2.07,
        ),
      });
    }
    this.modules.batch('river-launch', 'river-launch', placements);
  }
  private terrace() {
    const center = this.world.offset(this.world.route.length, 0, 0, court.forward);
    const yaw = -this.world.route.frame(this.world.route.length).angle;
    this.courtMesh = createCourtSurface(this.assets, this.world, center, yaw);
    if (this.courtMesh) this.group.add(this.courtMesh);
    for (const name of ['FlagPL', 'Planter', 'StoneRail3', 'Quay3']) {
      const positions = layout
        .filter((p) => p.mesh === name)
        .map((p) => {
          const [x, y, z] = p.xyz;
          return {
            x: center.x + Math.cos(yaw) * x + Math.sin(yaw) * z,
            y:
              this.world.ground(
                center.x + Math.cos(yaw) * x + Math.sin(yaw) * z,
                center.z - Math.sin(yaw) * x + Math.cos(yaw) * z,
              ) + y,
            z: center.z - Math.sin(yaw) * x + Math.cos(yaw) * z,
            yaw: yaw + (p.yawDeg * Math.PI) / 180,
            scale: unit,
          };
        });
      this.modules.batch('plac05', name, positions);
      if (name === 'Planter')
        this.modules.batch(
          'green04',
          'Marigold',
          positions.map((p) => ({ ...p, y: p.y + 0.65, scale: new THREE.Vector3(0.7, 0.7, 0.7) })),
        );
    }
  }
  dispose() {
    this.group.removeFromParent();
    this.modules.dispose();
    if (this.courtMesh) {
      this.courtMesh.geometry.dispose();
      (this.courtMesh.material as THREE.Material).dispose();
    }
  }
}
