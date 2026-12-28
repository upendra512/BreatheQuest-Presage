import test from 'node:test';
import assert from 'node:assert/strict';
import {RECOVERY_ROUTES,RECOVERY_BOUNDS,createRecovery,movePilot,recoveryReadout,recoveryPing,stepRecovery,readRecoveries,saveRecoveries} from '../public/recovery.js';
import {makeDive,stepDive} from '../public/dive-engine.js';
test('five unique two-axis sorties can be entirely solved without a camera',()=>{
 const completed=new Set();
 for(let i=0;i<RECOVERY_ROUTES.length;i++){
  const s=createRecovery(i),r=RECOVERY_ROUTES[i];
  assert.equal(r.contacts.length,3);
  for(const [j,t] of r.contacts.entries()){
   assert.equal(recoveryReadout(s,{x:t.x,y:t.y}).visible,false);
   for(let k=0;k<25;k++)assert.equal(stepRecovery(s,t,.05),null);
   assert.equal(recoveryPing(s,t,false),false);
   assert.equal(recoveryPing(s,t),true);
   assert.equal(recoveryReadout(s,t).visible,true);
   for(let k=0;k<19;k++)assert.equal(stepRecovery(s,t,.05),null);
   assert.equal(stepRecovery(s,t,.05),'recovered');
   assert.equal(s.index,j+1);
  }
  assert.ok(recoveryReadout(s,r.dock).dock);assert.equal(s.complete,false);
  for(let k=0;k<19;k++)assert.equal(stepRecovery(s,r.dock,.05),null);
  assert.equal(stepRecovery(s,r.dock,.05),'complete');completed.add(i);
  assert.equal(stepRecovery(s,r.dock,1),null);
 }
 assert.equal(completed.size,5);assert.equal(new Set(RECOVERY_ROUTES.map(r=>r.name)).size,5);
});
test('sonar uses both axes; no proximity, motion, pause or malformed input cannot advance',()=>{
 const s=createRecovery(0),t=RECOVERY_ROUTES[0].contacts[0];
 assert.equal(recoveryPing(s,{x:.82,y:t.y}),false);
 assert.equal(recoveryPing(s,{x:NaN,y:NaN}),false);
 assert.equal(recoveryPing(s,t),true);
 for(let k=0;k<12;k++)stepRecovery(s,t,.05);
 assert.ok(s.elapsed>0);stepRecovery(s,t,.05,{moving:true});assert.equal(s.elapsed,0);
 stepRecovery(s,t,.05);stepRecovery(s,t,.05,{active:false});assert.equal(s.elapsed,0);
 stepRecovery(s,t,Infinity);assert.equal(s.elapsed,0);
 stepRecovery(s,{x:.82,y:t.y},.05);assert.equal(s.elapsed,0);
 assert.equal(s.index,0);
});
test('pilot controls are bounded; invalid movement is neutral; standard depth scan remains optional',()=>{
 let x=.42;for(let i=0;i<100;i++)x=movePilot(x,1,.05);assert.equal(x,RECOVERY_BOUNDS.right);
 for(let i=0;i<100;i++)x=movePilot(x,-1,.05);assert.equal(x,RECOVERY_BOUNDS.left);
 assert.equal(movePilot(.42,NaN,.05),.42);assert.equal(movePilot(.42,1,Infinity),.42);
 assert.ok(movePilot(.42,1,.05)>.42);
 const dive=makeDive();for(let i=0;i<30;i++)stepDive(dive,{dt:.05,scan:false});assert.equal(dive.found.size,0);
 for(let i=0;i<30;i++)stepDive(dive,{dt:.05});assert.ok(dive.found.size>0);
});
test('completion persistence contains only bounded sortie identifiers; unavailable storage is harmless',()=>{
 let raw;const storage={getItem:()=>raw,setItem:(_,v)=>raw=v};
 saveRecoveries(storage,new Set([3,1,-1,5,'2',NaN]));assert.equal(raw,'[1,3]');assert.deepEqual([...readRecoveries(storage)],[1,3]);
 raw='[4,4,1,null,"2",{},5]';assert.deepEqual([...readRecoveries(storage)],[4,1]);
 raw='not json';assert.equal(readRecoveries(storage).size,0);assert.doesNotThrow(()=>saveRecoveries(null,new Set([0])));
});
