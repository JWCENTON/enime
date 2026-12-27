import {levelConfig,type Difficulty} from './battle';
export type Pilot='kai'|'nova';
export type ThreatKind='scout'|'heavy'|'missile';
export interface Threat{id:number;kind:ThreatKind;x:number;y:number;z:number;vx:number;vy:number;hp:number;max:number;age:number;readable:number;telegraph:number}
export interface Barrier{id:number;x:number;z:number;hp:number;max:number}
export interface Bolt{x:number;y:number;z:number;power:number}
export interface Energy{x:number;y:number;z:number;value:number}
export interface Save{version:1;pilot:Pilot;level:number;lives:number;stage:number;energy:number;damage:number;lost:boolean;seed:number}
export const stageNames=['Pilot','Pancerz bojowy','Egzoszkielet','Lekki mech','Ciężki mech','Jet mech','Hover mech','Flying mech','Sky titan','Orbital mech'];
export class Ascension {
  pilot:Pilot;level=1;lives=3;stage=1;energy=0;damage=10;hp=100;maxHp=100;time=0;totalTime=0;kills=0;x=0;y=0;ended=false;completed=false;transform=0;
  threats:Threat[]=[];barriers:Barrier[]=[];bolts:Bolt[]=[];orbs:Energy[]=[];bursts:{x:number;y:number;z:number;age:number}[]=[];
  entry!:Save;private nextId=0;private seed:number;private fire=0;private spawn=0;private missile=false;private heavy=false;private boss=false;
  difficulty:Difficulty;constructor(pilot:Pilot='kai',seed=12345,difficulty:Difficulty='HARD',saved?:Save){this.difficulty=difficulty;
    this.pilot=saved?.pilot??pilot;this.seed=saved?.seed??seed;if(saved){this.level=saved.level;this.lives=saved.lives;this.stage=saved.stage;this.energy=saved.energy;this.damage=saved.damage}
    this.startLevel();this.entry=this.save();this.ended=saved?.lost??false;if(this.ended)this.hp=0;
  }
  get flying(){return this.stage>=7}
  get config(){return levelConfig(this.level)}
  random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296}
  startLevel(){this.time=0;this.x=0;this.y=0;this.hp=this.maxHp=100+Math.min(300,this.stage-1)*15;this.ended=false;this.completed=false;this.threats=[];this.barriers=[];this.bolts=[];this.orbs=[];this.bursts=[];this.fire=0;this.spawn=0;this.missile=false;this.heavy=false;this.boss=false;
    for(let i=0;i<150;i++)this.spawnThreat('scout',-19-Math.floor(i/10)*1.3,(i%10-4.5)*.8,1+this.random()*2.2);
    for(let i=0;i<7;i++)this.barriers.push({id:++this.nextId,x:i===0?0:i%2?2.7:-2.7,z:-7-i*8,hp:20+i*10,max:20+i*10});
  }
  spawnThreat(kind:ThreatKind,z=-40,x=(this.random()-.5)*8,y=1+this.random()*2){
    if(this.threats.length>=420)return;
    const hp=(kind==='scout'?30:kind==='missile'?70:300)*this.config.health;
    this.threats.push({id:++this.nextId,kind,x,y,z:Math.min(-15,z),vx:-x*.025,vy:0,hp,max:hp,age:0,readable:0,telegraph:0});
  }
  evolve(stage:number){if(stage<=this.stage)return;this.stage=stage;this.transform=2;this.maxHp=100+Math.min(300,stage-1)*15;this.hp=Math.min(this.maxHp,this.hp+25);this.damage+=5}
  save():Save{return {version:1,pilot:this.pilot,level:this.level,lives:this.lives,stage:this.stage,energy:this.energy,damage:this.damage,lost:this.ended,seed:this.seed}}
  persistent():Save{return {...this.entry,lives:this.lives,lost:this.ended}}
  retry(){if(!this.ended||!this.lives)return false;const e=this.entry;this.stage=e.stage;this.energy=e.energy;this.damage=e.damage;this.seed=e.seed;this.startLevel();return true}
  next(){if(!this.completed)return false;this.level++;this.startLevel();this.entry=this.save();return true}
  step(dt:number,targetX:number,targetY=0,visible?:(t:Threat)=>boolean){
    if(this.ended||this.completed)return;this.time+=dt;this.totalTime+=dt;this.transform=Math.max(0,this.transform-dt);
    this.x+=Math.max(-8*dt,Math.min(8*dt,Math.max(-3.7,Math.min(3.7,targetX))-this.x));
    this.y+=Math.max(-5*dt,Math.min(5*dt,(this.flying?Math.max(0,Math.min(5,targetY)):0)-this.y));
    const cfg=this.config;const difficulty=this.difficulty==='NORMAL'?.78:this.difficulty==='NIGHTMARE'?1.25:1;
    this.spawn-=dt;if(this.spawn<=0){this.spawnThreat('scout');this.spawn=1/(cfg.throughput*difficulty)}
    if(this.time>=12&&!this.missile){this.spawnThreat('missile',-30,-2.5,1.4);this.missile=true}
    if(this.time>=22&&!this.heavy){this.spawnThreat('heavy',-25,0,1.5);this.heavy=true}
    if(cfg.boss&&this.time>=34&&!this.boss){this.spawnThreat('heavy',-36,0,2.2);this.boss=true}
    for(const t of this.threats){
      t.age+=dt;const readable=visible?visible(t):Math.abs(t.x)<5&&t.z>-30&&t.z<1;
      if(readable)t.readable+=dt;else t.readable=0;
      const speed=t.kind==='missile'?4.5:t.kind==='heavy'?.8:.75;const old=t.z;t.z+=Math.min(5,speed*cfg.speed*difficulty)*dt;
      t.x+=t.vx*dt;if(t.kind!=='missile'&&t.z>-7)t.x+=Math.max(-.45,Math.min(.45,this.x-t.x))*dt;
      t.y+=(Math.max(.7,this.y+1)-t.y)*dt*.12;
      if(t.z>-4&&t.telegraph===0)t.telegraph=t.age;
      const warned=t.readable>=1.5&&t.telegraph>0&&t.age-t.telegraph>=.75;
      if(old<1.6&&t.z>=1.6&&warned&&Math.abs(t.x-this.x)<(t.kind==='missile'?1.1:.65)&&Math.abs(t.y-(this.y+1))<1.2){
        this.hp-= (t.kind==='missile'?35:t.kind==='heavy'?25:7)*cfg.damage*difficulty;this.bursts.push({x:this.x,y:this.y+1,z:2,age:0});t.hp=0;
      }
    }
    for(const b of this.barriers)b.z+=2.2*dt;
    this.fire-=dt;if(this.fire<=0){this.fire=1/(1.5+Math.min(5,this.stage-1)*.4);this.bolts.push({x:this.x,y:this.y+1,z:1.6,power:this.damage})}
    for(let i=this.bolts.length-1;i>=0;i--){
      const b=this.bolts[i],old=b.z;b.z-=30*dt;
      let hit:Threat|Barrier|undefined;
      const check=(v:Threat|Barrier,r:number)=>{if(v.hp>0&&Math.abs(v.x-b.x)<r&&(!('y'in v)||Math.abs(v.y-b.y)<r+.4)&&v.z>=b.z-.3&&v.z<=old+.3&&(!hit||v.z>hit.z))hit=v};
      for(const t of this.threats)check(t,t.kind==='scout'?.48:1);
      for(const t of this.barriers)check(t,.85);
      if(hit){const v=hit as Threat|Barrier;v.hp-=b.power;this.bursts.push({x:v.x,y:'y'in v?v.y:1,z:v.z,age:0});this.bolts.splice(i,1)}else if(b.z<-36)this.bolts.splice(i,1);
    }
    for(const t of this.threats)if(t.hp<=0){this.kills++;this.orbs.push({x:t.x,y:t.y,z:t.z,value:t.kind==='heavy'?12:1});if(t.kind==='missile')for(const other of this.threats)if(other!==t&&Math.hypot(other.x-t.x,other.y-t.y,other.z-t.z)<3)other.hp-=35;}
    this.threats=this.threats.filter(t=>t.hp>0&&t.z<2.2);
    for(const b of this.barriers)if(b.hp<=0)this.orbs.push({x:b.x,y:1,z:b.z,value:8});
    this.barriers=this.barriers.filter(b=>b.hp>0&&b.z<3);
    for(const o of this.orbs){const dx=this.x-o.x,dy=this.y+1-o.y,dz=2-o.z;const length=Math.hypot(dx,dy,dz);const step=Math.min(1,dt*10/Math.max(.01,length));o.x+=dx*step;o.y+=dy*step;o.z+=dz*step;if(length<.35){this.energy+=o.value;o.value=0}}
    this.orbs=this.orbs.filter(o=>o.value>0);while(this.energy>=this.stage*12){this.energy-=this.stage*12;this.evolve(this.stage+1)}
    this.bursts=this.bursts.filter(b=>(b.age+=dt)<.35);
    if(this.hp<=0){this.hp=0;this.ended=true;this.lives=Math.max(0,this.lives-1)}
    else if(this.time>=cfg.length)this.completed=true;
  }
}

