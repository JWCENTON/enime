import {DroneGrid} from './drone-grid.ts';
import {steer,sweptContact,type SteeringThreat,type Resolution} from './steering.ts';
import {levelConfig,type Difficulty} from './battle.ts';
export type Pilot='kai'|'nova';
export type ThreatKind='scout'|'heavy'|'missile';
export interface Threat extends SteeringThreat{id:number;hp:number;max:number}
export interface Barrier{id:number;x:number;z:number;hp:number;max:number}
export interface Bolt{x:number;y:number;z:number;power:number}
export interface Energy{x:number;y:number;z:number;value:number}
export interface Save{version:1;pilot:Pilot;level:number;lives:number;stage:number;energy:number;damage:number;lost:boolean;seed:number}
export const scoutHealth=(level:number)=>level===1?10:level===2?15:level===3?20:Math.min(1e12,20+6*(level-3)**1.25);
export const stageNames=['Pilot','Pancerz bojowy','Egzoszkielet','Lekki mech','Ciężki mech','Jet mech','Hover mech','Flying mech','Sky titan','Orbital mech'];
export class Ascension {
  pilot:Pilot;level=1;lives=3;stage=1;energy=0;damage=10;hp=100;maxHp=100;time=0;totalTime=0;kills=0;x=0;y=0;ended=false;completed=false;transform=0;
  threats:Threat[]=[];barriers:Barrier[]=[];bolts:Bolt[]=[];orbs:Energy[]=[];bursts:{x:number;y:number;z:number;age:number;size?:number;impact?:boolean}[]=[];resolutions:Record<Resolution,number>={SHOT_DOWN:0,PLAYER_IMPACT:0,MISSED_ATTACK:0,DISENGAGED:0,ENVIRONMENT_COLLISION:0};
  private grid=new DroneGrid<Threat>();entry!:Save;private nextId=0;private seed:number;private fire=0;private spawn=0;private missile=false;private heavy=false;private boss=false;
  difficulty:Difficulty;constructor(pilot:Pilot='kai',seed=12345,difficulty:Difficulty='HARD',saved?:Save){this.difficulty=difficulty;
    this.pilot=saved?.pilot??pilot;this.seed=saved?.seed??seed;if(saved){this.level=saved.level;this.lives=saved.lives;this.stage=saved.stage;this.energy=saved.energy;this.damage=saved.damage}
    this.startLevel();this.entry=this.save();this.ended=saved?.lost??false;if(this.ended)this.hp=0;
  }
  get flying(){return this.stage>=7}
  get config(){return levelConfig(this.level)}
  random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296}
  startLevel(){this.time=0;this.x=0;this.y=0;this.hp=this.maxHp=100+Math.min(300,this.stage-1)*15;this.ended=false;this.completed=false;this.threats=[];this.barriers=[];this.bolts=[];this.orbs=[];this.bursts=[];this.fire=0;this.spawn=0;this.missile=false;this.heavy=false;this.boss=false;
    for(let i=0;i<150;i++)this.spawnThreat('scout',-18-Math.floor(i/10)*1.4-this.random()*1.5,(i%10-4.5)*.85+(this.random()-.5)*.7,.8+this.random()*4.2);
    for(let i=0;i<7;i++)this.barriers.push({id:++this.nextId,x:i===0?0:i%2?2.7:-2.7,z:-7-i*8,hp:20+i*10,max:20+i*10});
  }
  spawnThreat(kind:ThreatKind,z=-40,x=(this.random()-.5)*8,y=1+this.random()*2){
    if(this.threats.length>=420)return;
    const hp=kind==='scout'?scoutHealth(this.level):(kind==='missile'?70:300)*this.config.health;
    this.threats.push({id:++this.nextId,kind,x,y,z:Math.min(-15,z),vx:-x*.025,vy:0,vz:0,hp,max:hp,age:0,readable:0,telegraph:0,state:"APPROACH",radius:kind==="scout"?.42:kind==="heavy"?.95:.65,target:{x:0,y:1,z:2.5}});
  }
  evolve(stage:number){if(stage<=this.stage)return;this.stage=stage;this.transform=2;this.maxHp=100+Math.min(300,stage-1)*15;this.hp=Math.min(this.maxHp,this.hp+25);this.damage+=5}
  save():Save{return {version:1,pilot:this.pilot,level:this.level,lives:this.lives,stage:this.stage,energy:this.energy,damage:this.damage,lost:this.ended,seed:this.seed}}
  persistent():Save{return {...this.entry,lives:this.lives,lost:this.ended}}
  retry(){if(!this.ended||!this.lives)return false;const e=this.entry;this.stage=e.stage;this.energy=e.energy;this.damage=e.damage;this.seed=e.seed;this.startLevel();return true}
  next(){if(!this.completed)return false;this.level++;this.startLevel();this.entry=this.save();return true}
  step(dt:number,targetX:number,targetY=0,visible?:(t:Threat)=>boolean,obstacle?:(x:number,y:number,z:number,radius:number)=>boolean){
    if(this.ended||this.completed)return;this.time+=dt;this.totalTime+=dt;this.transform=Math.max(0,this.transform-dt);
    const previousPlayer={x:this.x,y:this.y+1,z:2.5};
    this.x+=Math.max(-8*dt,Math.min(8*dt,Math.max(-3.7,Math.min(3.7,targetX))-this.x));
    this.y+=Math.max(-5*dt,Math.min(5*dt,(this.flying?Math.max(0,Math.min(5,targetY)):0)-this.y));
    if(obstacle?.(this.x,this.y+1,2.5,.45+Math.min(1.2,(this.stage-1)*.12)))this.x=previousPlayer.x;
    const cfg=this.config;const difficulty=this.difficulty==='NORMAL'?.78:this.difficulty==='NIGHTMARE'?1.25:1;
    this.spawn-=dt;if(this.spawn<=0){this.spawnThreat('scout');this.spawn=1/(cfg.throughput*difficulty)}
    if(this.time>=12&&!this.missile){this.spawnThreat('missile',-30,-2.5,1.4);this.missile=true}
    if(this.time>=22&&!this.heavy){this.spawnThreat('heavy',-25,0,1.5);this.heavy=true}
    if(cfg.boss&&this.time>=34&&!this.boss){this.spawnThreat('heavy',-36,0,2.2);this.boss=true}
    const player={x:this.x,y:this.y+1,z:2.5};
    const velocity={x:(player.x-previousPlayer.x)/dt,y:(player.y-previousPlayer.y)/dt,z:0};
    const previousThreats=new Map<number,{x:number;y:number;z:number}>();
    for(const t of this.threats){
      if(t.hp<=0||t.resolution)continue;
      previousThreats.set(t.id,{x:t.x,y:t.y,z:t.z});
      const readable=visible?visible(t):Math.abs(t.x)<5&&t.z>-30&&t.z<2.8;
      steer(t,dt,player,velocity,readable,cfg.speed*difficulty);
    }
    this.grid.separate(this.threats,dt);for(const t of this.threats)if(!t.resolution&&obstacle?.(t.x,t.y,t.z,t.radius)){t.resolution="ENVIRONMENT_COLLISION";this.bursts.push({x:t.x,y:t.y,z:t.z,age:0,size:.8})}this.grid.rebuild(this.threats);
    for(const b of this.barriers)b.z+=2.2*dt;
    this.fire-=dt;if(this.fire<=0){this.fire=1/(1.5+Math.min(5,this.stage-1)*.4);this.bolts.push({x:this.x,y:this.y+1,z:1.6,power:this.damage})}
    for(let i=this.bolts.length-1;i>=0;i--){
      const b=this.bolts[i],old=b.z;b.z-=30*dt;
      let hit:Threat|Barrier|undefined;
      const check=(v:Threat|Barrier,r:number)=>{if(v.hp>0&&Math.abs(v.x-b.x)<r&&(!('y'in v)||Math.abs(v.y-b.y)<r+.4)&&v.z>=b.z-.3&&v.z<=old+.3&&(!hit||v.z>hit.z))hit=v};
      for(const t of this.threats)check(t,t.kind==='scout'?.48:1);
      for(const t of this.barriers)check(t,.85);
      if(hit){const v=hit as Threat|Barrier;v.hp-=b.power;if("kind" in v&&v.kind==="scout"&&v.hp<=0){const neighbour=this.grid.nearby(v).filter(t=>t!==v&&t.kind==="scout"&&t.hp>0&&!t.resolution&&Math.hypot(t.x-v.x,t.y-v.y,t.z-v.z)<=1.5).sort((a,c)=>Math.hypot(a.x-v.x,a.y-v.y,a.z-v.z)-Math.hypot(c.x-v.x,c.y-v.y,c.z-v.z))[0];if(neighbour){neighbour.hp-=this.level===1?neighbour.hp:b.power*.5;this.bursts.push({x:neighbour.x,y:neighbour.y,z:neighbour.z,age:0,size:.55})}}this.bursts.push({x:v.x,y:'y'in v?v.y:1,z:v.z,age:0});this.bolts.splice(i,1)}else if(b.z<-36)this.bolts.splice(i,1);
    }
    for(const t of this.threats){
      if(t.hp<=0&&!t.resolution){t.resolution='SHOT_DOWN';t.state='DESTROYED';this.kills++;this.orbs.push({x:t.x,y:t.y,z:t.z,value:t.kind==='heavy'?12:1});this.bursts.push({x:t.x,y:t.y,z:t.z,age:0,size:t.kind==='scout'?.8:2});if(t.kind==='missile')for(const other of this.threats)if(other!==t&&!other.resolution&&Math.hypot(other.x-t.x,other.y-t.y,other.z-t.z)<3)other.hp-=35;}
      if(t.resolution)continue;
      const previous=previousThreats.get(t.id);
      const warned=t.readable>=1.5&&t.telegraph>0&&t.age-t.telegraph>=.9&&t.state==='INTERCEPT';
      const radius=.45+Math.min(1.2,(this.stage-1)*.12)+t.radius;
      if(previous&&previous.z<=player.z&&warned&&sweptContact(previous,t,previousPlayer,player,radius)){
        this.hp-=(t.kind==='missile'?35:t.kind==='heavy'?25:7)*cfg.damage*difficulty;
        t.state='EXPLODE';t.resolution='PLAYER_IMPACT';this.bursts.push({x:t.x,y:t.y,z:t.z,age:0,size:t.kind==='scout'?1:2.4,impact:true});
      }else if(t.z>player.z+.2){t.state='DISENGAGE';t.resolution='MISSED_ATTACK'}
    }
    for(const t of this.threats)if(t.resolution)this.resolutions[t.resolution]++;
    this.threats=this.threats.filter(t=>!t.resolution);
    for(const b of this.barriers)if(b.hp<=0)this.orbs.push({x:b.x,y:1,z:b.z,value:8});
    this.barriers=this.barriers.filter(b=>b.hp>0&&b.z<3);
    for(const o of this.orbs){const dx=this.x-o.x,dy=this.y+1-o.y,dz=2-o.z;const length=Math.hypot(dx,dy,dz);const step=Math.min(1,dt*10/Math.max(.01,length));o.x+=dx*step;o.y+=dy*step;o.z+=dz*step;if(length<.35){this.energy+=o.value;o.value=0}}
    this.orbs=this.orbs.filter(o=>o.value>0);while(this.energy>=this.stage*12){this.energy-=this.stage*12;this.evolve(this.stage+1)}
    this.bursts=this.bursts.filter(b=>(b.age+=dt)<.65);
    if(this.hp<=0){this.hp=0;this.ended=true;this.lives=Math.max(0,this.lives-1)}
    else if(this.time>=cfg.length)this.completed=true;
  }
}






