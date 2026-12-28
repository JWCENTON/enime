import * as THREE from 'three';
import { campaignRegistry } from '../campaign/campaign-registry';
import { createWawel } from '../wawel';
import { buildChapterSector, createChapterSector } from '../chapter-world';
import type { AssetManager } from './asset-manager';
import { disposeOwnedWorld } from './world-view';

type Chapter = ReturnType<typeof createChapterSector>;
const yieldTask = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
export class WorldManager {
  private level = 1;
  private pending?: { level: number; scene: THREE.Scene; world?: Chapter; cancelled: boolean };
  private readonly retired: (() => void)[] = [];
  public transitionMs = 0;
  public preparationMs = 0;
  current: ReturnType<typeof createWawel> | Chapter;
  constructor(
    private readonly scene: THREE.Scene,
    private readonly assets: AssetManager,
  ) {
    this.current = createWawel(scene);
  }
  attachLandmarks() {
    if (!('attachLandmarks' in this.current)) return;
    const castle = this.assets.clone('wawel-survey');
    if (castle) this.current.attachLandmarks(castle, this.assets.clone('smok'));
  }
  prepare(level: number, renderer: THREE.WebGLRenderer, camera: THREE.Camera) {
    if (level < 2 || level > campaignRegistry.lastLevel || this.pending?.level === level) return;
    this.cancelPreparation();
    const staging = new THREE.Scene();
    for (const light of this.scene.children.filter((c) => c instanceof THREE.Light))
      staging.add(light.clone());
    const job = {
      level,
      scene: staging,
      cancelled: false,
      world: undefined as Chapter | undefined,
    };
    this.pending = job;
    void this.prepareWorld(job, renderer, camera).catch((error) => {
      console.error('Sector preparation failed', error);
      for (const child of [...job.scene.children])
        if (child instanceof THREE.Group) disposeOwnedWorld(job.scene, child, true);
      if (this.pending === job) this.cancelPreparation();
    });
  }
  private async prepareWorld(
    job: NonNullable<WorldManager['pending']>,
    renderer: THREE.WebGLRenderer,
    camera: THREE.Camera,
  ) {
    const started = performance.now();
    const builder = buildChapterSector(job.scene, job.level, (name) => this.assets.clone(name));
    let next = builder.next();
    while (!next.done) {
      await yieldTask();
      if (job.cancelled) {
        for (const child of [...job.scene.children])
          if (child instanceof THREE.Group) disposeOwnedWorld(job.scene, child, true);
        return;
      }
      next = builder.next();
    }
    const world = next.value;
    if (job.cancelled) {
      world.dispose();
      return;
    }
    world.update(0);
    // Compile while the outgoing sector remains active; warm uploads on a tiny offscreen target.
    const preview = camera.clone();
    await renderer.compileAsync(job.scene, preview);
    if (job.cancelled) {
      world.dispose();
      return;
    }
    const target = new THREE.WebGLRenderTarget(16, 16);
    const previous = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(target);
      renderer.render(job.scene, preview);
    } finally {
      renderer.setRenderTarget(previous);
      target.dispose();
    }
    if (job.cancelled) {
      world.dispose();
      return;
    }
    job.world = world;
    this.preparationMs = performance.now() - started;
  }
  ready(level: number) {
    return this.pending?.level === level && !!this.pending.world;
  }
  private cancelPreparation() {
    if (!this.pending) return;
    this.pending.cancelled = true;
    this.pending.world?.dispose();
    this.pending = undefined;
  }
  switch(level: number) {
    if (level === this.level) return;
    const start = performance.now();
    const previous = this.current;
    if (this.ready(level) && this.pending?.world) {
      const job = this.pending;
      const world = job.world!;
      this.scene.background = job.scene.background;
      this.scene.fog = job.scene.fog;
      this.scene.add(world.group);
      this.current = world;
      this.pending = undefined;
    } else {
      this.cancelPreparation();
      this.current =
        level === 1
          ? createWawel(this.scene)
          : createChapterSector(this.scene, level, (name) => this.assets.clone(name));
    }
    this.level = level;
    if (level === 1) this.attachLandmarks();
    // Detach immediately, defer resource deletion outside the transition frame.
    previous.group.removeFromParent();
    this.retired.push(() => previous.dispose(true));
    this.transitionMs = performance.now() - start;
    setTimeout(() => this.retired.shift()?.(), 100);
  }
  dispose() {
    this.cancelPreparation();
    this.current.dispose();
    for (const dispose of this.retired.splice(0)) dispose();
  }
}
