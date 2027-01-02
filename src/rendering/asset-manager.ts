import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';

export class AssetManager {
  readonly models = new Map<string, GLTF>();
  private readonly loader = new GLTFLoader();
  private readonly pending = new Map<string, Promise<GLTF>>();
  readonly textures = new Map<string, THREE.Texture>();
  private readonly texturePending = new Map<string, Promise<void>>();
  private readonly images = new Map<string, HTMLImageElement>();
  preloadImage(url: string) {
    if (this.images.has(url)) return;
    const image = new Image();
    image.decoding = 'async';
    image.src = url;
    this.images.set(url, image);
  }
  async load(urls: Record<string, string>, progress?: (completed: number, total: number) => void) {
    const entries = Object.entries(urls);
    let completed = 0;
    await Promise.all(
      entries.map(async ([path, url]) => {
        const name = path.split('/').pop()!.replace('.glb', '');
        if (!this.models.has(name)) {
          let pending = this.pending.get(name);
          if (!pending) {
            pending = this.loader
              .loadAsync(url)
              .then((asset) => {
                this.models.set(name, asset);
                return asset;
              })
              .finally(() => this.pending.delete(name));
            this.pending.set(name, pending);
          }
          await pending;
        }
        progress?.(++completed, entries.length);
      }),
    );
  }
  async loadTexture(name: string, url: string, configure?: (texture: THREE.Texture) => void) {
    if (this.textures.has(name)) return;
    let pending = this.texturePending.get(name);
    if (!pending) {
      pending = new THREE.TextureLoader()
        .loadAsync(url)
        .then((texture) => {
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.flipY = true;
          texture.generateMipmaps = true;
          texture.minFilter = THREE.LinearMipmapLinearFilter;
          configure?.(texture);
          texture.userData.sharedAsset = true;
          this.textures.set(name, texture);
        })
        .finally(() => this.texturePending.delete(name));
      this.texturePending.set(name, pending);
    }
    await pending;
  }
  clone(name: string) {
    const asset = this.models.get(name);
    if (!asset) return;
    const object = asset.scene.clone(true);
    object.traverse((node) => {
      node.userData.sharedAsset = true;
    });
    return object;
  }
  dispose() {
    const geometries = new Set<THREE.BufferGeometry>(),
      materials = new Set<THREE.Material>(),
      textures = new Set<THREE.Texture>();
    for (const asset of this.models.values())
      asset.scene.traverse((node) => {
        if (!(node instanceof THREE.Mesh)) return;
        geometries.add(node.geometry);
        for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
          materials.add(material);
          for (const value of Object.values(material))
            if (value instanceof THREE.Texture) textures.add(value);
        }
      });
    geometries.forEach((g) => g.dispose());
    textures.forEach((t) => t.dispose());
    materials.forEach((m) => m.dispose());
    for (const texture of this.textures.values()) texture.dispose();
    this.textures.clear();
    this.models.clear();
    this.images.clear();
  }
}
