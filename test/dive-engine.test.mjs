import {test} from 'node:test';
import assert from 'node:assert/strict';
import {REGIONS,makeDive,stepDive} from '../public/dive-engine.js';
test('both regions can be explored entirely by manual input',()=>{
 for(let r=0;r<REGIONS.length;r++){
  const d=makeDive(r);
  for(const life of REGIONS[r].life){
   for(let frame=0;frame<180&&Math.abs(d.depth-life.y)>.02;frame++)stepDive(d,{dt:.05,steer:Math.sign(life.y-d.depth)});
   for(let frame=0;frame<25;frame++)stepDive(d,{dt:.05});
  }
  assert.equal(d.found.size,5);
 }
});
test('validated tide changes the vessel, missing tide and disabled assist are neutral',()=>{
 const a=makeDive(),b=makeDive(),c=makeDive();
 for(let i=0;i<10;i++){stepDive(a,{dt:.05,tide:1,live:true});stepDive(b,{dt:.05,tide:1,live:false});stepDive(c,{dt:.05,tide:1,live:true,assist:false});}
 assert.ok(a.depth>.5);assert.equal(b.depth,.5);assert.equal(c.depth,.5);
});
test('standby never scans and input stays within playable depth',()=>{
 const d=makeDive();
 for(let i=0;i<200;i++)stepDive(d,{dt:.05,steer:1,active:false});
 assert.equal(d.depth,.5);assert.equal(d.found.size,0);
 for(let i=0;i<200;i++)stepDive(d,{dt:.05,steer:900,tide:NaN,live:true});
 assert.equal(d.depth,.87);
});
test('dive creation rejects unknown regions',()=>{
 for(const region of [-1,REGIONS.length,1.5,'0'])assert.throws(()=>makeDive(region),/Unknown dive region/);
});
