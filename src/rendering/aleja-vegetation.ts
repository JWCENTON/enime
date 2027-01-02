import * as THREE from 'three';
import catalog from '../../assets/environment/aleja-05/plants.json';
import { alejaProps } from '../world/aleja-geography';
import type { WorldSpace } from '../world/world-space';
import { StaticModuleBatches, type ModulePlacement } from './static-module-batches';
import { Vegetation05, type Plant05 } from './vegetation-05';
import { AlejaPlantLayout } from './aleja-plant-layout';

/** Owns cutout geometry; the asset manager owns both shared atlas textures. */
export class AlejaVegetation {
  private readonly batches: Vegetation05[] = [];
  private readonly layout: AlejaPlantLayout;
  readonly shadows: { x: number; z: number; height: number }[] = [];
  constructor(
    world: WorldSpace,
    modules: StaticModuleBatches,
    maps: readonly [THREE.Texture, THREE.Texture],
  ) {
    this.layout = new AlejaPlantLayout(world);
    this.trees(modules, maps);
    const chunks = new Map<string, Plant05[]>();
    for (const p of this.layout.details()) {
      const key = `${Math.floor(p.x / 24)}:${Math.floor(p.z / 24)}`;
      const entries = chunks.get(key) ?? [];
      entries.push(p);
      chunks.set(key, entries);
    }
    for (const entries of chunks.values()) this.add(modules.group, maps, entries);
  }

  private add(host: THREE.Group, maps: readonly [THREE.Texture, THREE.Texture], plants: Plant05[]) {
    const batch = new Vegetation05(catalog, maps, plants);
    this.batches.push(batch);
    host.add(batch);
  }

  private trees(modules: StaticModuleBatches, maps: readonly [THREE.Texture, THREE.Texture]) {
    const trees = alejaProps.filter((p) => ['linden', 'maple', 'poplar'].includes(p.kind));
    const chunks = new Map<
      string,
      { name: string; placement: ModulePlacement; plant: Plant05 }[]
    >();
    trees.forEach((p, i) => {
      const name =
        p.kind === 'poplar'
          ? 'Topola'
          : p.kind === 'maple'
            ? 'Klon'
            : i % 3 === 0
              ? 'Kasztan'
              : 'Lipa';
      const scale = 0.87 + (0.16 * (i % 5)) / 4;
      const plant = this.layout.tree(p, name, scale);
      const placement = {
        x: p.x,
        y: p.y,
        z: p.z,
        yaw: p.angle + i * 2.4,
        scale: new THREE.Vector3(p.scaleX, p.scaleY, p.scaleZ).multiplyScalar(scale),
      };
      const key = `${Math.floor(p.x / 24)}:${Math.floor(p.z / 24)}`;
      const entries = chunks.get(key) ?? [];
      entries.push({ name, placement, plant });
      chunks.set(key, entries);
      this.shadows.push({ x: p.x, z: p.z, height: plant.height ?? 5 });
    });
    for (const entries of chunks.values()) {
      const center = entries[0].placement;
      const lod = new THREE.LOD();
      lod.position.set(center.x, center.y, center.z);
      const high = new THREE.Group(),
        low = new THREE.Group(),
        far = new THREE.Group();
      const local = <T extends { x: number; y: number; z: number }>(p: T) => ({
        ...p,
        x: p.x - center.x,
        y: p.y - center.y,
        z: p.z - center.z,
      });
      for (const name of new Set(entries.map((e) => e.name))) {
        const placements = entries.filter((e) => e.name === name).map((e) => local(e.placement));
        modules.batch('aleja-trees', name, placements, high);
        modules.batch('aleja-trees', name + 'Low', placements, low);
      }
      this.add(
        far,
        maps,
        entries.map((e) => local(e.plant)),
      );
      lod.addLevel(high, 0);
      lod.addLevel(low, 25, 0.12);
      lod.addLevel(far, 36, 0.12);
      modules.group.add(lod);
    }
  }

  dispose() {
    for (const batch of this.batches) batch.dispose();
    this.batches.length = 0;
  }
}
