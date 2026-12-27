import * as THREE from 'three';
import {Route,blocked,footprint,type Footprint} from './navigation';
import {surfaceTexture} from './surfaces';
import {terrainMesh,groundHeight,riverMesh} from './wawel-terrain';
import routeData from '../assets/world/krakow/wawel-route.json';
import pois from '../assets/world/krakow/wawel-poi.json';
import landmarkNames from '../assets/world/krakow/wawel-landmarks.json';
import sector from '../assets/world/krakow/sector.json';
type Feature={id:string;points:number[][];name:string;height?:number;kind?:string};
const originX=-80.32,originZ=-54.55;
const transform=(p:number[])=>new THREE.Vector2(p[0]-originX,-(p[1]-originZ));
export function createWawel(scene:THREE.Scene){
  scene.background=new THREE.Color(0x8db5cb);scene.fog=new THREE.Fog(0x8db5cb,75,280);
  const material=(color:number)=>new THREE.MeshStandardMaterial({color,roughness:.82});
  const masonry=material(0xd0b798),roof=material(0x803e35),stone=material(0x9d8c75),green=material(0x527a52),roadMat=material(0x626568),waterMat=material(0x267d91),gold=material(0xa58a4d);
  const asphalt=new THREE.MeshStandardMaterial({...surfaceTexture("asphalt"),roughness:.88});const pavingMat=new THREE.MeshStandardMaterial({...surfaceTexture("stone"),roughness:.9});const grassMat=new THREE.MeshStandardMaterial({...surfaceTexture("grass"),roughness:.94});grassMat.map!.repeat.set(110,110);const group=new THREE.Group();scene.add(group);const buildings:Footprint[]=[];const routePoints=routeData.points;const route=new Route(routePoints.map(p=>({x:p[0]-originX,z:p[1]-originZ})));
  group.add(terrainMesh(originX,originZ));const river=riverMesh(originX,originZ);group.add(river.mesh);
  function polygon(feature:Feature,mat:THREE.Material,height=0,y=0){
    const pts=feature.points.map(transform);if(pts.length<3)return;
    const shape=new THREE.Shape(pts);const geo=height?new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false}):new THREE.ShapeGeometry(shape);
    const m=new THREE.Mesh(geo,mat);m.rotation.x=-Math.PI/2;const p=feature.points[0];m.position.y=y+groundHeight(p[0],p[1]);group.add(m);return m;
  }
  function line(feature:Feature,mat:THREE.Material,width:number,y=.015){
    const vertices:number[]=[],uvs:number[]=[];
    for(let i=1;i<feature.points.length;i++){const a=transform(feature.points[i-1]),b=transform(feature.points[i]),d=b.clone().sub(a).normalize(),n=new THREE.Vector2(-d.y,d.x).multiplyScalar(width/2);
      for(const p of [a.clone().add(n),a.clone().sub(n),b.clone().add(n),b.clone().add(n),a.clone().sub(n),b.clone().sub(n)]){vertices.push(p.x,y+groundHeight(p.x+originX,-p.y+originZ),-p.y);uvs.push(p.x*.22,p.y*.22)}}
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.computeVertexNormals();const mesh=new THREE.Mesh(geometry,mat);mesh.material.side=THREE.DoubleSide;group.add(mesh);
  }
  for(const w of sector.waterways){if(w.points.length>3&&w.points[0][0]===w.points.at(-1)![0]&&w.points[0][1]===w.points.at(-1)![1])polygon(w,waterMat,0,-.015);}
  
  const boxGeo=new THREE.BoxGeometry(1,1,1),cylinder=new THREE.CylinderGeometry(.5,.5,1,12),cone=new THREE.ConeGeometry(.5,1,12);
  function object(geo:THREE.BufferGeometry,mat:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);group.add(m);return m}
  // Preserve mapped footprints. The play corridor is a compressed, authored boulevard with clearance for combat.
  for(const b of sector.buildings){
    const cx=b.points.reduce((a,p)=>a+p[0],0)/b.points.length-originX,cz=b.points.reduce((a,p)=>a+p[1],0)/b.points.length-originZ;

    const landmark=/Baszta|Katedr|Bazylika|Skarbiec/.test(b.name);
    const h=b.height;const hill=0;if(!landmarkNames.includes(b.name))polygon(b,landmark?stone:masonry,h,hill);buildings.push(footprint(b.points.map(p=>({x:p[0]-originX,z:p[1]-originZ})),h+hill));
    if(landmark&&!landmarkNames.includes(b.name)){const width=Math.max(4,Math.min(14,Math.max(...b.points.map(p=>p[0]))-Math.min(...b.points.map(p=>p[0]))));object(cone,roof,cx,hill+h+groundHeight(cx+originX,cz+originZ)+width*.29,cz,width,width*.6,width)}
  }
  const pathVertices:number[]=[],pathUv:number[]=[];for(let d=0;d<route.length;d+=1){const next=Math.min(route.length,d+1),a=route.world(d,-1.45,0),b=route.world(d,1.45,0),c=route.world(next,-1.45,0),e=route.world(next,1.45,0);for(const p of [a,b,c,c,b,e]){pathVertices.push(p.x,groundHeight(p.x+originX,p.z+originZ)+.18,p.z);pathUv.push(p.x*.28,p.z*.28)}}const pathGeometry=new THREE.BufferGeometry();pathGeometry.setAttribute("position",new THREE.Float32BufferAttribute(pathVertices,3));pathGeometry.setAttribute("uv",new THREE.Float32BufferAttribute(pathUv,2));pathGeometry.computeVertexNormals();pavingMat.side=THREE.DoubleSide;group.add(new THREE.Mesh(pathGeometry,pavingMat));
  const treeGeo=new THREE.IcosahedronGeometry(.5,1),trunks=new THREE.InstancedMesh(cylinder,material(0x5e4937),pois.length),crowns=new THREE.InstancedMesh(treeGeo,green,pois.length),props=new THREE.InstancedMesh(boxGeo,stone,pois.length),dummy=new THREE.Object3D();
  let trees=0,objects=0;
  for(const p of pois){
    const x=p.x-originX,z=p.z-originZ,y=groundHeight(p.x,p.z);
    if(p.kind==='tree'){let near=false;for(let d=0;d<route.length;d+=3){const q=route.at(d);if(Math.hypot(x-q.x,z-q.z)<2.5){near=true;break}}if(near)continue;const h=3.0+Math.abs(Math.sin(p.x*7+p.z))*3;dummy.position.set(x,y+h*.35,z);dummy.scale.set(.18,h*.7,.18);dummy.updateMatrix();trunks.setMatrixAt(trees,dummy.matrix);dummy.position.y=y+h*.78;dummy.scale.set(h*.54,h*.76,h*.54);dummy.updateMatrix();crowns.setMatrixAt(trees,dummy.matrix);trees++}
    else if(p.kind==='lamp'||p.kind==='bench'||p.kind==='waste_basket'){dummy.position.set(x,y+(p.kind==='lamp'?1.5:.38),z);dummy.scale.set(p.kind==='bench'?1.3:.18,p.kind==='lamp'?3:.65,p.kind==='bench'?.5:.2);dummy.updateMatrix();props.setMatrixAt(objects++,dummy.matrix)}
  }
  trunks.count=crowns.count=trees;props.count=objects;group.add(trunks,crowns,props);
  const carrier=object(boxGeo,material(0x293d54),0,23,-130,15,2.4,6);
  return {kind:'Kraków — Wawel',route,overview(camera:THREE.OrthographicCamera){group.updateMatrixWorld(true);const center=group.localToWorld(new THREE.Vector3(-40-originX,0,-193-originZ));const north=new THREE.Vector3(-1,0,0).transformDirection(group.matrixWorld);camera.up.copy(north);camera.position.set(center.x,600,center.z);camera.lookAt(center);camera.updateMatrixWorld(true)},attachLandmarks(model:THREE.Object3D,dragon?:THREE.Object3D){group.add(model);if(dragon){const p=pois.find(p=>p.name==='Smok Wawelski');if(p){dragon.position.set(p.x-originX,groundHeight(p.x,p.z),p.z-originZ);group.add(dragon)}}},local(time:number,x:number,z:number){const f=route.frame(Math.min(route.length,time/60*route.length)),p=route.world(Math.min(route.length,time/60*route.length)-(z-2.5),x,0),dx=p.x-f.x,dz=p.z-f.z,c=Math.cos(f.angle),s=Math.sin(f.angle);return {x:c*dx+s*dz,z:-s*dx+c*dz+2.5}},blocked(time:number,x:number,y:number,z:number,radius:number){return blocked(route.world(Math.min(route.length,time/60*route.length)-(z-2.5),x,0),radius,y,buildings)},update(time:number){river.material.uniforms.time.value=time;const f=route.frame(Math.min(route.length,time/60*route.length));group.rotation.y=f.angle;const c=Math.cos(f.angle),s=Math.sin(f.angle);group.position.set(-c*f.x-s*f.z,-groundHeight(f.x+originX,f.z+originZ),s*f.x-c*f.z+2.5);carrier.position.x=Math.sin(time*.12)*3},dispose(){scene.remove(group);group.traverse(o=>{if(o instanceof THREE.Mesh&&!o.userData.sharedAsset){o.geometry.dispose();if(!Array.isArray(o.material))o.material.dispose()}})}};
}










