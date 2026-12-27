import * as THREE from 'three';
import {Route,blocked,footprint,type Footprint} from './navigation';
import {surfaceTexture} from './surfaces';
import sector from '../assets/world/krakow/sector.json';
type Feature={id:string;points:number[][];name:string;height?:number;kind?:string};
const originX=-80.32,originZ=-54.55;
const transform=(p:number[])=>new THREE.Vector2(p[0]-originX,-(p[1]-originZ));
export function createWawel(scene:THREE.Scene){
  scene.background=new THREE.Color(0x8db5cb);scene.fog=new THREE.Fog(0x8db5cb,75,280);
  const material=(color:number)=>new THREE.MeshStandardMaterial({color,roughness:.82});
  const masonry=material(0xd0b798),roof=material(0x803e35),stone=material(0x9d8c75),green=material(0x527a52),roadMat=material(0x626568),waterMat=material(0x267d91),gold=material(0xa58a4d);
  const asphalt=new THREE.MeshStandardMaterial({...surfaceTexture("asphalt"),roughness:.88});const pavingMat=new THREE.MeshStandardMaterial({...surfaceTexture("stone"),roughness:.9});const grassMat=new THREE.MeshStandardMaterial({...surfaceTexture("grass"),roughness:.94});grassMat.map!.repeat.set(110,110);const group=new THREE.Group();scene.add(group);const buildings:Footprint[]=[];const routes=sector.roads.filter(r=>r.name==="Bulwar Czerwieński");const routePoints=[...routes.find(r=>r.points[0][0]===-272.15)!.points,...routes.find(r=>r.points[0][0]===-191.9)!.points.slice(1),...routes.find(r=>r.points[0][0]===-80.32)!.points.slice(1)];const route=new Route(routePoints.map(p=>({x:p[0]-originX,z:p[1]-originZ})));
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(1100,1100),grassMat);ground.rotation.x=-Math.PI/2;ground.position.y=-.12;group.add(ground);
  function polygon(feature:Feature,mat:THREE.Material,height=0,y=0){
    const pts=feature.points.map(transform);if(pts.length<3)return;
    const shape=new THREE.Shape(pts);const geo=height?new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false}):new THREE.ShapeGeometry(shape);
    const m=new THREE.Mesh(geo,mat);m.rotation.x=-Math.PI/2;m.position.y=y;group.add(m);return m;
  }
  function line(feature:Feature,mat:THREE.Material,width:number,y=.015){
    const vertices:number[]=[],uvs:number[]=[];
    for(let i=1;i<feature.points.length;i++){const a=transform(feature.points[i-1]),b=transform(feature.points[i]),d=b.clone().sub(a).normalize(),n=new THREE.Vector2(-d.y,d.x).multiplyScalar(width/2);
      for(const p of [a.clone().add(n),a.clone().sub(n),b.clone().add(n),b.clone().add(n),a.clone().sub(n),b.clone().sub(n)]){vertices.push(p.x,y,-p.y);uvs.push(p.x*.22,p.y*.22)}}
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.computeVertexNormals();const mesh=new THREE.Mesh(geometry,mat);mesh.material.side=THREE.DoubleSide;group.add(mesh);
  }
  for(const w of sector.waterways){if(w.points.length>3&&w.points[0][0]===w.points.at(-1)![0]&&w.points[0][1]===w.points.at(-1)![1])polygon(w,waterMat,0,-.015);else if(w.name==='Wisła')line(w,waterMat,65,-.02)}
  for(const r of sector.roads)line(r,roadMat,['primary','secondary','tertiary'].includes(r.kind)?8:3);
  const boxGeo=new THREE.BoxGeometry(1,1,1),cylinder=new THREE.CylinderGeometry(.5,.5,1,12),cone=new THREE.ConeGeometry(.5,1,12);
  function object(geo:THREE.BufferGeometry,mat:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);group.add(m);return m}
  // Preserve mapped footprints. The play corridor is a compressed, authored boulevard with clearance for combat.
  for(const b of sector.buildings){
    const cx=b.points.reduce((a,p)=>a+p[0],0)/b.points.length-originX,cz=b.points.reduce((a,p)=>a+p[1],0)/b.points.length-originZ;

    const landmark=/Baszta|Katedr|Bazylika|Skarbiec/.test(b.name);
    const h=b.height;const hill=landmark?12:0;polygon(b,landmark?stone:masonry,h,hill);buildings.push(footprint(b.points.map(p=>({x:p[0]-originX,z:p[1]-originZ})),h+hill));
    if(landmark){const width=Math.max(4,Math.min(14,Math.max(...b.points.map(p=>p[0]))-Math.min(...b.points.map(p=>p[0]))));object(cone,roof,cx,hill+h+width*.29,cz,width,width*.6,width)}
  }
  // Original artistic reconstruction of Wawel's hill, curtain walls and roofline.
  object(new THREE.SphereGeometry(.5,24,12),green,-53,2,-105,100,24,110);
  object(boxGeo,stone,-37,12,-92,48,13,6);object(boxGeo,masonry,-53,20,-111,48,16,24);object(boxGeo,roof,-53,29,-111,50,3,26);
  for(const [x,z,h] of [[-25,-80,28],[-70,-95,32],[-48,-132,38],[-78,-125,30]]){
    object(cylinder,stone,x,12+h/2,z,8,h,8);object(cone,roof,x,12+h+4,z,10,8,10);object(cylinder,gold,x,12+h+8,z,.8,2,.8);
  }
  const behind=route.world(0,0,20);line({id:'route',name:'Bulwar Czerwieński',points:[[behind.x+originX,behind.z+originZ],...routePoints]},asphalt,8,.04);
  const paving=new THREE.InstancedMesh(boxGeo,pavingMat,160);const pavingDummy=new THREE.Object3D();for(let i=0;i<160;i++){const f=route.frame(Math.floor(i/2)*2),p=route.world(Math.floor(i/2)*2,i%2?4.2:-4.2,0);pavingDummy.position.set(p.x,.08,p.z);pavingDummy.rotation.y=-f.angle;pavingDummy.scale.set(.24,.16,2);pavingDummy.updateMatrix();paving.setMatrixAt(i,pavingDummy.matrix)}group.add(paving);
  const sidewalk=new THREE.InstancedMesh(boxGeo,pavingMat,160);for(let i=0;i<160;i++){const f=route.frame(Math.floor(i/2)*2),p=route.world(Math.floor(i/2)*2,i%2?5.0:-5.0,0);pavingDummy.position.set(p.x,.02,p.z);pavingDummy.rotation.y=-f.angle;pavingDummy.scale.set(1.4,.08,2);pavingDummy.updateMatrix();sidewalk.setMatrixAt(i,pavingDummy.matrix)}group.add(sidewalk);
  const lamps=new THREE.InstancedMesh(boxGeo,stone,50),lights=new THREE.InstancedMesh(boxGeo,new THREE.MeshBasicMaterial({color:0xffe6aa}),50),dummy=new THREE.Object3D();
  for(let i=0;i<50;i++){const p=route.world(Math.floor(i/2)*7,i%2?-5:5,0);dummy.position.set(p.x,1.8,p.z);dummy.scale.set(.12,3.6,.12);dummy.updateMatrix();lamps.setMatrixAt(i,dummy.matrix);dummy.position.y=3.65;dummy.scale.set(.35,.25,.35);dummy.updateMatrix();lights.setMatrixAt(i,dummy.matrix)}
  group.add(lamps,lights);
  for(let i=0;i<20;i++){const p=route.world(i*7,8,0);object(cylinder,stone,p.x,1.4,p.z,.20,2.8,.20);object(new THREE.IcosahedronGeometry(.5,1),green,p.x,3.2,p.z,2.5,3.4,2.5)}
  for(let i=0;i<12;i++){const p=route.world(8+i*12,6.1,0);object(boxGeo,stone,p.x,.5,p.z,1.35,.14,.42);object(boxGeo,stone,p.x,.25,p.z,.12,.5,.38);object(boxGeo,material(0x354c56),p.x+.8,.43,p.z,.33,.85,.33)}
  const carrier=object(boxGeo,material(0x293d54),0,23,-130,15,2.4,6);
  return {kind:'Kraków — Wawel',route,local(time:number,x:number,z:number){const f=route.frame(time*2.2),p=route.world(time*2.2-(z-2.5),x,0),dx=p.x-f.x,dz=p.z-f.z,c=Math.cos(f.angle),s=Math.sin(f.angle);return {x:c*dx+s*dz,z:-s*dx+c*dz+2.5}},blocked(time:number,x:number,y:number,z:number,radius:number){return blocked(route.world(time*2.2-(z-2.5),x,0),radius,y,buildings)},update(time:number){const f=route.frame(time*2.2);group.rotation.y=f.angle;const c=Math.cos(f.angle),s=Math.sin(f.angle);group.position.set(-c*f.x-s*f.z,0,s*f.x-c*f.z+2.5);carrier.position.x=Math.sin(time*.12)*3},dispose(){scene.remove(group);group.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();if(!Array.isArray(o.material))o.material.dispose()}})}};
}






