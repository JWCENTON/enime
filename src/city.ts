import * as THREE from 'three';
export function createCity(scene:THREE.Scene){
  scene.background=new THREE.Color(0x536e91);scene.fog=new THREE.Fog(0x536e91,45,145);
  const cube=new THREE.BoxGeometry(1,1,1),cylinder=new THREE.CylinderGeometry(.5,.5,1,8);
  const material=(color:number,metalness=.15)=>new THREE.MeshStandardMaterial({color,metalness,roughness:.7});
  const concrete=material(0x343e50),asphalt=material(0x202c3d),steel=material(0x1b2b40,.55),glass=material(0x32627e,.7),light=new THREE.MeshBasicMaterial({color:0x64d9ef}),amber=new THREE.MeshBasicMaterial({color:0xe9a64e}),white=material(0xa6c0c8);
  const groups=new Map<THREE.Material,{x:number;y:number;z:number;w:number;h:number;d:number}[]>();
  const add=(m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>{let a=groups.get(m);if(!a){a=[];groups.set(m,a)}a.push({x,y,z,w,h,d})};
  const floor=new THREE.Mesh(cube,asphalt);floor.position.set(0,-.2,-48);floor.scale.set(150,.35,170);scene.add(floor);
  const textureCanvas=document.createElement('canvas');textureCanvas.width=256;textureCanvas.height=256;const ctx=textureCanvas.getContext('2d')!;ctx.fillStyle='#414e60';ctx.fillRect(0,0,256,256);
  let seed=8123;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  for(let i=0;i<8000;i++){ctx.fillStyle=i%2?'#ffffff19':'#06152c30';ctx.fillRect(random()*256,random()*256,1,1)}
  ctx.strokeStyle='#202e40';ctx.lineWidth=2;ctx.strokeRect(0,0,256,256);
  const tex=new THREE.CanvasTexture(textureCanvas);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(3,30);
  const road=new THREE.Mesh(new THREE.PlaneGeometry(12,150),new THREE.MeshStandardMaterial({map:tex,roughness:.9}));road.rotation.x=-Math.PI/2;road.position.set(0,.01,-55);scene.add(road);
  for(let z=-110;z<20;z+=6){
    for(const x of [-2,2])add(white,x,.035,z,.07,.03,2.4);
    for(const side of [-1,1]){
      add(concrete,side*7.2,.13,z,2.7,.28,5.9);add(amber,side*5.9,.13,z,.13,.04,2.6);
      if(z%12===-2){add(steel,side*6.8,1.8,z,.12,3.5,.12);add(light,side*6.55,3.55,z,.55,.13,.25)}
      if(z%18===-2){add(steel,side*8.2,.28,z,1.4,.55,2.6);add(glass,side*8.2,.68,z,1.2,.4,1.5);add(amber,side*8.2,.35,z+1.32,1.1,.12,.05)}
    }
  }
  for(const side of [-1,1])for(let row=0;row<3;row++)for(let i=0;i<12;i++){
    const x=side*(11+row*9+random()*2),z=5-i*11-random()*3,h=9+random()*24,w=4+random()*3,d=5+random()*3;
    add(concrete,x,h/2,z,w,h,d);add(steel,x,h/2,z,w+.25,h*.88,d+.25);
    add(glass,x,h/2,z,w+.31,h*.75,d*.72);add(concrete,x,h+.3,z,w*.65,.6,d*.75);
    add(steel,x,h+1.65,z,.25,2.6,.25);add(amber,x,h+3,z,.32,.16,.32);
    for(let k=1;k<Math.floor(h/2);k++){
      add(k%4===0?amber:light,x-side*(w/2+.18),k*1.7,z,.055,.20,d*.65);
      add(steel,x,k*1.7+.3,z,w+.38,.09,d+.38);
    }
    if(i%3===0){add(light,x-side*(w/2+.2),h*.55,z,.05,1.3,1.7);add(steel,x,h*.55-1,z,w+.8,.25,d+.8)}
  }
  for(let z=-95;z<-20;z+=25){add(steel,0,7,z,16,.55,1.1);for(const x of [-6.6,6.6])add(steel,x,3.5,z,.4,7,.4);add(light,0,6.65,z,13,.08,.14)}
  const carrier=new THREE.Group();const hull=new THREE.Mesh(cube,steel);hull.scale.set(13,2.6,7);carrier.add(hull);for(const x of [-5,5]){const engine=new THREE.Mesh(cylinder,glass);engine.position.set(x,-1,0);engine.scale.set(2.5,2,2.5);carrier.add(engine)}
  carrier.position.set(0,19,-100);scene.add(carrier);
  const dummy=new THREE.Object3D();const batches:[THREE.InstancedMesh,{x:number;y:number;z:number;w:number;h:number;d:number}[]][]=[];
  for(const [m,items] of groups){const mesh=new THREE.InstancedMesh(cube,m,items.length);mesh.frustumCulled=false;scene.add(mesh);batches.push([mesh,items])}
  function update(time:number){for(const [mesh,items] of batches){items.forEach((v,i)=>{const z=((v.z+time*2.2+125)%145+145)%145-125;dummy.position.set(v.x,v.y,z);dummy.scale.set(v.w,v.h,v.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)});mesh.instanceMatrix.needsUpdate=true}tex.offset.y=time*.09;carrier.position.x=Math.sin(time*.13)*3}
  update(0);return {update,kind:'Fallen City'};
}
