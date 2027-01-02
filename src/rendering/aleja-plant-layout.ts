import { alejaWallModules } from '../world/aleja-wall-layout.ts';
import type { WorldSpace } from '../world/world-space';
import { alejaProps, alejaRoadHalfWidth } from '../world/aleja-geography.ts';
import type { Plant05 } from './vegetation-05';

const duskTint = 0xc3cdd9;
type Prop = (typeof alejaProps)[number];

/** Stable route-keyed decorations; no simulation entities or per-frame placement. */
export class AlejaPlantLayout {
  private readonly world: WorldSpace;
  constructor(world: WorldSpace) {
    this.world = world;
  }

  facing(distance: number, x: number, z: number) {
    const camera = this.world.route.at(distance - 25);
    return Math.atan2(camera.x - x, camera.z - z);
  }

  tree(p: Prop, name: string, scale: number): Plant05 {
    const species =
      name === 'Topola'
        ? 'topola'
        : name === 'Klon'
          ? 'klon'
          : name === 'Kasztan'
            ? 'kasztanowiec'
            : 'lipa';
    const height =
      name === 'Topola' ? 7.62 : name === 'Klon' ? 4.96 : name === 'Kasztan' ? 6.36 : 5.97;
    return {
      id: species,
      x: p.x,
      y: p.y,
      z: p.z,
      yaw: this.facing(p.distance, p.x, p.z),
      height: height * p.scaleY * scale,
      tint: duskTint,
    };
  }

  all() {
    const trees = alejaProps.filter((p) => ['linden', 'maple', 'poplar'].includes(p.kind));
    return [
      ...this.details(),
      ...trees.map((p, i) =>
        this.tree(
          p,
          p.kind === 'poplar'
            ? 'Topola'
            : p.kind === 'maple'
              ? 'Klon'
              : i % 3 === 0
                ? 'Kasztan'
                : 'Lipa',
          0.87 + (0.16 * (i % 5)) / 4,
        ),
      ),
    ];
  }
  details() {
    const plants: Plant05[] = [];
    for (
      let d = 31, i = 0;
      d < this.world.route.length - 30;
      d += 4.5 + 1.4 * Math.sin(i++ * 2.4)
    ) {
      const p = this.world.at(d, 7.6 + 0.6 * Math.sin(d * 0.7));
      const y = this.world.ground(p.x, p.z);
      if (this.world.solid({ ...p, y: y + 0.7 }, 0.6)) continue;
      const id = ['tawula', 'bukszpan', 'berberys', 'kostrzewa', 'rozplenica', 'trawa'][i % 6];
      const height = i % 3 === 0 ? 0.48 : 0.72;
      const yaw = this.facing(d, p.x, p.z);
      plants.push({ ...p, y, id, height, yaw, tint: duskTint });
      plants.push({ ...p, y, id, height: height * 0.84, yaw: yaw + 1.05, tint: duskTint });
    }
    this.wallPlants(plants);
    this.flowers(plants);
    this.farBank(plants);
    this.finalPark(plants);
    for (let d = 36, i = 0; d < 145; d += 3.2 + 2 * Math.abs(Math.sin(i++ * 2.1))) {
      const p = this.world.at(d, (i % 2 ? 1 : -1) * (alejaRoadHalfWidth - 0.35));
      plants.push({
        ...p,
        y: p.y + 0.055,
        id: [
          'lisc-klon',
          'lisc-lipa',
          'lisc-dab',
          'lisc-brzoza',
          'lisc-wierzba',
          'lisc-klon-czerwony',
        ][i % 6],
        yaw: i * 2.4,
        tint: duskTint,
      });
    }
    return plants;
  }

  private farBank(plants: Plant05[]) {
    // Surveyed dry points on the opposite bank, beyond the player-accessible corridor.
    // Their stable cutouts never transition to a mismatched near-camera tree.
    const sites = [
      [15, -140, 'wierzba'],
      [30, -148, 'brzoza'],
      [45, -130, 'dab'],
      [55, -128, 'wierzba'],
      [65, -140, 'grab'],
      [75, -162, 'topola'],
    ] as const;
    for (const [distance, lane, id] of sites) {
      const p = this.world.at(distance, lane);
      plants.push({ ...p, id, yaw: this.facing(distance, p.x, p.z), tint: duskTint });
    }
  }

  private finalPark(plants: Plant05[]) {
    const sites = [
      [175, -15],
      [175, -25],
      [185, -22],
      [185, -38],
      [185, -55],
      [185, -70],
      [145, 15],
      [145, 25],
      [155, 25],
      [155, 38],
      [165, 15],
      [165, 38],
      [175, 25],
      [175, 55],
    ];
    sites.forEach(([distance, lane], i) => {
      const p = this.world.at(distance, lane);
      if (p.y < 0.8 || this.world.solid({ ...p, y: p.y + 2 }, 1.5)) return;
      plants.push({
        ...p,
        id: ['lipa', 'brzoza', 'dab', 'grab', 'wierzba'][i % 5],
        height: 5.5 + (i % 4) * 0.7,
        yaw: this.facing(distance, p.x, p.z),
        tint: duskTint,
      });
    });
  }

  private wallPlants(plants: Plant05[]) {
    alejaWallModules(this.world).forEach((p, i) => {
      if (i % 2) return;
      const center = this.world.route.at(p.distance);
      const nx = Math.sin(p.angle),
        nz = Math.cos(p.angle);
      const sign = Math.sign((center.x - p.x) * nx + (center.z - p.z) * nz);
      const offset = (0.55 * p.scaleZ + 0.035) * sign;
      const x = p.x + nx * offset,
        z = p.z + nz * offset;
      const yaw = p.angle + (sign < 0 ? Math.PI : 0);
      const id = ['bluszcz-pnacze', 'bluszcz-zwis', 'bluszcz-fryz'][(i / 2) % 3];
      const y = id === 'bluszcz-pnacze' ? p.y + 0.1 : p.y + 4.75 * p.scaleY;
      plants.push({
        id,
        x,
        y,
        z,
        yaw,
        height: id === 'bluszcz-fryz' ? 0.5 : 1.45,
        tint: duskTint,
      });
    });
  }

  private flowers(plants: Plant05[]) {
    alejaProps
      .filter((p) => p.kind === 'flower-trough')
      .forEach((p, i) => {
        for (const offset of [-0.48, 0.48]) {
          const x = p.x + Math.cos(p.angle) * offset * p.scaleX;
          const z = p.z - Math.sin(p.angle) * offset * p.scaleX;
          plants.push({
            id: ['pelargonia', 'margerytki', 'lawenda'][i % 3],
            x,
            z,
            y: p.y + 0.65 * p.scaleY,
            yaw: this.facing(p.distance, x, z),
            height: 0.38,
            tint: duskTint,
          });
        }
      });
  }
}
