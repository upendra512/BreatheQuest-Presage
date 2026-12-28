import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ExpandedSignals,extractExpanded,requestedMetricTypes} from '../expanded-signals.mjs';
import {CameraSession} from '../camera-session.mjs';
import {ECHO_COURSES,echoStatus,echoPulse,ambientChannels,EchoDwell} from '../public/echo-course.js';
import {SWITCH_ACTIONS,SwitchScanner,SwitchTrial} from '../public/switch-access.js';
test('profile opts into exactly documented native metric IDs, defaults to chest',async()=>{
 const {MetricType}=await import('@smartspectra/node-sdk');
 assert.deepEqual(requestedMetricTypes(MetricType),[0]);assert.deepEqual(requestedMetricTypes(MetricType,'ecosystem'),[0,2,15,12,13]);
 assert.throws(()=>requestedMetricTypes(MetricType,'fake'));assert.throws(()=>requestedMetricTypes({},'ecosystem'));
});
test('official protobuf serialization supplies all four optional channels; unstable samples fail neutral',async()=>{
 const {Metrics,decodeMetrics}=await import('@smartspectra/node-sdk/messages');
 const m=Metrics.create({breathing:{rate:[{value:13,stable:true,timestamp:101}]},cardio:{pulseRate:[{value:72,stable:true,timestamp:102}]},face:{blinking:[{detected:true,stable:true,timestamp:103}],talking:[{detected:false,stable:true,timestamp:104}]}});
 const e=extractExpanded(decodeMetrics(Metrics.encode(m).finish()),100);
 assert.deepEqual(e,{rate:{value:13,time:101},pulse:{value:72,time:102},blink:{value:true,time:103},talk:{value:false,time:104}});
 assert.equal(extractExpanded({breathing:{rate:[{value:20,stable:false,timestamp:100}]}},100).rate,null);
 assert.equal(extractExpanded({face:{blinking:[{detected:true,stable:false,timestamp:100}]}},100).blink,null);
});
function harness(){let now=1000;const s=new ExpandedSignals(()=>now);s.validate(0);return {s,tick:ms=>now+=ms,frame:(blink,talk=false)=>s.ingest({talk:{value:talk,time:now*1000},blink:{value:blink,time:now*1000}}),now:()=>now};}
test('pulse and rate produce independent bounded visual values then expire; validation clears immediately',()=>{
 const h=harness();h.s.ingest({rate:{value:13,time:1},pulse:{value:75,time:1}});
 assert.equal(h.s.snapshot().rateTexture,13/40);assert.equal(h.s.snapshot().pulseTempo,1.25);
 h.tick(7000);assert.equal(h.s.snapshot().pulseTempo,null);
 h.s.ingest({rate:{value:500,time:2},pulse:{value:500,time:2}});assert.equal(h.s.snapshot().pulseTempo,2.5);assert.equal(h.s.snapshot().rateTexture,1);
 h.s.ingest({pulse:null});assert.equal(h.s.snapshot().pulseTempo,null);
 h.s.validate(7);assert.equal(h.s.snapshot().rateTexture,null);
});
test('repeated or old metric timestamp cannot extend freshness',()=>{
 const h=harness();h.s.ingest({rate:{value:10,time:10}});h.tick(6900);h.s.ingest({rate:{value:11,time:10}});h.tick(100);assert.equal(h.s.snapshot().rateTexture,null);
});
test('ordinary blink, a gesture held closed, and incomplete observations cannot activate a switch',()=>{
 const h=harness();h.frame(false);h.tick(50);h.frame(true);h.tick(100);h.frame(false);assert.equal(h.s.snapshot().gesture,null);
 h.tick(50);h.frame(true);for(let i=0;i<30;i++){h.tick(50);h.frame(true);}assert.equal(h.s.snapshot().gesture,null);
 h.tick(50);h.frame(false);assert.equal(h.s.snapshot().gesture,null);
 h.tick(50);h.frame(true);h.tick(500);h.frame(false);assert.equal(h.s.snapshot().gesture,null);
});
test('a continuous deliberate gesture fires once on release, expires, and cannot retrigger during talking',()=>{
 const h=harness();h.frame(false);h.tick(50);h.frame(true);for(let i=0;i<10;i++){h.tick(50);h.frame(true);}h.tick(50);h.frame(false);assert.equal(h.s.snapshot().gesture,1);
 h.tick(50);h.frame(false);assert.equal(h.s.snapshot().gesture,1);
 h.tick(850);assert.equal(h.s.snapshot().gesture,null);
 h.tick(50);h.frame(false,true);h.tick(50);h.frame(true,true);for(let i=0;i<10;i++){h.tick(50);h.frame(true,true);}h.tick(50);h.frame(false,true);assert.equal(h.s.snapshot().gesture,null);assert.equal(h.s.snapshot().talking,true);
});
test('stop, late native events and unauthorized tabs never expose expanded metrics',async()=>{
 let callbacks,actual;const c=new CameraSession(async(_k,h,p)=>{callbacks=h;actual=p;return {start(){},close(){}};});
 const a=c.issue(),b=c.issue();await c.start(a,'fixture','ecosystem');assert.equal(actual,'ecosystem');callbacks.status(3);callbacks.validation(0);callbacks.expanded({pulse:{value:72,time:1}});
 assert.equal(c.status(a).expanded.pulseTempo,1.2);assert.equal(c.status(b).expanded,undefined);await c.stop(a);callbacks.expanded({pulse:{value:80,time:2}});assert.equal(c.status(a).expanded,undefined);
 await c.start(a,'fixture');assert.equal(actual,'chest');assert.equal(c.status(a).expanded,undefined);await c.stop(a);
});
test('each of five original courses is a distinct three-relay puzzle solvable without a camera',()=>{
 assert.equal(ECHO_COURSES.length,5);assert.equal(new Set(ECHO_COURSES.map(c=>c.order.join(''))).size,5);
 ECHO_COURSES.forEach((_,i)=>{let n=0;for(let k=0;k<3;k++){const s=echoStatus(i,n);assert.ok(s.target.depth>=.13&&s.target.depth<=.87);
 assert.equal(echoPulse(i,n,s.target.depth,false).changed,false);
 assert.equal(echoPulse(i,n,s.target.depth,true).changed,true);n=echoPulse(i,n,s.target.depth,true).progress;}
 assert.equal(echoStatus(i,n).complete,true);assert.equal(echoPulse(i,n,.5,true).changed,false);});
});
test('incorrect relay or malformed depth never punishes or advances the puzzle',()=>{
 assert.equal(echoPulse(0,0,.13,true).progress,0);assert.equal(echoPulse(0,0,NaN,true).changed,false);
 assert.equal(echoStatus(-1,0),null);
});
test('decorative channels vanish independently on signal loss, reduced motion or disable',()=>{
 const state={rateTexture:.35,pulseTempo:1.2};
 assert.deepEqual(ambientChannels(state),{texture:.35,tempo:1.2});
 assert.deepEqual(ambientChannels(state,true,true),{texture:null,tempo:null});
 assert.deepEqual(ambientChannels(state,false),{texture:null,tempo:null});
 assert.deepEqual(ambientChannels({rateTexture:NaN,pulseTempo:1.2}),{texture:null,tempo:1.2});
});
test('single-input scanner wraps and supports slower preferences',()=>{
 const s=new SwitchScanner(2500);s.reset(100);assert.equal(s.tick(100),0);assert.equal(s.tick(2599),0);assert.equal(s.tick(2600),1);assert.equal(s.tick(100+2500*SWITCH_ACTIONS.length),0);
 s.setInterval(4000);s.reset(0);assert.equal(s.tick(3999),0);assert.equal(s.tick(4000),1);
});
test('trial requires all three prompted gestures and no false activation',()=>{
 const t=new SwitchTrial(0);[4000,12000,20000].forEach((n,i)=>t.observe(n,i+1,true));assert.equal(t.state(24000).passed,true);
 const bad=new SwitchTrial(0);[1000,4000,12000,20000].forEach((n,i)=>bad.observe(n,i+1,true));assert.equal(bad.state(24000).passed,false);assert.equal(bad.state(24000).unintended,1);
 const lost=new SwitchTrial(0);lost.observe(100,null,false);[4000,12000,20000].forEach((n,i)=>lost.observe(n,i+1,true));assert.equal(lost.state(24000).passed,false);
});

test('opt-in position dwell charts without a key or camera, resets on leave, pause, and next node',()=>{
 const d=new EchoDwell(),a=echoStatus(0,0).target.depth;
 for(let i=0;i<40;i++)assert.equal(d.step(0,0,a,.05,false),false);
 for(let i=0;i<20;i++)assert.equal(d.step(0,0,a,.05,true),false);
 assert.equal(d.step(0,0,.13,.05,true),false);
 for(let i=0;i<23;i++)assert.equal(d.step(0,0,a,.05,true),false);
 assert.equal(d.step(0,0,a,.05,true),true);
 assert.equal(d.step(0,1,a,.05,true),false);
});
