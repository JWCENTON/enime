import * as THREE from 'three';
import paving from '../../assets/textures/stage1-v0982/promenade.webp?url';

type Surface = 'concrete_pavement_02' | 'brick_wall_006' | 'leafy_grass';
const urls = import.meta.glob('../../assets/textures/v0981/*.jpg', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

export function wawelSurface(name: Surface) {
  const loader = new THREE.TextureLoader();
  const load = (suffix: string, color = false) => {
    const texture = loader.load(
      name === 'concrete_pavement_02' && suffix === 'Diffuse'
        ? paving
        : urls[`../../assets/textures/v0981/${name}-${suffix}.jpg`],
    );
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 4;
    if (color) texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };
  return {
    map: load('Diffuse', true),
    normalMap: load('nor_gl'),
    roughnessMap: load('Rough'),
    normalScale: new THREE.Vector2(0.55, 0.55),
  };
}
