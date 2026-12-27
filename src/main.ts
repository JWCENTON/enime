import * as THREE from 'three';
import {Battle,formation,weapons,rewardName,type Difficulty,type Checkpoint,type Target} from './battle';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {ModelLibrary,AnimatedPool} from './models';
import './style.css';

const game=document.querySelector<HTMLElement>('#game')!;
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x56b8dc);
scene.fog=new THREE.Fog(0x56b8dc,43,105);
const camera=new THREE.PerspectiveCamera(54,1,.1,180);
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.02;
game.prepend(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xc9eaff,0x59645b,1.35));
const sun=new THREE.DirectionalLight(0xffe6bc,3.2);sun.position.set(-12,23,9);scene.add(sun);
const mat=(color:number)=>new THREE.MeshStandardMaterial({color,roughness:.66,flatShading:false});
const cube=new THREE.BoxGeometry(1,1,1);
const sphere=new THREE.IcosahedronGeometry(.5,1);
const cylinder=new THREE.CylinderGeometry(.5,.5,1,10); const rounded=new THREE.SphereGeometry(.5,12,8); const ring=new THREE.TorusGeometry(.5,.06,6,16);
function mesh(parent:THREE.Object3D,geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number){
  const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
}
const box=(p:THREE.Object3D,m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>mesh(p,cube,m,x,y,z,w,h,d);
const concrete=mat(0x9ea5a4),edge=mat(0x687d86),steel=mat(0x344c59),stripe=mat(0xe5bd59),white=mat(0xf0f0d7);
box(scene,concrete,0,-.52,-38,11.6,1,115);
const roadTextureCanvas=document.createElement('canvas');roadTextureCanvas.width=256;roadTextureCanvas.height=256;
const ctx=roadTextureCanvas.getContext('2d')!;ctx.fillStyle='#a5a8a4';ctx.fillRect(0,0,256,256);
let noise=7;
for(let i=0;i<10000;i++){noise=(Math.imul(noise,1664525)+1013904223)>>>0;ctx.fillStyle=i%2?'#ffffff20':'#26343b20';ctx.fillRect(noise%256,(noise>>>12)%256,1+i%3,1)}
ctx.strokeStyle='#777f80';ctx.lineWidth=2;ctx.strokeRect(0,0,256,256);ctx.beginPath();ctx.moveTo(23,0);ctx.lineTo(30,18);ctx.lineTo(25,29);ctx.stroke();
const roadTexture=new THREE.CanvasTexture(roadTextureCanvas);roadTexture.colorSpace=THREE.SRGBColorSpace;roadTexture.wrapS=roadTexture.wrapT=THREE.RepeatWrapping;roadTexture.repeat.set(3,28);roadTexture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
const road=new THREE.Mesh(new THREE.PlaneGeometry(11,115),new THREE.MeshStandardMaterial({map:roadTexture,roughness:.95}));road.rotation.x=-Math.PI/2;road.position.set(0,.01,-38);scene.add(road);
const marks:THREE.Mesh[]=[];
for(let z=-85;z<=15;z+=4){
  for(const x of [-1.9,1.9])marks.push(box(scene,white,x,.023,z,.075,.025,1.8));
  for(const x of [-5.65,5.65]){
    box(scene,edge,x,.22,z,.4,.44,3.98);box(scene,steel,x,.8,z,.08,.08,4);
    box(scene,steel,x,.61,z,.1,.76,.1);box(scene,concrete,x,.39,z,.55,.13,.55);
    marks.push(box(scene,stripe,x*.94,.04,z,.2,.04,.65));
    if(z%12===-1){box(scene,steel,x,1.65,z,.1,2.5,.1);box(scene,white,x*.94,2.9,z,.45,.12,.26)}
    if(z%16===-5)box(scene,edge,x,-2.5,z,1.4,4,1.9);
  }
}
const waterMaterial=new THREE.ShaderMaterial({uniforms:{time:{value:0}},vertexShader:`
varying vec3 world; uniform float time;
void main(){vec3 p=position;p.z+=sin(p.x*.7+time)*.12+cos(p.y*.35-time*.8)*.16;world=(modelMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}
`,fragmentShader:`
varying vec3 world;uniform float time;
void main(){vec2 p=world.xz;float a=sin(p.x*1.6+p.y*.55+time*1.8);float b=sin(p.y*2.7-p.x*.4-time*1.2);float c=sin(p.x*.22+p.y*.21);vec3 deep=vec3(.015,.26,.38);vec3 shallow=vec3(.025,.64,.65);vec3 color=mix(deep,shallow,.5+.28*c+.08*a);float glint=pow(max(0.,a*b),9.);color+=vec3(.45,.7,.65)*glint*.35;float foam=smoothstep(.94,.99,sin(p.x*.3+p.y*.8+time*.6)*sin(p.y*.19-time*.3));color+=foam*.22;gl_FragColor=vec4(color,1.);}
`});
const water=new THREE.Mesh(new THREE.PlaneGeometry(260,260,90,90),waterMaterial);water.rotation.x=-Math.PI/2;water.position.set(0,-2.1,-40);scene.add(water);
const sand=mat(0xdac095),green=mat(0x38865d),rock=mat(0x617b70),trunk=mat(0x765844),leaf=mat(0x22774d);
for(const [x,z,s] of [[-23,-38,10],[25,-59,13],[-47,-85,20]]){
  mesh(scene,sphere,sand,x,-2,z,s*2,4,s*1.5);mesh(scene,sphere,green,x,-.5,z,s*1.7,5,s);
  for(let i=0;i<7;i++){
    const px=x+Math.sin(i*9)*s*.62,pz=z+Math.cos(i*9)*s*.4;
    mesh(scene,sphere,rock,px,-.2,pz,2,1.7,1.6);
    mesh(scene,cylinder,trunk,px,1.7,pz,.19,3.6,.19);
    for(let j=0;j<5;j++){const a=j*Math.PI*2/5;const f=mesh(scene,sphere,leaf,px+Math.cos(a)*.75,3.4,pz+Math.sin(a)*.75,1.9,.25,.55);f.rotation.y=-a;}
  }
}
const cloud=mat(0xf0f8ff);for(let i=0;i<12;i++)mesh(scene,sphere,cloud,Math.sin(i*8)*42,15+i%3*2,-45-i*4,7,1.7,3);

const staticGroups=new Map<string,THREE.Mesh[]>();
for(const child of [...scene.children]){
  if(!(child instanceof THREE.Mesh)||marks.includes(child)||child===water||child===road)continue;
  const key=child.geometry.uuid+':'+(child.material as THREE.Material).uuid;
  const group=staticGroups.get(key)??[];group.push(child);staticGroups.set(key,group);
}
for(const group of staticGroups.values()){
  if(group.length<2)continue;
  const batch=new THREE.InstancedMesh(group[0].geometry,group[0].material,group.length);
  group.forEach((m,i)=>{m.updateMatrix();batch.setMatrixAt(i,m.matrix);scene.remove(m)});
  scene.add(batch);
}
interface Part {x:number;y:number;z:number;w:number;h:number;d:number;geo:THREE.BufferGeometry;color:number;limb?:number}
const part=(x:number,y:number,z:number,w:number,h:number,d:number,color:number,geo:THREE.BufferGeometry=cube,limb?:number):Part=>({x,y,z,w,h,d,color,geo,limb});
function soldierParts():Part[]{
  const blue=0x1675bc,navy=0x173649,black=0x202c32,flesh=0xd6aa82,olive=0x667466,metal=0x6a8292;
  const p=[
    part(0,.98,0,.53,.58,.35,blue,rounded),part(0,1.04,-.16,.46,.43,.16,navy,rounded),
    part(0,1.05,.23,.43,.48,.26,navy,rounded),part(0,1.08,.38,.32,.28,.08,olive),
    part(0,1.35,0,.19,.22,.21,flesh,rounded),part(0,1.49,0,.39,.39,.38,flesh,rounded),
    part(0,1.62,0,.53,.39,.51,blue,rounded),part(0,1.51,-.14,.49,.07,.37,metal,rounded),
    part(0,1.49,.18,.43,.07,.10,navy),part(0,.69,0,.49,.12,.34,black),
    part(.11,1.09,-.46,.17,.19,.67,black),part(.11,1.13,-.78,.09,.09,.38,metal),
    part(.11,1.22,-.43,.08,.08,.23,metal),part(.11,.96,-.43,.12,.19,.17,black),part(.11,1.09,-.06,.14,.12,.19,navy)
  ];
  for(const side of [-1,1]){
    p.push(part(side*.19,1.47,0,.09,.13,.11,flesh,rounded),part(side*.19,1.46,.04,.055,.22,.055,navy),
      part(side*.15,.49,0,.22,.36,.25,blue,rounded,side),part(side*.15,.25,0,.18,.28,.21,navy,rounded,side),
      part(side*.15,.32,-.11,.19,.16,.09,black,rounded,side),part(side*.15,.09,-.055,.23,.17,.34,black,cube,side),
      part(side*.31,1.18,0,.28,.25,.28,blue,rounded),part(side*.32,1.02,-.1,.19,.29,.21,blue,rounded),
      part(side*.26,.99,-.29,.17,.17,.32,blue,rounded),part(side*.15,1.08,-.43,.15,.15,.17,black,rounded),
      part(side*.16,.93,.38,.115,.22,.10,olive),part(side*.19,.73,.11,.13,.17,.12,navy),
      part(side*.13,1.12,-.24,.11,.24,.08,olive));
  }
  for(let i=0;i<5;i++)p.push(part(-.17+i*.085,.87,.40,.045,.12,.055,0xc0a363,cylinder));
  return p;
}
function zombieParts(type:number):Part[]{
  const cloth=[0x71423d,0x776b3e,0x495861,0x583a40][type],skin=[0x9d9b69,0xb7ac80,0x76937c,0xa57971][type];
  const brute=type===3,w=brute?1.38:1;
  const p=[part(0,.94,0,.51*w,.64,.36*w,cloth,rounded),part(0,1.20,.04,.39*w,.29,.32*w,skin,rounded),
    part(0,1.44,.04,.39,.45,.39,skin,rounded),part(0,1.36,.22,.19,.09,.065,0x402b2c,rounded),
    part(0,1.39,.25,.12,.035,.025,0xd9c8a9),part(-.09,1.49,.22,.085,.055,.05,0xf7a64e),part(.09,1.49,.22,.085,.055,.05,0xf7a64e),
    part(.12,.95,.18,.17,.28,.06,skin),part(-.1,1.64,.01,.27,.11,.29,0x41433b,rounded)];
  for(const side of [-1,1])p.push(part(side*.14,.49,0,.20,.34,.22,0x45484b,rounded,side),
    part(side*.14,.24,0,.17,.27,.19,0x45484b,rounded,side),part(side*.14,.08,.07,.20,.15,.29,0x30363c,cube,side),
    part(side*.32*w,1.13,.09,.26*w,.32,.34,skin,rounded),part(side*.40*w,.98,.28,.18*w,.21,.35,skin,rounded,-side),
    part(side*.43*w,.96,.46,.17*w,.15,.18,skin,rounded,-side));
  if(type===2)p.push(part(0,1.04,.18,.52,.42,.15,0x586776),part(-.31,1.23,0,.3,.28,.29,0x586776,sphere),part(.31,1.23,0,.3,.28,.29,0x586776,sphere));
  if(brute)for(const side of [-1,1])p.push(part(side*.19,1.08,.21,.36,.35,.23,skin,rounded),part(side*.42,1.22,.04,.35,.37,.38,skin,rounded),part(side*.16,.79,.19,.24,.22,.16,skin,rounded));
  return p;
}
const dummy=new THREE.Object3D();
class Batch{
  meshes:THREE.InstancedMesh[];
  constructor(public parts:Part[],capacity:number){
    this.meshes=parts.map(p=>{const m=new THREE.InstancedMesh(p.geo,mat(p.color),capacity);m.count=0;m.frustumCulled=false;scene.add(m);return m});
  }
  draw(items:{x:number;z:number;scale:number;phase:number}[],time:number){
    this.meshes.forEach((m,j)=>{const p=this.parts[j];m.count=items.length;
      items.forEach((e,i)=>{
        const swing=p.limb?Math.sin(time*10+e.phase)*p.limb:0;
        dummy.position.set(e.x+p.x*e.scale,(p.y+Math.abs(Math.sin(time*10+e.phase))*.045)*e.scale,e.z+(p.z+swing*.19)*e.scale);
        dummy.scale.set(p.w*e.scale,p.h*e.scale,p.d*e.scale);dummy.rotation.set(swing*.45,0,0);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);
      });m.instanceMatrix.needsUpdate=true;
    });
  }
}
const soldiers=new Batch(soldierParts(),36),zombies=Array.from({length:4},(_,i)=>new Batch(zombieParts(i),500));
const shadow=new THREE.InstancedMesh(new THREE.CircleGeometry(.5,12),new THREE.MeshBasicMaterial({color:0x263441,transparent:true,opacity:.27,depthWrite:false}),540);shadow.frustumCulled=false;scene.add(shadow);
const pulse=new THREE.InstancedMesh(cube,new THREE.MeshBasicMaterial({color:0x5ff2ff}),3000);pulse.frustumCulled=false;scene.add(pulse);
const sparkMat=new THREE.MeshBasicMaterial({color:0xffe083});const spark=new THREE.InstancedMesh(cube,sparkMat,1000);spark.frustumCulled=false;scene.add(spark);
const dividerMeshes:THREE.Mesh[]=[];const effects:{x:number;z:number;age:number;size:number}[]=[];
const targetViews=new Map<number,{root:THREE.Group;label:THREE.Sprite;canvas:HTMLCanvasElement;last:number}>();
function labelSprite(){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const label=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthTest:false}));label.scale.set(2,1,1);return {canvas,label};
}
const orange=mat(0xdd8f21),gold=mat(0xffc64f),gate=mat(0x127ad2),cyan=mat(0x52d5ef);
function makeTarget(t:Target){ const kind=t.kind;
  const root=new THREE.Group(),{canvas,label}=labelSprite();
  if(kind==='rescue'||kind==='weapon'){
    const glass=new THREE.MeshPhysicalMaterial({color:0x68dfff,transparent:true,opacity:.23,roughness:.12,metalness:.15,depthWrite:false});
    box(root,steel,0,.12,0,1.7,.24,1.5);
    mesh(root,cylinder,glass,0,1.13,0,1.65,2.05,1.65);
    mesh(root,cylinder,cyan,0,2.17,0,1.7,.1,1.7);mesh(root,cylinder,steel,0,2.25,0,1.45,.14,1.45);mesh(root,cylinder,cyan,0,.27,0,1.48,.08,1.48);for(const side of [-1,1]){box(root,steel,side*.77,1.18,0,.10,1.9,.13);box(root,gold,side*.77,.36,0,.14,.18,.16)}
    if(kind==='rescue'){
      for(const p of soldierParts())mesh(root,p.geo,mat(p.color),p.x,p.y+.2,p.z,p.w,p.h,p.d);
    }else{
      box(root,steel,0,1.15,0,.3,.28,1.05);box(root,gold,0,1.15,-.7,.13,.13,.5);box(root,steel,0,.94,.13,.16,.34,.2);box(root,orange,0,1.15,.66,.23,.25,.34);box(root,cyan,0,1.34,-.1,.15,.1,.38);box(root,steel,0,.93,-.2,.15,.26,.22);
    }
  }else{
    box(root,gate,0,.69,0,2.05,1.38,.26);
    for(const x of [-1,1])box(root,cyan,x,.71,0,.14,1.42,.4);
    box(root,cyan,0,1.35,0,2.1,.12,.35);
  }
  if(library.ready){const name=kind==="rescue"||kind==="weapon"?"rescue-capsule":kind==="recruit"?"recruitment-barrier":"military-container";const asset=library.create(name);if(asset){if(kind!=="rescue"&&kind!=="weapon")root.clear();root.add(asset.root)}}label.position.set(0,.85,.98);root.add(label);scene.add(root);return {root,label,canvas,last:-1}
}
const assetLoader=new GLTFLoader(); Object.assign(window,{loadEnimeAsset:async(url:string)=>{const asset=await assetLoader.loadAsync(url);return {scene:asset.scene,mixer:new THREE.AnimationMixer(asset.scene),clips:asset.animations}}});
const library=new ModelLibrary();const soldierPool=new AnimatedPool(library,scene,"soldier",36),enemyPool=new AnimatedPool(library,scene,"zombie",12),mutantPool=new AnimatedPool(library,scene,"heavy-mutant",4);void library.load().catch(console.error);
const mode=document.querySelector<HTMLSelectElement>('#difficulty')!;
let saved:Checkpoint|undefined;try{const raw=localStorage.getItem("enime-v2");if(raw){const data=JSON.parse(raw);if(data.version===1&&data.level>=1&&data.soldiers?.length)saved=data}}catch{};let battle=new Battle(saved?.difficulty??"HARD",12345,saved),target=0,drag=false,lastX=0;mode.value=battle.difficulty;
const keys=new Set<string>();window.addEventListener('keydown',e=>keys.add(e.key.toLowerCase()));window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
game.addEventListener('pointerdown',e=>{if((e.target as HTMLElement).closest('button,select'))return;drag=true;lastX=e.clientX;game.setPointerCapture(e.pointerId)});
game.addEventListener('pointermove',e=>{if(drag){target+=(e.clientX-lastX)*.025;lastX=e.clientX}});
game.addEventListener('pointerup',()=>drag=false);game.addEventListener('pointercancel',()=>drag=false);
const el=(id:string)=>document.getElementById(id)!;
function restart(){localStorage.removeItem("enime-v2");battle=new Battle(mode.value as Difficulty);target=0;el('end').hidden=true;for(const view of targetViews.values())scene.remove(view.root);targetViews.clear();effects.length=0}
document.querySelectorAll<HTMLButtonElement>('[data-reward]').forEach(button=>button.addEventListener('click',()=>{battle.chooseReward(Number(button.dataset.reward));localStorage.setItem('enime-v2',JSON.stringify(battle.save()));target=0;for(const v of targetViews.values())scene.remove(v.root);targetViews.clear()}));mode.addEventListener('change',restart);el('restart').addEventListener('click',()=>{if(battle.retry()){localStorage.setItem('enime-v2',JSON.stringify(battle.save()));target=0;for(const v of targetViews.values())scene.remove(v.root);targetViews.clear()}else restart()});el('fullscreen').addEventListener('click',()=>{if(document.fullscreenElement)void document.exitFullscreen();else void game.requestFullscreen?.()});
function resize(){
  camera.aspect=game.clientWidth/game.clientHeight;
  const distance=Math.max(1,.48/camera.aspect);
  camera.position.set(0,13*distance,12*distance);
  camera.lookAt(0,0,-8*distance);
  camera.updateProjectionMatrix();renderer.setSize(game.clientWidth,game.clientHeight);
}
window.addEventListener('resize',resize);new ResizeObserver(resize).observe(game);resize();
let savedLoss=false;let paused=false;el("pause").addEventListener("click",()=>{paused=!paused;el("pause").textContent=paused?"▶":"Ⅱ"});let previous=performance.now(),accumulator=0,fps=0,frames=0,measure=0;
function render(time:number){
  const dt=Math.min(.15,(time-previous)/1000);previous=time;accumulator+=dt;
  if(keys.has('a')||keys.has('arrowleft'))target-=dt*7;if(keys.has('d')||keys.has('arrowright'))target+=dt*7;target=Math.max(-3.7,Math.min(3.7,target));
  while(accumulator>=1/60){if(!paused)battle.step(1/60,target);for(const e of battle.effects)effects.push({x:e.x,z:e.z,age:0,size:e.size});battle.effects.length=0;accumulator-=1/60}
  while(dividerMeshes.length<battle.dividers.length)dividerMeshes.push(box(scene,steel,0,.35,0,.34,.7,5));dividerMeshes.forEach((m,i)=>{const d=battle.dividers[i];m.visible=!!d;if(d)m.position.set(d.x,.35,d.z)});waterMaterial.uniforms.time.value=time/1000;roadTexture.offset.y=battle.time*.09;
  for(const m of marks){m.position.z+=dt*3.4;if(m.position.z>15)m.position.z-=104}
  const squad=Array.from({length:battle.squad},(_,i)=>{const f=formation(battle.squad,i);return {x:battle.x+f.x,z:f.z,scale:1.04,phase:i*1.5}});
  const all=[...squad];const near=battle.enemies.filter(e=>e.type!==3&&e.type!==6&&e.z>-10).sort((a,b)=>b.z-a.z);const rigged=library.ready?enemyPool.update(near.map(e=>({id:e.id,x:e.x,z:e.z,scale:.9,state:e.attack>0?"Attack":"Run"})),dt):new Set<number>();const giants=library.ready?mutantPool.update(battle.enemies.filter(e=>e.type===3||e.type===6).map(e=>({id:e.id,x:e.x,z:e.z,scale:e.type===6?3.5:2.8,state:e.attack>0?"Attack":"Run"})),dt):new Set<number>();if(library.ready)soldierPool.update(squad.map((s,i)=>({...s,id:battle.soldiers[i].id,state:"Shoot"})),dt);soldiers.draw(library.ready?[]:squad,time/1000);
  for(let i=0;i<4;i++){const group=battle.enemies.filter(e=>(e.type>=3?3:e.type)===i).map(e=>({x:e.x,z:e.z,scale:e.type===3?2.8:e.type===6?3.5:e.type===2?1.12:.9,phase:e.id}));
    zombies[i].draw(group.filter(e=>!rigged.has(e.phase)&&!giants.has(e.phase)),time/1000);all.push(...group)}
  shadow.count=all.length;all.forEach((e,i)=>{dummy.position.set(e.x,.035,e.z);dummy.rotation.set(-Math.PI/2,0,0);dummy.scale.set(e.scale*.8,e.scale*.65,1);dummy.updateMatrix();shadow.setMatrixAt(i,dummy.matrix)});shadow.instanceMatrix.needsUpdate=true;
  pulse.count=battle.shots.length;battle.shots.forEach((s,i)=>{dummy.position.set(s.x,1.03,s.z);dummy.rotation.set(0,0,0);dummy.scale.set(.075,.075,1);dummy.updateMatrix();pulse.setMatrixAt(i,dummy.matrix)});pulse.instanceMatrix.needsUpdate=true;
  const active=new Set(battle.targets.map(t=>t.id));
  for(const [id,v] of targetViews)if(!active.has(id)){scene.remove(v.root);v.label.material.map?.dispose();v.label.material.dispose();targetViews.delete(id)}
  for(const t of battle.targets){let v=targetViews.get(t.id);if(!v){v=makeTarget(t);targetViews.set(t.id,v)}v.root.position.set(t.x,0,t.z);
    if(v.last!==t.hp){v.last=t.hp;const c=v.canvas.getContext('2d')!;c.clearRect(0,0,256,128);c.textAlign='center';c.font='bold 76px sans-serif';c.lineWidth=10;c.strokeStyle='#16313e';c.fillStyle='#ffffff';const label=String(Math.ceil(t.hp));c.strokeText(label,128,85);c.fillText(label,128,85);c.font='bold 22px sans-serif';c.strokeText(rewardName(t.kind,t.reward),128,24);c.fillText(rewardName(t.kind,t.reward),128,24);c.fillStyle='#122b3b';c.fillRect(36,105,184,10);c.fillStyle='#73f7d8';c.fillRect(36,105,184*Math.max(0,t.hp/t.max),10);v.label.material.map!.needsUpdate=true}
  }
  for(let i=effects.length-1;i>=0;i--){effects[i].age+=dt;if(effects[i].age>.35)effects.splice(i,1)}
  spark.count=Math.min(1000,effects.length*3);for(let i=0;i<spark.count;i++){const e=effects[Math.floor(i/3)],a=i*2.4;dummy.position.set(e.x+Math.sin(a)*e.age*3*e.size,.8+e.age*2,e.z+Math.cos(a)*e.age*3*e.size);dummy.scale.setScalar(.14*(1-e.age/.4));dummy.rotation.set(a,a,0);dummy.updateMatrix();spark.setMatrixAt(i,dummy.matrix)}spark.instanceMatrix.needsUpdate=true;
  el('progress').style.width=Math.min(100,battle.time/battle.config.length*100)+'%';el('distance').textContent='L'+battle.level+' · '+Math.floor(battle.time*4)+' m';el('reward').hidden=!battle.completed;el('reward-title').textContent=battle.victory?'Most odzyskany!':'Poziom '+battle.level+' ukończony';el('health').textContent=String(battle.squad);el('kills').textContent=String(battle.kills);el('defense').textContent=Math.ceil(battle.defense)+'%';el('weapon').textContent=weapons[battle.weapon];el('boss').hidden=!battle.boss;el('boss').textContent=battle.boss?'MUTANT '+Math.ceil(battle.boss.hp/battle.boss.max*100)+'%'+(battle.bossPhase?' • UNIK!':''):'';el('end').hidden=!battle.ended;el("hearts").textContent="♥".repeat(battle.lives)+"♡".repeat(3-battle.lives);el("restart").textContent=battle.lives?"Ponów poziom":"Nowa kampania";if(battle.ended&&!savedLoss){localStorage.setItem("enime-v2",JSON.stringify(battle.save()));savedLoss=true}else if(!battle.ended)savedLoss=false;
  camera.position.x=battle.x*.72;camera.lookAt(camera.position.x,0,-8*Math.max(1,.48/camera.aspect));camera.updateMatrixWorld();renderer.render(scene,camera);frames++;measure+=dt;if(measure>=1){fps=frames/measure;frames=0;measure=0}
  const bounds=squad.flatMap(s=>[-.32,.32].flatMap(dx=>[0,1.8].map(y=>new THREE.Vector3(s.x+dx,y,s.z+.2).project(camera).x)));
  Object.assign(window,{enime:{models:library.ready,clips:library.clips,lives:battle.lives,time:battle.time,level:battle.level,completed:battle.completed,rate:battle.upgrades.rate,squad:battle.squad,enemies:battle.enemies.length,shots:battle.shots.length,fps,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,minX:Math.min(...bounds),maxX:Math.max(...bounds),boss:!!battle.boss,weapon:battle.weapon,ended:battle.ended}});
}
renderer.setAnimationLoop(render);







