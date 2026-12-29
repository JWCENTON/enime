import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';

export class AssetManager {
  readonly models = new Map<string, GLTF>();
  private readonly loader = new GLTFLoader();
  private readonly images = new Map<string, HTMLImageElement>();
  preloadImage(url: string) {
    if (this.images.has(url)) return;
    const image = new Image();
    image.decoding = 'async';
    image.src = url;
    this.images.set(url, image);
  }
  async load(urls: Record<string, string>) {
    await Promise.all(
      Object.entries(urls).map(async ([path, url]) => {
        this.models.set(
          path.split('/').pop()!.replace('.glb', ''),
          await this.loader.loadAsync(url),
        );
      }),
    );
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
    this.models.clear();
    this.images.clear();
  }
}
