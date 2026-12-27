import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LiveReceipt} from '../public/live-receipt.js';
const live=(samples,tide=.5)=>({state:'measuring',quality:'live',live:true,samples,tide});
const warm={state:'starting',quality:'warming',live:false,samples:2,tide:0};
test('counts only consecutive validated observations and actual current direction changes',()=>{
 const r=new LiveReceipt(0);r.observe(500,warm);r.observe(1000,live(8),.2);r.observe(1500,live(20),-.2);r.observe(2000,live(25),0);
 r.finish(2500,'stop-confirmed');const s=r.report(5000);
 assert.equal(s.observedValidatedSeconds,1);assert.equal(s.timeToFirstValidatedSeconds,1);assert.equal(s.validatedPolls,3);assert.equal(s.renderedCurrentChangesObserved,2);assert.equal(s.acceptedSampleCountLastObserved,25);assert.equal(s.durationSeconds,2.5);assert.equal(s.completed,true);
});
test('missing network or invalid SDK quality cannot imply validated uptime, fallback counted once',()=>{
 const r=new LiveReceipt(0);r.observe(500,live(8),.5);r.interrupt(1000);r.interrupt(1200);r.observe(2000,live(10),-.5);r.observe(6000,live(30),.5);r.observe(6500,{...live(35),quality:'reposition'},.5);r.finish(7000,'server-idle');
 const s=r.report(7000);assert.equal(s.observedValidatedSeconds,0);assert.equal(s.neutralFallbackTransitionsObserved,2);assert.equal(s.renderedCurrentChangesObserved,0);
});
test('empty or failed sessions cannot be mistaken for evidence',()=>{
 const r=new LiveReceipt(500);r.observe(800,warm);r.finish(1000,'start-failed');const s=r.report(1500);assert.equal(s.validatedPolls,0);assert.equal(s.timeToFirstValidatedSeconds,null);assert.equal(s.observedValidatedSeconds,0);assert.equal(s.endReason,'start-failed');
});
test('nonfinite, stale and malformed observations do not count as live',()=>{
 const r=new LiveReceipt(10);r.observe(5,live(99),1);r.observe(20,live(8,NaN),1);r.observe(30,live(7),1);r.observe(40,{...live(9),state:'starting'},1);r.finish(50,'stop-unconfirmed');
 assert.equal(r.report(60).validatedPolls,0);assert.equal(r.report(60).observedValidatedSeconds,0);
});
test('receipt excludes raw signal, identity, secret and wall-clock fields; finished immutable',()=>{
 const r=new LiveReceipt(0);r.observe(500,{...live(8),hint:'private',token:'do-not-export',frame:'raw'},.12345);r.finish(1000,'stop-confirmed');const before=r.report(1000);r.observe(1200,live(900));r.finish(2000,'server-idle');
 assert.deepEqual(r.report(2000),before);const json=JSON.stringify(before);for(const bad of ['do-not-export','private','raw','0.12345','tide','token','timestamp','frame'])assert.ok(!json.includes(bad),bad);
});
