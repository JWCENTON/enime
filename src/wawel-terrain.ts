import * as THREE from 'three';
import { wawelSurface } from './rendering/wawel-surfaces';
import riverArea from '../assets/world/krakow/wawel-river-area.json';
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
      const i = y * terrain.width + x;
      positions.push(
        p.x - originX,
        terrain.water[i] ? Math.min(0.18, terrain.values[i]) : terrain.values[i],
        p.z - originZ,
      );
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
  const grass = wawelSurface('leafy_grass'),
    stone = wawelSurface('concrete_pavement_02');
  mat.userData.ownedTextures = [
    grass.map,
    grass.normalMap,
    grass.roughnessMap,
    stone.map,
    stone.normalMap,
    stone.roughnessMap,
  ];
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
   float vegetation=smoothstep(-.075,.025,photo.g-max(photo.r,photo.b));
   vec4 stone=texture2D(stoneDetail,detailUv);
   vec4 grass=texture2D(grassDetail,detailUv)*vec4(.55,.88,.48,1.);
   vec4 detail=mix(stone,grass,vegetation);
   diffuseColor*=mix(detail,photo,smoothstep(110.,260.,length(vViewPosition)));
  `,
      );
  };
  return new THREE.Mesh(g, mat);
}
export function riverMesh(originX: number, originZ: number) {
  const ring = (points: number[][]) =>
    points.map((p) => new THREE.Vector2(p[0] - originX, -(p[1] - originZ)));
  const shape = new THREE.Shape(ring(riverArea.outer));
  for (const hole of riverArea.holes) shape.holes.push(new THREE.Path(ring(hole)));
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0.27, 0);
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: false,
    uniforms: { time: { value: 0 } },
    vertexShader:
      'varying vec3 p;varying vec3 viewPoint;void main(){p=position;vec4 view=modelViewMatrix*vec4(position,1.);viewPoint=view.xyz;gl_Position=projectionMatrix*view;}',
    fragmentShader:
      'varying vec3 p;varying vec3 viewPoint;uniform float time;void main(){float wave=sin(p.x*2.4+p.z*.8+time*1.3)+.55*sin(p.x*5.7-p.z*2.1-time*1.8)+.3*sin(p.z*8.2+p.x*.6+time*.6);float sheen=pow(max(0.,wave*.43+.13),3.);float distanceFade=smoothstep(10.,100.,length(viewPoint));vec3 c=mix(vec3(.12,.29,.30),vec3(.40,.58,.64),distanceFade);gl_FragColor=vec4(mix(c+sheen*vec3(.36,.29,.17),vec3(.71,.81,.82),smoothstep(100.,355.,length(viewPoint))),1.);}',
  });
  return { mesh: new THREE.Mesh(geo, material), material };
}
