import * as THREE from 'three';
import { surfaceTexture } from './surfaces';
import terrain from '../assets/world/krakow/wawel-terrain.json';
import ortho from '../assets/world/krakow/wawel-ortho.png?url';
import { gridToLocal, groundHeight, localToGrid } from './world/terrain-height';
export { gridToLocal, groundHeight, localToGrid };
export function terrainMesh(originX: number, originZ: number) {
  const positions: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  for (let y = 0; y < terrain.height; y++)
    for (let x = 0; x < terrain.width; x++) {
      const e = terrain.west + x * terrain.stepX,
        n = terrain.north - y * terrain.stepY,
        p = gridToLocal(e, n);
      positions.push(p.x - originX, terrain.values[y * terrain.width + x], p.z - originZ);
      uv.push((e - 566550) / 700, (n - 243000) / 550);
      if (x + 1 < terrain.width && y + 1 < terrain.height) {
        const i = y * terrain.width + x;
        indices.push(i, i + terrain.width, i + 1, i + 1, i + terrain.width, i + terrain.width + 1);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  const texture = new THREE.TextureLoader().load(ortho);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.92,
    side: THREE.DoubleSide,
  });
  const grass = surfaceTexture('grass'),
    stone = surfaceTexture('stone');
  mat.userData.ownedTextures = [grass.map, grass.normalMap, stone.map, stone.normalMap];
  grass.normalMap.repeat.set(350, 275);
  mat.normalMap = grass.normalMap;
  mat.normalScale.set(0.2, 0.2);
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.grassDetail = { value: grass.map };
    shader.uniforms.stoneDetail = { value: stone.map };
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform sampler2D grassDetail;uniform sampler2D stoneDetail;',
      )
      .replace(
        '#include <map_fragment>',
        `
   vec4 photo=texture2D(map,vMapUv);
   vec2 detailUv=vMapUv*vec2(350.,275.);
   float vegetation=smoothstep(.005,.065,photo.g-max(photo.r,photo.b));
   vec4 detail=mix(texture2D(stoneDetail,detailUv),texture2D(grassDetail,detailUv),vegetation);
   diffuseColor*=mix(detail,photo,smoothstep(65.,140.,length(vViewPosition)));
  `,
      );
  };
  return new THREE.Mesh(g, mat);
}
export function riverMesh(originX: number, originZ: number) {
  const vertices: number[] = [],
    indices: number[] = [];
  for (let y = 0; y < terrain.height; y++)
    for (let x = 0; x < terrain.width; x++) {
      const p = gridToLocal(terrain.west + x * terrain.stepX, terrain.north - y * terrain.stepY);
      vertices.push(p.x - originX, terrain.values[y * terrain.width + x] + 0.045, p.z - originZ);
      if (x + 1 < terrain.width && y + 1 < terrain.height) {
        const i = y * terrain.width + x;
        if (
          terrain.water[i] &&
          terrain.water[i + 1] &&
          terrain.water[i + terrain.width] &&
          terrain.water[i + terrain.width + 1]
        )
          indices.push(
            i,
            i + terrain.width,
            i + 1,
            i + 1,
            i + terrain.width,
            i + terrain.width + 1,
          );
      }
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    uniforms: { time: { value: 0 } },
    vertexShader:
      'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec3 p;uniform float time;void main(){float a=sin(p.x*.8+p.z*.5+time*1.1);float b=sin(p.z*1.3-p.x*.4-time*.8);float f=pow(max(0.,a*b),7.);gl_FragColor=vec4(vec3(.12,.28,.30)+f*.16,.72);}',
  });
  return { mesh: new THREE.Mesh(geo, material), material };
}
