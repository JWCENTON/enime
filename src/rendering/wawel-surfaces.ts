import * as THREE from 'three';
import type { AssetManager } from './asset-manager';
import paving from '../../assets/textures/stage1-v0982/promenade.webp?url';

type Surface = 'concrete_pavement_02' | 'brick_wall_006' | 'leafy_grass';
const surfaces = ['concrete_pavement_02', 'brick_wall_006', 'leafy_grass'] as const;
const channels = ['Diffuse', 'nor_gl', 'Rough'] as const;
const urls = import.meta.glob('../../assets/textures/v0981/*.jpg', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;
const key = (name: Surface, suffix: string) => `campaign-surface/${name}/${suffix}`;
const url = (name: Surface, suffix: string) =>
  name === 'concrete_pavement_02' && suffix === 'Diffuse'
    ? paving
    : urls[`../../assets/textures/v0981/${name}-${suffix}.jpg`];
function configure(texture: THREE.Texture, name: Surface, suffix: string) {
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  texture.colorSpace = suffix === 'Diffuse' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (name === 'leafy_grass' && suffix === 'nor_gl') texture.repeat.set(350, 275);
}
export async function loadCampaignSurfaces(assets: AssetManager) {
  await Promise.all(
    surfaces.flatMap((name) =>
      channels.map((suffix) =>
        assets.loadTexture(key(name, suffix), url(name, suffix), (texture) =>
          configure(texture, name, suffix),
        ),
      ),
    ),
  );
}
export function wawelSurface(name: Surface, textures?: ReadonlyMap<string, THREE.Texture>) {
  const load = (suffix: string) => {
    const shared = textures?.get(key(name, suffix));
    if (shared) return shared;
    const texture = new THREE.TextureLoader().load(url(name, suffix));
    configure(texture, name, suffix);
    return texture;
  };
  return {
    map: load('Diffuse'),
    normalMap: load('nor_gl'),
    roughnessMap: load('Rough'),
    normalScale: new THREE.Vector2(0.55, 0.55),
  };
}
