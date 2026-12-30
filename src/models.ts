import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
export type ModelName =
  | 'soldier'
  | 'zombie'
  | 'heavy-mutant'
  | 'assault-rifle'
  | 'minigun'
  | 'military-container'
  | 'recruitment-barrier'
  | 'rescue-capsule';
const paths = import.meta.glob('../assets/models/*.glb', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;
export class ModelLibrary {
  private assets = new Map<ModelName, GLTF>();
  async load() {
    const loader = new GLTFLoader();
    await Promise.all(
      Object.entries(paths).map(async ([path, url]) => {
        const name = path.split('/').pop()!.replace('.glb', '') as ModelName;
        this.assets.set(name, await loader.loadAsync(url));
      }),
    );
  }
  get ready() {
    return this.assets.size === 8;
  }
  get clips() {
    return Object.fromEntries(
      [...this.assets].map(([name, asset]) => [name, asset.animations.map((a) => a.name)]),
    );
  }
  create(name: ModelName) {
    const asset = this.assets.get(name);
    if (!asset) return;
    const root = clone(asset.scene),
      mixer = new THREE.AnimationMixer(root);
    return { root, mixer, clips: asset.animations };
  }
}
export class AnimatedPool {
  private objects = new Map<
    number,
    {
      root: THREE.Object3D;
      mixer: THREE.AnimationMixer;
      clips: THREE.AnimationClip[];
      action?: THREE.AnimationAction;
      state?: string;
    }
  >();
  constructor(
    private library: ModelLibrary,
    private scene: THREE.Scene,
    private name: ModelName,
    private limit: number,
  ) {}
  update(items: { id: number; x: number; z: number; scale: number; state: string }[], dt: number) {
    const selected = items.slice(0, this.limit),
      active = new Set(selected.map((i) => i.id));
    for (const [id, obj] of this.objects)
      if (!active.has(id)) {
        this.scene.remove(obj.root);
        obj.mixer.stopAllAction();
        obj.mixer.uncacheRoot(obj.root);
        this.objects.delete(id);
      }
    for (const item of selected) {
      let obj = this.objects.get(item.id);
      if (!obj) {
        const loaded = this.library.create(this.name);
        if (!loaded) continue;
        obj = loaded;
        this.objects.set(item.id, obj);
        this.scene.add(obj.root);
      }
      obj.root.position.set(item.x, 0, item.z);
      obj.root.scale.setScalar(item.scale);
      if (this.name !== 'soldier') obj.root.rotation.y = Math.PI;
      if (obj.state !== item.state) {
        const clip = obj.clips.find((c) => c.name === item.state) || obj.clips[0];
        if (clip) {
          obj.action?.fadeOut(0.15);
          obj.action = obj.mixer.clipAction(clip).reset().fadeIn(0.15).play();
          obj.action.time = (item.id * 0.13) % clip.duration;
          obj.state = item.state;
        }
      }
      obj.mixer.update(dt);
    }
    return active;
  }
}
