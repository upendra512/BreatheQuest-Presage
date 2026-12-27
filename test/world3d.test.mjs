import test from 'node:test';
import assert from 'node:assert/strict';
import {buildWorldGeometry,createWorldRenderer} from '../public/world3d.js';
const regions=['reef','garden','cavern','ruins','abyss'];
test('five distinct, bounded, deterministic 3D worlds use finite triangle geometry',()=>{
 const signatures=new Set();
 for(const region of regions){
  const vertices=buildWorldGeometry(region);
  assert.equal(vertices.length%33,0);
  assert.ok(vertices.length>30000&&vertices.length<700000,region+' size '+vertices.length);
  assert.ok(vertices.every(Number.isFinite));
  assert.deepEqual(vertices,buildWorldGeometry(region));
  signatures.add(vertices.slice(-33).join(','));
  for(let i=0;i<vertices.length;i+=11){
   assert.ok(vertices[i]>=-35&&vertices[i]<=35);
   assert.ok(vertices[i+2]>=-55&&vertices[i+2]<=10);
   assert.ok(vertices[i+9]>=0&&vertices[i+9]<=1);
  }
 }
 assert.equal(signatures.size,5);
});
test('unavailable, unsupported or throwing GPU contexts fail gracefully',()=>{
 assert.equal(createWorldRenderer(null),null);
 assert.equal(createWorldRenderer({getContext:()=>null,addEventListener(){}}),null);
 assert.equal(createWorldRenderer({getContext:()=>{throw Error('GPU unavailable')},addEventListener(){}}),null);
});
