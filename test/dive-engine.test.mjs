import {test} from 'node:test';
import assert from 'node:assert/strict';
import {REGIONS,makeDive,stepDive} from '../public/dive-engine.js';
test('all five regions can be explored entirely by manual input',()=>{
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

test('expedition has unique region names, 25 distinct lifeforms and reachable scan depths',()=>{assert.equal(REGIONS.length,5);assert.equal(new Set(REGIONS.map(r=>r.name)).size,5);const all=REGIONS.flatMap(r=>r.life);assert.equal(all.length,25);assert.equal(new Set(all.map(p=>p.name)).size,25);assert.ok(all.every(p=>p.y>=.13&&p.y<=.87));});
test('manual control takes precedence over any live tide and strength can be disabled',()=>{const a=makeDive(),b=makeDive(),c=makeDive();for(let i=0;i<12;i++){stepDive(a,{dt:.05,steer:1,tide:-1,live:true});stepDive(b,{dt:.05,steer:1});stepDive(c,{dt:.05,tide:1,live:true,strength:0});}assert.equal(a.depth,b.depth);assert.equal(c.depth,.5);});
test('slower navigation is predictable and independent of camera',()=>{const a=makeDive(),b=makeDive();stepDive(a,{dt:.05,steer:1,speed:.5});stepDive(b,{dt:.05,steer:1,speed:1});assert.ok(a.depth<b.depth);});

test('readout is neutral when inactive, identifies nearest target and never mutates state',async()=>{
 const {navigationReadout}=await import('../public/dive-engine.js');
 const d=makeDive();const before=JSON.stringify(d);
 assert.equal(navigationReadout(d,{active:false}).state,'standby');
 assert.equal(navigationReadout(d).state,'scanning');
 assert.equal(navigationReadout(d).direction,'hold');
 assert.equal(navigationReadout(d).index,2);
 assert.equal(JSON.stringify(d),before);
 d.depth=.13;assert.equal(navigationReadout(d).direction,'down');
 d.depth=.87;assert.equal(navigationReadout(d).index,4);
 d.progress[4]=.652;assert.equal(navigationReadout(d).progress,65);
 d.progress[4]=Infinity;assert.equal(navigationReadout(d).progress,0);
 d.found=new Set([0,1,2,3,4]);assert.equal(navigationReadout(d).state,'complete');
});
