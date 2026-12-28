import * as THREE from 'three';
import { createWawel } from '../wawel';
import { createChapterSector } from '../chapter-world';
import type { AssetManager } from './asset-manager';

export class WorldManager {
  private readonly scene: THREE.Scene;
  private readonly assets: AssetManager;
  private level = 1;
  current: ReturnType<typeof createWawel> | ReturnType<typeof createChapterSector>;
  constructor(scene: THREE.Scene, assets: AssetManager) {
    this.scene = scene;
    this.assets = assets;
    this.current = createWawel(scene);
  }
  attachLandmarks() {
    if (!('attachLandmarks' in this.current)) return;
    const castle = this.assets.clone('wawel-survey');
    if (castle) this.current.attachLandmarks(castle, this.assets.clone('smok'));
  }
  switch(level: number) {
    if (level === this.level) return;
    this.current.dispose();
    this.level = level;
    this.current =
      level === 1
        ? createWawel(this.scene)
        : createChapterSector(this.scene, Math.min(15, level), (name) => this.assets.clone(name));
    if (level === 1) this.attachLandmarks();
  }
  dispose() {
    this.current.dispose();
  }
}
