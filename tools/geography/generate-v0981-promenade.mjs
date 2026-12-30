import fs from 'node:fs';
import { Route, footprint, blocked } from '../../src/navigation.ts';
import { RouteValidator } from '../../src/world/route-validator.ts';
import { WorldSpace } from '../../src/world/world-space.ts';
import { gridToLocal, localToGrid, baselinePlayableGroundHeight } from '../../src/world/terrain-height.ts';
import base from '../../assets/world/krakow/wawel-playable-v098.json' with {type:'json'};
import pois from '../../assets/world/krakow/wawel-poi.json' with {type:'json'};
import terrain from '../../assets/world/krakow/wawel-terrain.json' with {type:'json'};
const origin={x:-80.32,z:-54.55};
const old=new Route(base.points.map(([x,z])=>({x:x-origin.x,z:z-origin.z})));
const end=228, width=4.65, extension=24;
const samples=(length)=>Array.from({length:Math.ceil(length/1.5)+1},(_,i)=>old.at(Math.min(length,i*1.5)));
const points=samples(end), route=new Route(points);
const road=samples(end+extension);
const profile=road.map((p,i)=>{let value=0,count=0;for(let j=Math.max(0,i-3);j<=Math.min(road.length-1,i+3);j++){value+=baselinePlayableGroundHeight(road[j].x+origin.x,road[j].z+origin.z);count++;}return {...p,y:value/count};});
function closest(p){let best,dist=Infinity;for(let i=1;i<profile.length;i++){const a=profile[i-1],b=profile[i],dx=b.x-a.x,dz=b.z-a.z;const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz)));const d=Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz);if(d<dist){dist=d;best=a.y+(b.y-a.y)*t;}}return {dist,y:best};}
const values=base.terrainValues.map((height,i)=>{if(terrain.water[i])return height;const p=gridToLocal(terrain.west+(i%terrain.width)*terrain.stepX,terrain.north-Math.floor(i/terrain.width)*terrain.stepY);const q=closest({x:p.x-origin.x,z:p.z-origin.z});const blend=Math.max(0,Math.min(1,(11-q.dist)/4));return +(height+(q.y-height)*blend).toFixed(3);});
const ground=(x,z)=>{const q=closest({x,z});return q.dist<=7?q.y:baselinePlayableGroundHeight(x+origin.x,z+origin.z);};
const buildingFootprints=base.buildings.map(b=>footprint(b.points.map(([x,z])=>({x:x-origin.x,z:z-origin.z})),b.height));
const wallFootprints=base.walls.map(w=>footprint(w.points,w.height));
const obstacles=[...buildingFootprints,...wallFootprints];
const water=p=>{const g=localToGrid(p.x+origin.x,p.z+origin.z),ix=Math.round((g.e-terrain.west)/terrain.stepX),iy=Math.round((terrain.north-g.n)/terrain.stepY);return !!terrain.water[iy*terrain.width+ix];};
const dragon=route.world(218,6.6,0);
const props=[];
function add(kind,p,d,angle,scaleX=1,scaleY=1,scaleZ=1){if(water(p)||blocked(p,0.6,0,obstacles)||(kind!=='wisla-post'&&kind!=='wisla-balustrade-240'&&Math.hypot(p.x-dragon.x,p.z-dragon.z)<12))return;props.push({kind,x:p.x,z:p.z,y:ground(p.x,p.z)+0.02,distance:d,angle,scaleX,scaleY,scaleZ});}
for(let d=8;d<end-55;d+=14){const angle=Math.PI/2-route.frame(d).angle;add('lamp',route.world(d,5.7,0),d,angle);if(d%28<14){add('bench',route.world(d+2,-5.7,0),d+2,Math.PI/2-route.frame(d+2).angle);add('bin',route.world(d+4,-5.7,0),d+4,angle);}else{add('bench',route.world(d+2,5.7,0),d+2,Math.PI/2-route.frame(d+2).angle+Math.PI);}}
let last;for(let d=4;d<end-10;d+=2.83){const p=route.world(d,-5.25,0);if(water(p)||blocked(p,.35,0,obstacles)){last=undefined;continue;}add('wisla-post',p,d,0);if(last){let dx=p.x-last.x,dz=p.z-last.z,len=Math.hypot(dx,dz);const q={x:(p.x+last.x)/2,z:(p.z+last.z)/2};add('wisla-balustrade-240',q,d,Math.atan2(-dz,dx),(len-0.54)/2.4);}last=p;}
for(const tree of pois.filter(p=>p.kind==='tree')){
 const p={x:tree.x-origin.x,z:tree.z-origin.z};let d=0,gap=Infinity;
 for(let t=0;t<end;t+=3){const q=route.at(t),g=Math.hypot(p.x-q.x,p.z-q.z);if(g<gap){gap=g;d=t;}}
 if(gap<8 || gap>24 || d>170 || props.some(q=>q.kind==='linden'&&Math.hypot(q.x-p.x,q.z-p.z)<4)) continue;
 const scale=.8+Math.abs(Math.sin(p.x*3.1+p.z))*.35;add('linden',p,d,p.x*.2,scale,scale,scale);
}
// Clearance for the final encounter and all pilot lanes is checked independently of art.
const world=new WorldSpace(route,ground,obstacles,width,.28);
const issues=new RouteValidator().inspect(points,(d,prev)=>world.sweepFootprints(world.at(prev,0,.9),world.at(d,0,.9),.45)!==Infinity);
for(let d=0;d<=route.length;d+=.5)for(const lane of [-3.7,0,3.7]){const p=world.at(d,lane,.8);if(world.solid(p,.45)||water(p))throw Error(`blocked ${d} ${lane}`);}
if(issues.some(i=>i.kind!=='TURN_REVIEW'))throw Error(JSON.stringify(issues));
const record={...base,sourceVariant:'wawel-playable-v098.json',roadHalfWidth:width,routeEndOriginalDistance:end,length:route.length,points:points.map(p=>[p.x+origin.x,p.z+origin.z]),promenadeProfile:profile,terrainValues:values,props,dragon,validation:issues,roadRise:.28};
fs.writeFileSync('assets/world/krakow/wawel-playable-v0981.json',JSON.stringify(record));console.log({length:route.length,props:props.length,issues,dragon});
