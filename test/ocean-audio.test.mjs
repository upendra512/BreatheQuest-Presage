import test from 'node:test';import assert from 'node:assert/strict';
import {OceanAudio} from '../public/ocean-audio.js';
test('audio is opt-in, limits redundant parameter automation, and stops continuous sources on mute',async()=>{
 const old=globalThis.AudioContext,stopped=[],started=[];let calls=0;
 const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){calls++;}});
 const node=()=>({gain:param(),frequency:param(),connect(to){return to;},start(){started.push(this);},stop(){stopped.push(this);}});
 class MockAudio{constructor(){this.state='suspended';this.sampleRate=100;this.destination=node();this.currentTime=0;}createGain(){return node();}createBiquadFilter(){return node();}createOscillator(){return node();}createBufferSource(){return node();}createBuffer(_,size){return {getChannelData:()=>new Float32Array(size)};}async resume(){this.state='running';}async suspend(){this.state='suspended';}}
 try{
  globalThis.AudioContext=MockAudio;
  const a=new OceanAudio();a.update({depth:.2,steer:1,active:true});a.effect('sonar');assert.equal(started.length,0);
  assert.equal(await a.setEnabled(true),true);assert.equal(started.length,2);
  a.update({depth:.2,steer:1,active:true});assert.equal(calls,4);
  for(let i=0;i<500;i++)a.update({depth:.2,steer:1,active:true});assert.equal(calls,4);
  a.effect('dock');assert.equal(started.length,5);
  await a.setEnabled(false);assert.equal(a.motor,null);assert.equal(a.ambient,null);assert.ok(stopped.includes(started[0])&&stopped.includes(started[1]));
  a.effect('sonar');assert.equal(started.length,5);
 }finally{if(old===undefined)delete globalThis.AudioContext;else globalThis.AudioContext=old;}
});
