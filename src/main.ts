import * as THREE from 'three';
import {Ascension,stageNames,type Pilot,type Save,type LegacySave,type Threat} from './ascension';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {rewardLabels,category} from './progression';
import {stageHeight,regions,regionForLevel} from './campaign';
import {pilotModel} from './pilot-model';
import {createWawel} from './wawel';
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
const cube=new THREE.BoxGeometry(1,1,1),sphere=new THREE.IcosahedronGeometry(.5,1);const city=createWawel(scene);
const loader=new GLTFLoader();
const urls=import.meta.glob('../assets/models/{kai,nova,kai-armor,nova-armor,kai-exo,nova-exo,kai-mech,nova-mech,scout-drone,heavy-drone,missile,choice-capsule}.glb',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
const assets=new Map<string,Awaited<ReturnType<GLTFLoader['loadAsync']>>>();
const el=(id:string)=>document.getElementById(id)!;
const dummy=new THREE.Object3D();
const projection=new THREE.Vector3();
const bounds=new THREE.Vector3();
let selected:Pilot='kai';
let saved:Save|LegacySave|undefined;
try{const raw=localStorage.getItem('enime-mech-v1');if(raw){const data=JSON.parse(raw);if((data.version===1||data.version===2)&&data.level>=1&&data.lives>=0&&data.lives<=3)saved=data}}catch{}
if(saved)selected=saved.pilot;
let battle=new Ascension(selected,12345,'HARD',saved),playing=false,paused=false,invulnerable=false,showDiagnostics=false,targetX=0,targetY=0,drag=false,lastX=0,lastY=0,previewAngle=0;
let player:THREE.Object3D|undefined,mixer:THREE.AnimationMixer|undefined,currentModel='',action:THREE.AnimationAction|undefined;
let loaded=false;let intro=0;
const keys=new Set<string>();
const batched=new Map<string,{mesh:THREE.InstancedMesh;matrix:THREE.Matrix4}[]>();
function buildBatch(name:string,capacity:number){
  const asset=assets.get(name);if(!asset)return;
  asset.scene.updateMatrixWorld(true);
  const list:{mesh:THREE.InstancedMesh;matrix:THREE.Matrix4}[]=[];
  asset.scene.traverse(o=>{if(o instanceof THREE.Mesh){const m=new THREE.InstancedMesh(o.geometry,o.material,capacity);m.count=0;m.frustumCulled=false;scene.add(m);list.push({mesh:m,matrix:o.matrixWorld.clone()})}});
  batched.set(name,list);
}
function drawBatch(name:string,items:{x:number;y:number;z:number;scale:number;angle?:number}[]){
  for(const entry of batched.get(name)??[]){entry.mesh.count=items.length;items.forEach((v,i)=>{dummy.position.set(v.x,v.y,v.z);dummy.scale.setScalar(v.scale);dummy.rotation.set(0,v.angle??0,0);dummy.updateMatrix();entry.mesh.setMatrixAt(i,new THREE.Matrix4().multiplyMatrices(dummy.matrix,entry.matrix))});entry.mesh.instanceMatrix.needsUpdate=true}
}
const rewardIcons=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.35),new THREE.MeshBasicMaterial({color:0xffffff}),32);rewardIcons.count=0;rewardIcons.frustumCulled=false;scene.add(rewardIcons);const glowMaterial=new THREE.MeshBasicMaterial({color:0x5ff6ff});
const distant=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.5,0),new THREE.MeshStandardMaterial({color:0x9caab5,metalness:.5,roughness:.5}),420);distant.count=0;distant.frustumCulled=false;scene.add(distant);const distantGlow=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0xff6937}),420);distantGlow.count=0;distantGlow.frustumCulled=false;scene.add(distantGlow);const boltMesh=new THREE.InstancedMesh(cube,glowMaterial,512);boltMesh.count=0;boltMesh.frustumCulled=false;scene.add(boltMesh);
const orbMesh=new THREE.InstancedMesh(sphere,new THREE.MeshBasicMaterial({color:0x54f0dd}),512);orbMesh.count=0;orbMesh.frustumCulled=false;scene.add(orbMesh);
const fireballs=new THREE.InstancedMesh(sphere,new THREE.MeshBasicMaterial({color:0xff9a34}),256);fireballs.count=0;fireballs.frustumCulled=false;scene.add(fireballs);const sparks=new THREE.InstancedMesh(cube,new THREE.MeshBasicMaterial({color:0xff9a4a}),1024);sparks.count=0;sparks.frustumCulled=false;scene.add(sparks);
const labels=new Map<number,{sprite:THREE.Sprite;canvas:HTMLCanvasElement;hp:number}>();
function label(id:number,x:number,y:number,z:number,hp:number,max:number,title:string){
  let v=labels.get(id);if(!v){const canvas=document.createElement('canvas');canvas.width=256;canvas.height=96;const texture=new THREE.CanvasTexture(canvas);const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthTest:false}));sprite.scale.set(1.7,.64,1);scene.add(sprite);v={sprite,canvas,hp:-1};labels.set(id,v)}
  v.sprite.position.set(x,y,z);if(v.hp!==hp){v.hp=hp;const c=v.canvas.getContext('2d')!;c.clearRect(0,0,256,96);c.fillStyle='#102536d9';c.fillRect(12,5,232,86);c.textAlign='center';c.fillStyle='#fff';c.font='bold 24px sans-serif';c.fillText(title,128,30);c.font='bold 36px sans-serif';c.fillText(String(Math.ceil(hp)),128,68);c.fillStyle='#5cece7';c.fillRect(20,79,216*Math.max(0,hp/max),6);v.sprite.material.map!.needsUpdate=true}
}
function setPlayer(name:string,clip:string){
  if(currentModel===name&&player)return;
  const asset=assets.get(name);if(!asset)return;
  if(player)scene.remove(player);mixer?.stopAllAction();player=clone(asset.scene);scene.add(player);mixer=new THREE.AnimationMixer(player);const animation=asset.animations.find(a=>a.name===clip)??asset.animations[0];if(animation){action=mixer.clipAction(animation);action.play()}currentModel=name;
}
function persist(){localStorage.setItem('enime-mech-v1',JSON.stringify(battle.persistent()))}
function begin(resume:boolean){battle=resume&&saved?new Ascension(saved.pilot,12345,'HARD',saved):new Ascension(selected);playing=true;paused=false;intro=resume?0:4;el("skip-intro").hidden=resume;targetX=0;targetY=0;currentModel='';el('selection').hidden=true;persist()}
el('kai').addEventListener('click',()=>{selected='kai';currentModel='';el('kai').classList.add('selected');el('nova').classList.remove('selected')});
el('nova').addEventListener('click',()=>{selected='nova';currentModel='';el('nova').classList.add('selected');el('kai').classList.remove('selected')});
el('start').addEventListener('click',()=>begin(false));el('continue').addEventListener('click',()=>begin(true));el('continue').hidden=!saved;
el('retry').addEventListener('click',()=>{if(battle.retry()){targetX=0;targetY=0;persist()}else{playing=false;el('selection').hidden=false;el('defeat').hidden=true}});
el('next').addEventListener('click',()=>{if(battle.next()){targetX=0;targetY=0;persist()}});
el('skip-intro').addEventListener('click',()=>{intro=0;el('skip-intro').hidden=true});el('map').addEventListener('click',()=>{el('campaign-map').hidden=false;paused=true;el('route').textContent=regions.map((r,i)=>(r===regionForLevel(battle.level)?'● ':'○ ')+r).join('\n')});el('close-map').addEventListener('click',()=>{el('campaign-map').hidden=true;paused=false});el('pause').addEventListener('click',()=>{paused=!paused;el('pause').textContent=paused?'▶':'Ⅱ'});
window.addEventListener('keydown',e=>{keys.add(e.key.toLowerCase());if(import.meta.env.DEV){if(e.key==='F3'){e.preventDefault();showDiagnostics=!showDiagnostics}if(e.key==='F4'){e.preventDefault();battle.evolve(battle.stage+1)}if(e.key==='F6'){e.preventDefault();battle.spawnThreat('heavy')}if(e.key==='F7'){e.preventDefault();battle.spawnThreat('missile')}if(e.key==='F9'){e.preventDefault();invulnerable=!invulnerable}}});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
game.addEventListener('pointerdown',e=>{if((e.target as HTMLElement).closest('button'))return;drag=true;lastX=e.clientX;lastY=e.clientY;game.setPointerCapture(e.pointerId)});
game.addEventListener('pointermove',e=>{if(drag){if(playing){targetX+=(e.clientX-lastX)*.022;targetY-=(e.clientY-lastY)*.025}else previewAngle+=(e.clientX-lastX)*.02;lastX=e.clientX;lastY=e.clientY}});
game.addEventListener('pointerup',()=>drag=false);game.addEventListener('pointercancel',()=>drag=false);
function resize(){camera.aspect=game.clientWidth/game.clientHeight;camera.updateProjectionMatrix();renderer.setSize(game.clientWidth,game.clientHeight)}
new ResizeObserver(resize).observe(game);resize();
function visible(t:Threat){projection.set(t.x,t.y,t.z).project(camera);bounds.set(t.x+.35,t.y,t.z).project(camera);return projection.z<1&&projection.z>-1&&Math.abs(projection.x)<.92&&Math.abs(projection.y)<.9&&Math.abs(bounds.x-projection.x)*game.clientWidth/2>5}
const frameTimes:number[]=[];let previous=performance.now(),accumulator=0,lastLost=false;
function render(time:number){
  const raw=(time-previous)/1000,dt=Math.min(.15,raw);previous=time;frameTimes.push(raw*1000);if(frameTimes.length>240)frameTimes.shift();
  if(!loaded)return;
  if(playing&&intro>0){intro=Math.max(0,intro-dt);const k=1-intro/4;camera.position.set(-80*(1-k),85*(1-k)+16,45*(1-k)+13);camera.lookAt(-48*(1-k),8*(1-k),-95*(1-k)-8*k);renderer.render(scene,camera);if(!intro)el("skip-intro").hidden=true;return;}
  if(!playing){
    setPlayer(selected,'Idle');if(player){player.position.set(0,0,1.3);player.scale.setScalar(2.4);player.rotation.y=previewAngle+time*.00025;mixer?.update(dt)}
    camera.position.set(0,3.8,8.5);camera.lookAt(0,1.8,0);renderer.render(scene,camera);return;
  }
  if(keys.has('a')||keys.has('arrowleft'))targetX-=dt*7;if(keys.has('d')||keys.has('arrowright'))targetX+=dt*7;if(keys.has('arrowup'))targetY+=dt*5;if(keys.has('arrowdown'))targetY-=dt*5;
  targetX=Math.max(-3.7,Math.min(3.7,targetX));targetY=Math.max(0,Math.min(5,targetY));
  const size=battle.physicalHeight/1.7;
  const cameraScale=Math.max(1,.48/camera.aspect);
  camera.far=Math.max(300,size*90);camera.fov=Math.min(68,54+Math.log2(size)*2);camera.updateProjectionMatrix();camera.position.set(battle.x*.6,10*cameraScale+battle.y+size*.7,10*cameraScale+size*1.7);camera.lookAt(battle.x*.6,battle.y,-8);camera.updateMatrixWorld();
  accumulator+=dt;while(accumulator>=1/60){if(!paused){if(invulnerable)battle.hp=battle.maxHp;battle.step(1/60,targetX,targetY,visible,(x,y,z,r)=>city.blocked(battle.time,x,y,z,r))}accumulator-=1/60}
  setPlayer(pilotModel(battle.pilot,battle.stage),'Shoot');
  let occupancy=0;if(player){player.position.set(battle.x,battle.y,2.5);player.rotation.y=Math.PI;player.scale.setScalar(size);mixer?.update(paused?0:dt);player.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(player);for(let attempt=0;attempt<5;attempt++){let low=1,high=-1;for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const p=new THREE.Vector3(x,y,z).project(camera);low=Math.min(low,p.y);high=Math.max(high,p.y)}occupancy=(high-low)/2;if(occupancy<=.20&&occupancy>=.12)break;const factor=occupancy>.20?1.18:.88;camera.position.y=battle.y+(camera.position.y-battle.y)*factor;camera.position.z*=factor;camera.lookAt(battle.x*.6,battle.y,-8);camera.updateMatrixWorld()}}
  city.update(battle.time);
  for(const kind of ['scout','heavy','missile'] as const)drawBatch(kind==='scout'?'scout-drone':kind==='heavy'?'heavy-drone':'missile',battle.threats.filter(t=>t.kind===kind&&(kind!=="scout"||t.z>-13)).map(t=>({x:t.x,y:t.y+.06*Math.sin(time*.006+t.id),z:t.z,scale:kind==='scout'?.72:kind==='missile'?1.5:1.55,angle:Math.atan2(t.vx,t.vz)})));
  const far=battle.threats.filter(t=>t.kind==="scout"&&t.z<=-13);distant.count=distantGlow.count=far.length;far.forEach((t,i)=>{dummy.position.set(t.x,t.y,t.z);dummy.rotation.set(0,0,0);dummy.scale.set(1.05,.26,.55);dummy.updateMatrix();distant.setMatrixAt(i,dummy.matrix);dummy.position.z+=.24;dummy.scale.set(.36,.09,.08);dummy.updateMatrix();distantGlow.setMatrixAt(i,dummy.matrix)});distant.instanceMatrix.needsUpdate=true;distantGlow.instanceMatrix.needsUpdate=true;
  drawBatch('choice-capsule',battle.barriers.filter(t=>!t.unlocked).map(t=>({x:t.x,y:0,z:t.z,scale:1})));
  rewardIcons.count=battle.barriers.length;battle.barriers.forEach((t,i)=>{dummy.position.set(t.x,1.2,t.z);dummy.scale.setScalar(t.unlocked?1.3:1);dummy.rotation.set(time*.001,time*.002,0);dummy.updateMatrix();rewardIcons.setMatrixAt(i,dummy.matrix);rewardIcons.setColorAt(i,new THREE.Color(({weapon:0xff9b32,defense:0x42afff,evolution:0x58f08c,technology:0xb96cff})[category(t.reward)]))});rewardIcons.instanceMatrix.needsUpdate=true;if(rewardIcons.instanceColor)rewardIcons.instanceColor.needsUpdate=true;const active=new Set<number>();for(const t of battle.barriers){active.add(t.id);label(t.id,t.x,2.4,t.z,t.unlocked?0:t.hp,t.max,rewardLabels[t.reward])}for(const t of battle.threats)if(t.kind!=='scout'){active.add(t.id);label(t.id,t.x,t.y+1,t.z,t.hp,t.max,t.kind==='missile'?'RAKIETA':'TYTAN')}
  for(const [id,v] of labels)if(!active.has(id)){scene.remove(v.sprite);v.sprite.material.map?.dispose();v.sprite.material.dispose();labels.delete(id)}
  boltMesh.count=battle.bolts.length;battle.bolts.forEach((b,i)=>{dummy.position.set(b.x,b.y,b.z);dummy.rotation.set(0,0,0);dummy.scale.set(.075,.075,.65);dummy.updateMatrix();boltMesh.setMatrixAt(i,dummy.matrix)});boltMesh.instanceMatrix.needsUpdate=true;
  orbMesh.count=Math.min(512,battle.orbs.length);battle.orbs.slice(0,512).forEach((o,i)=>{dummy.position.set(o.x,o.y,o.z);dummy.scale.setScalar(.23);dummy.updateMatrix();orbMesh.setMatrixAt(i,dummy.matrix)});orbMesh.instanceMatrix.needsUpdate=true;
  const explosions=battle.bursts.filter(b=>b.size);fireballs.count=Math.min(256,explosions.length);explosions.slice(0,256).forEach((b,i)=>{dummy.position.set(b.x,b.y,b.z);dummy.scale.setScalar((b.size??1)*Math.sin(Math.PI*Math.min(.99,b.age/.65)));dummy.updateMatrix();fireballs.setMatrixAt(i,dummy.matrix)});fireballs.instanceMatrix.needsUpdate=true;sparks.count=Math.min(1024,battle.bursts.length*5);for(let i=0;i<sparks.count;i++){const b=battle.bursts[Math.floor(i/5)],a=i*2.4;dummy.position.set(b.x+Math.sin(a)*b.age*3,b.y+b.age,b.z+Math.cos(a)*b.age*3);dummy.scale.setScalar(.12*Math.max(.05,1-b.age/.65));dummy.updateMatrix();sparks.setMatrixAt(i,dummy.matrix)}sparks.instanceMatrix.needsUpdate=true;
  el('level').textContent='SEKTOR '+battle.level+' · '+regionForLevel(battle.level);el('stage').textContent=stageNames[Math.min(9,battle.stage-1)];el('energy').textContent=battle.progression.weaponType+' · '+battle.progression.projectileCount+'×';el('upgrades').textContent='DMG '+battle.damage.toFixed(1)+' · '+battle.progression.fireRate.toFixed(2)+'/s · OSŁONA '+Math.ceil(battle.shield);el('hp').style.width=100*battle.hp/battle.maxHp+'%';el('hearts').textContent='♥'.repeat(battle.lives)+'♡'.repeat(3-battle.lives);el('progress').style.width=Math.min(100,battle.time/battle.config.length*100)+'%';el('notice').hidden=battle.transform<=0;el('notice').textContent=battle.rewardNotice?rewardLabels[battle.rewardNotice as keyof typeof rewardLabels]:'EWOLUCJA • '+stageNames[Math.min(9,battle.stage-1)];el('defeat').hidden=!battle.ended;el('retry').textContent=battle.lives?'Ponów sektor':'Nowa kampania';el('complete').hidden=!battle.completed;
  if(battle.ended&&!lastLost){persist();lastLost=true}else if(!battle.ended)lastLost=false;
  renderer.render(scene,camera);
  const sorted=[...frameTimes].sort((a,b)=>a-b),p=(n:number)=>sorted[Math.min(sorted.length-1,Math.floor(sorted.length*n))];
  const metrics={time:battle.time,stage:battle.stage,physicalHeight:battle.physicalHeight,occupancy,weapon:battle.progression.weaponType,shots:battle.progression.projectileCount,pilot:battle.pilot,model:currentModel,city:city.kind,impacts:battle.resolutions.PLAYER_IMPACT,missed:battle.resolutions.MISSED_ATTACK,level:battle.level,lives:battle.lives,hp:battle.hp,enemies:battle.threats.length,missiles:battle.threats.filter(t=>t.kind==='missile').length,models:assets.size,clip:action?.getClip().name,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,p50:p(.5),p95:p(.95),p99:p(.99),webgl:renderer.getContext().getParameter(renderer.getContext().RENDERER)};
  if(import.meta.env.DEV){Object.assign(window,{enime:metrics});el('diagnostics').hidden=!showDiagnostics;el('diagnostics').textContent=JSON.stringify(metrics,null,2)}
}
Promise.all(Object.entries(urls).map(async([path,url])=>{assets.set(path.split('/').pop()!.replace('.glb',''),await loader.loadAsync(url))})).then(()=>{for(const name of ['scout-drone','heavy-drone','missile','choice-capsule'])buildBatch(name,420);loaded=true;el('start').removeAttribute('disabled');el('loading').hidden=true}).catch(e=>{el('loading').textContent=String(e);console.error(e)});
renderer.setAnimationLoop(render);






