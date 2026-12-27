import assert from 'node:assert/strict';
import {Ascension} from '../src/ascension.ts';
const b=new Ascension('nova');assert.equal(b.pilot,'nova');assert.equal(b.lives,3);assert.equal(b.threats.length,150);assert.equal(b.stage,1);
b.step(1/60,0);assert.equal(b.bolts.length,1);
b.spawnThreat('missile',1);assert(b.threats.at(-1).z<=-15);
const t=b.threats.at(-1);t.z=1.59;t.x=0;t.y=1;t.age=10;t.readable=0;t.telegraph=1;const hp=b.hp;b.step(.1,0,0,()=>false);assert.equal(b.hp,hp);
b.evolve(3);assert.equal(b.stage,3);assert(b.transform>0);b.evolve(7);b.progression.flightUnlocked=true;assert(b.flying);b.step(.1,0,4);assert(b.y>0);
b.hp=0;b.step(1/60,0);assert.equal(b.lives,2);b.step(1/60,0);assert.equal(b.lives,2);
const restored=new Ascension('kai',1,'HARD',b.persistent());assert.equal(restored.lives,2);assert(restored.ended);assert(restored.retry());assert.equal(restored.stage,1);
restored.completed=true;assert(restored.next());assert.equal(restored.level,2);assert.equal(restored.lives,2);
console.log('PASS: pilot, swarm, single projectile, missile origin, visibility, transformation, flight, lives, checkpoint, level');

