import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TideSignal,extractChest} from '../signal.mjs';
function create(){let t=100;const s=new TideSignal(()=>t);return {s,tick:n=>t+=n};}
test('does not accept unvalidated signal',()=>{const {s}=create();assert.equal(s.ingest(1,1),false);assert.equal(s.snapshot().live,false)});
test('requires fresh monotonic observations and warms up',()=>{const {s,tick}=create();s.validate(0);for(let i=1;i<=8;i++){tick(100);assert.equal(s.ingest(Math.sin(i),i),true)}assert.equal(s.snapshot().live,true);assert.equal(s.ingest(8,8),false);assert.equal(s.snapshot().samples,8);assert.ok(Math.abs(s.snapshot().tide)<=1)});
test('stale signal fails neutral; reacquires only after warm-up',()=>{const {s,tick}=create();s.validate(0);for(let i=1;i<=8;i++)s.ingest(i,i);tick(5000);assert.equal(s.snapshot().live,false);assert.equal(s.snapshot().tide,0);s.ingest(100,9);assert.equal(s.snapshot().live,false)});
test('quality loss discards prior signal',()=>{const {s}=create();s.validate(0);for(let i=0;i<8;i++)s.ingest(i,i);s.validate(7);assert.equal(s.snapshot().tide,0);s.validate(0);s.ingest(1,9);assert.equal(s.snapshot().live,false)});
test('flat signals, NaN and absent metrics are safe',()=>{const {s}=create();s.validate(0);for(let i=0;i<8;i++)s.ingest(1,i);assert.equal(s.snapshot().tide,0);assert.equal(s.ingest(NaN,10),false);assert.equal(extractChest({}),undefined);assert.equal(extractChest({breathing:{upperTrace:[{value:3}]}}),3)});
test('reset clears session and samples',()=>{const {s}=create();s.validate(0);s.ingest(12,1);s.reset();assert.deepEqual(s.snapshot(),{live:false,tide:0,samples:0,quality:'reposition'})});
test('official SDK protobuf decoder is compatible with game adapter (synthetic test packet only)',async()=>{
  const {Metrics,decodeMetrics}=await import('@smartspectra/node-sdk/messages');
  const input=Metrics.create({breathing:{upperTrace:[{value:.4},{value:.9}]}});
  const wire=Metrics.encode(input).finish();
  const sample=extractChest(decodeMetrics(Buffer.from(wire)));
  assert.ok(Math.abs(sample-.9)<1e-5);
});

test('exact freshness boundary requires a fresh warm-up',()=>{const {s,tick}=create();s.validate(0);for(let i=0;i<8;i++)s.ingest(i,i);tick(4000);assert.equal(s.snapshot().live,false);s.ingest(9,9);assert.equal(s.snapshot().live,false);});
test('flat windows immediately return to neutral',()=>{const {s}=create();s.validate(0);for(let i=0;i<20;i++)s.ingest(i,i);assert.notEqual(s.snapshot().tide,0);for(let i=20;i<100;i++)s.ingest(5,i);assert.equal(s.snapshot().tide,0);});
test('malformed native measurement shapes fail safely',()=>{for(const upperTrace of [null,{},42,'bad',[]])assert.equal(extractChest({breathing:{upperTrace}}),undefined);});
test('extreme finite observations cannot produce NaN current',()=>{const {s}=create();s.validate(0);for(let i=0;i<8;i++)s.ingest(i%2?Number.MAX_VALUE:-Number.MAX_VALUE,i);assert.equal(s.snapshot().tide,0);});
test('adaptive quantile calibration is invariant to ordinary offset and scale',()=>{const a=create(),b=create();a.s.validate(0);b.s.validate(0);for(let i=0;i<72;i++){const x=Math.sin(i*.21);a.s.ingest(x,i);b.s.ingest(12+3*x,i);}assert.ok(Math.abs(a.s.snapshot().tide-b.s.snapshot().tide)<1e-9);});
test('extended rolling input keeps a bounded in-memory window',()=>{const {s}=create();s.validate(0);for(let i=0;i<1800;i++)s.ingest(Math.cos(i/6),i);assert.equal(s.values.length,72);assert.equal(s.snapshot().samples,1800);assert.ok(Math.abs(s.snapshot().tide)<=1);});
