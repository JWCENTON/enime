import type { WorldSpace } from './world/world-space';
import { courtTerrainCap } from './world/wawel-court';
import * as THREE from 'three';
import normalImage from '../assets/environment/golden-hour/wisla-normal.png?url';
import { wawelSurface } from './rendering/wawel-surfaces';
import riverArea from '../assets/world/krakow/wawel-river-area.json';
import terrain from '../assets/world/krakow/wawel-terrain.json';
import ortho from '../assets/world/krakow/wawel-ortho-v0981.jpg?url';
import riverMaskUrl from '../assets/world/krakow/wawel-river-mask-v0987.png?url';
import {
  gridToLocal,
  playableGroundHeight as groundHeight,
  localToGrid,
} from './world/terrain-height';
export { gridToLocal, groundHeight, localToGrid };
export function terrainMesh(
  originX: number,
  originZ: number,
  world: WorldSpace,
  sectorGround = false,
  textures?: ReadonlyMap<string, THREE.Texture>,
) {
  const end = world.route.frame(world.route.length);
  const cap = courtTerrainCap(
    world.route,
    world.ground(end.x, end.z),
    Math.hypot(terrain.stepX, terrain.stepY),
  );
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
        terrain.water[i]
          ? Math.min(0.18, terrain.values[i])
          : sectorGround
            ? world.ground(p.x - originX, p.z - originZ)
            : cap({ x: p.x - originX, z: p.z - originZ }, groundHeight(p.x, p.z)),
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
  const grass = wawelSurface('leafy_grass', textures),
    stone = wawelSurface('concrete_pavement_02', textures);
  const riverMask = new THREE.TextureLoader().load(riverMaskUrl);
  riverMask.generateMipmaps = false;
  riverMask.minFilter = THREE.LinearFilter;
  mat.userData.ownedTextures = [
    riverMask,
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
    shader.uniforms.riverMask = { value: riverMask };
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform sampler2D grassDetail;uniform sampler2D stoneDetail;uniform sampler2D riverMask;',
      )
      .replace(
        '#include <map_fragment>',
        `
   if(texture2D(riverMask,vMapUv).r>.7)discard;
   vec4 photo=texture2D(map,vMapUv);
   vec2 detailUv=vMapUv*vec2(350.,275.);
   float vegetation=smoothstep(-.14,.025,photo.g-max(photo.r,photo.b));
   vec4 stone=texture2D(stoneDetail,detailUv);
   vec4 grass=texture2D(grassDetail,detailUv)*vec4(.55,.88,.48,1.);
   vec4 detail=mix(stone,grass,vegetation);
   diffuseColor*=mix(detail,photo,smoothstep(110.,260.,length(vViewPosition)))*.84;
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
  const normalMap = new THREE.TextureLoader().load(normalImage);
  normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: false,
    uniforms: { time: { value: 0 }, normalMap: { value: normalMap }, twilight: { value: 0 } },
    vertexShader: `
       varying vec3 p, viewPoint, worldPoint, axisX, axisZ;
       void main(){
         p=position;
         worldPoint=(modelMatrix*vec4(position,1.)).xyz;
         axisX=normalize(modelMatrix[0].xyz); axisZ=normalize(modelMatrix[2].xyz);
         vec4 view=modelViewMatrix*vec4(position,1.);viewPoint=view.xyz;
         gl_Position=projectionMatrix*view;
       }`,
    fragmentShader: `
       varying vec3 p,viewPoint,worldPoint,axisX,axisZ;uniform float time; uniform float twilight; uniform sampler2D normalMap;
       void main(){
         float ripples=sin(p.x*.31+p.z*.17+time*.34);
         float a=p.x*1.35+p.z*.43+time*.7+ripples*.8;
         float b=p.x*.48-p.z*2.7-time*.9+sin(p.x*.15)*1.2;
         float attenuation=1.-smoothstep(20.,95.,length(viewPoint));
         float sx=(cos(a)*.075+cos(b)*.035)*attenuation;
         float sz=(cos(a)*.035-cos(b)*.085)*attenuation;
         vec2 wave=(texture2D(normalMap,p.xz/8.+time*vec2(.008,.014)).rg-.5)*.55+(texture2D(normalMap,p.xz/15.+time*vec2(-.004,.009)).rg-.5)*.25;
         vec3 normal=normalize(vec3(0.,1.,0.)+axisX*(sx+wave.x)+axisZ*(sz+wave.y));
         vec3 eye=normalize(cameraPosition-worldPoint);
         float fresnel=.035+.8*pow(1.-clamp(dot(eye,normal),0.,1.),3.);
         vec3 reflected=reflect(-eye,normal);
         vec3 sky=mix(vec3(.57,.72,.76),vec3(.17,.43,.62),clamp(reflected.y,0.,1.));
         float sun=pow(max(0.,dot(normal,normalize(eye+normalize(vec3(-.48,.65,.59))))),36.);
         float current=.5+.22*sin(p.z*.043+p.x*.051+time*.11);
         vec3 base=mix(vec3(.09,.23,.26),vec3(.16,.36,.38),current);
         float broad=sin(p.x*.22+p.z*.11+time*.62)*.041 + sin(a+b)*.030*attenuation;
         vec3 color=mix(base,sky,fresnel)+sun*vec3(.32,.23,.12)+broad;
         color=mix(color,color*vec3(.55,.74,1.08)+vec3(.01,.02,.04),twilight); gl_FragColor=vec4(mix(color,vec3(.76,.72,.69),smoothstep(100.,355.,length(viewPoint))),1.);
       }`,
  });
  material.userData.ownedTextures = [normalMap];
  return { mesh: new THREE.Mesh(geo, material), material };
}
