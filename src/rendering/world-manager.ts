import * as THREE from 'three';
import { campaignRegistry } from '../campaign/campaign-registry';
import { createWawel } from '../wawel';
import { buildChapterSector, createChapterSector } from '../chapter-world';
import type { AssetManager } from './asset-manager';
import { disposeOwnedWorld } from './world-view';

type Chapter = ReturnType<typeof createChapterSector>;
type SectorWorld = ReturnType<typeof createWawel> | Chapter;
interface CachedSector {
  level: number;
  world: SectorWorld;
  background: THREE.Scene['background'];
  fog: THREE.Scene['fog'];
}
interface PendingSector {
  level: number;
  scene: THREE.Scene;
  world?: Chapter;
  cancelled: boolean;
}
const yieldTask = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
const blueHourLight = new THREE.Color(0x9ab8ed);
export class WorldManager {
  private level = 1;
  private pending?: PendingSector;
  private readonly retired: (() => void)[] = [];
  private cached?: CachedSector;
  public transitionMs = 0;
  public preparationMs = 0;
  current: SectorWorld;
  constructor(
    private readonly scene: THREE.Scene,
    private readonly assets: AssetManager,
    level = 1,
    private readonly prepareAssets: (level: number) => Promise<void> = async () => {},
  ) {
    this.level = level;
    this.current =
      level === 1
        ? createWawel(scene, this.assets.textures)
        : createChapterSector(
            scene,
            level,
            (name) => this.assets.clone(name),
            this.assets.models,
            this.assets.textures,
          );
    this.applyLighting(scene, level);
  }
  attachLandmarks() {
    if (!('attachLandmarks' in this.current)) return;
    const castle = this.assets.clone('wawel-survey-v0986');
    if (castle)
      this.current.attachLandmarks(
        castle,
        this.assets.clone('smok-v0971') ?? this.assets.clone('smok'),
        this.assets.clone('wawel-v09810'),
        this.assets.models,
        this.assets.textures,
      );
  }
  prepare(level: number, renderer: THREE.WebGLRenderer, camera: THREE.Camera) {
    if (
      level < 2 ||
      level > campaignRegistry.lastLevel ||
      this.pending?.level === level ||
      this.cached?.level === level
    )
      return;
    this.cancelPreparation();
    const staging = new THREE.Scene();
    for (const light of this.scene.children.filter((c) => c instanceof THREE.Light))
      staging.add(light.clone());
    this.applyLighting(staging, level);
    const job: PendingSector = {
      level,
      scene: staging,
      cancelled: false,
      world: undefined,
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
    const mark = (phase: string) => performance.mark(`sector-${job.level}-${phase}`);
    mark('assets-start');
    await this.prepareAssets(job.level);
    mark('assets-end');
    if (job.cancelled) return;
    mark('geometry-start');
    const builder = buildChapterSector(
      job.scene,
      job.level,
      (name) => this.assets.clone(name),
      this.assets.models,
      this.assets.textures,
    );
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
    mark('geometry-end');
    const world = next.value;
    if (job.cancelled) {
      world.dispose();
      return;
    }
    world.update(0);
    // Compile while the outgoing sector remains active; warm uploads.
    const preview = camera.clone();
    mark('compile-start');
    await renderer.compileAsync(job.scene, preview);
    mark('compile-end');
    if (job.cancelled) {
      world.dispose();
      return;
    }
    mark('upload-start');
    await this.warmSectorUploads(job, renderer, preview);
    mark('upload-end');
    if (!job.cancelled) await this.waitForUploads(job, renderer);
    if (job.cancelled) {
      world.dispose();
      return;
    }
    job.world = world;
    this.preparationMs = performance.now() - started;
  }
  private async warmSectorUploads(
    job: NonNullable<WorldManager['pending']>,
    renderer: THREE.WebGLRenderer,
    camera: THREE.Camera,
  ) {
    const meshes: THREE.Mesh[] = [];
    job.scene.traverse((object) => {
      if (object instanceof THREE.Mesh && object.frustumCulled) meshes.push(object);
    });
    const target = new THREE.WebGLRenderTarget(1, 1);
    const previous = renderer.getRenderTarget();
    try {
      for (const mesh of meshes) mesh.frustumCulled = false;
      renderer.setRenderTarget(target);
      renderer.render(job.scene, camera);
    } finally {
      for (const mesh of meshes) mesh.frustumCulled = true;
      renderer.setRenderTarget(previous);
      target.dispose();
    }
  }
  private async waitForUploads(job: PendingSector, renderer: THREE.WebGLRenderer) {
    // WebGL uploads execute asynchronously. Do not mark the scene ready until queued uploads finish.
    const gl = renderer.getContext();
    if (!(gl instanceof WebGL2RenderingContext)) return;
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!fence) return;
    gl.flush();
    try {
      while (!job.cancelled && gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED)
        await yieldTask();
    } finally {
      gl.deleteSync(fence);
    }
  }
  ready(level: number) {
    return this.cached?.level === level || (this.pending?.level === level && !!this.pending.world);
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
    const previous: CachedSector = {
      level: this.level,
      world: this.current,
      background: this.scene.background,
      fog: this.scene.fog,
    };
    const cached = this.cached;
    if (cached?.level === level) {
      this.cancelPreparation();
      this.scene.background = cached.background;
      this.scene.fog = cached.fog;
      this.scene.add(cached.world.group);
      this.current = cached.world;
    } else if (this.ready(level) && this.pending?.world) {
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
          ? createWawel(this.scene, this.assets.textures)
          : createChapterSector(
              this.scene,
              level,
              (name) => this.assets.clone(name),
              this.assets.models,
              this.assets.textures,
            );
    }
    this.level = level;
    this.applyLighting(this.scene, level);
    if (level === 1 && cached?.level !== level) this.attachLandmarks();
    // Keep exactly one detached sector for restart/revisit and retire only the older,
    // GPU-idle scene. The just-rendered resources are never deleted during a swap.
    previous.world.group.removeFromParent();
    this.cached = previous;
    if (cached && cached.level !== level) {
      this.retired.push(() => cached.world.dispose(true));
      setTimeout(() => this.retired.shift()?.(), 350);
    }
    this.transitionMs = performance.now() - start;
  }
  update(distance: number, time?: number) {
    this.current.update(distance);
    if (time !== undefined && 'setVisualTime' in this.current) this.current.setVisualTime(time);
    if (this.level === 2) this.applyLighting(this.scene, 2, distance / this.current.route.length);
  }
  private applyLighting(scene: THREE.Scene, level: number, progress = 0) {
    for (const light of scene.children) {
      if (light instanceof THREE.HemisphereLight)
        light.intensity = level === 1 ? 0.72 : level === 2 ? 0.85 - progress * 0.24 : 1.05;
      if (light instanceof THREE.DirectionalLight) {
        light.color.set(level === 1 ? 0xffbd80 : level === 2 ? 0xffbd80 : 0xffe6bc);
        if (level === 2) light.color.lerp(blueHourLight, progress);
        light.intensity = level === 1 ? 2.8 : level === 2 ? 2.8 - progress * 0.9 : 3.5;
      }
    }
  }
  dispose() {
    this.cancelPreparation();
    this.current.dispose();
    this.cached?.world.dispose();
    this.cached = undefined;
    for (const dispose of this.retired.splice(0)) dispose();
  }
}
