import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CameraSession} from '../camera-session.mjs';
function harness(){
 let now=100,handlers,opened=0,closed=0;
 const camera=new CameraSession(async(_key,h)=>{handlers=h;return {version:'fixture',start(){opened++;},async close(){closed++;}};},()=>now);
 return {camera,advance:n=>now+=n,events:()=>handlers,counts:()=>[opened,closed]};
}
test('exclusive consent session excludes other tabs, clears samples on stop',async()=>{
 const h=harness(),c=h.camera,a=c.issue(),b=c.issue();
 await c.start(a,'test-key');await assert.rejects(c.start(b,'test-key'),/occupied/);
 assert.equal(c.sdkVersion,'fixture');
 h.events().validation(0);for(let i=0;i<10;i++)h.events().sample(i,i);
 assert.equal(c.status(a).live,true);assert.equal(c.status(b).samples,0);
 assert.equal(await c.stop(b),false);assert.equal(c.status(a).live,true);
 await c.stop(a);assert.equal(c.status(a).live,false);assert.equal(c.status(a).samples,0);assert.equal(c.sdkVersion,null);assert.deepEqual(h.counts(),[1,1]);
});
test('other tab cannot renew owner lease',async()=>{
 const h=harness(),c=h.camera,a=c.issue(),b=c.issue();
 await c.start(a,'test-key');h.advance(11000);c.status(b);await c.tick();assert.deepEqual(h.counts(),[1,1]);
});
test('unused consent tokens expire even without issuing another token',async()=>{
 const h=harness(),c=h.camera,token=c.issue();h.advance(3600001);
 assert.equal(c.authorized(token),false);
 await assert.rejects(c.start(token,'test-key'),/Invalid session/);
});
test('blank API keys fail before camera ownership is acquired',async()=>{
 const h=harness(),c=h.camera,token=c.issue();
 await assert.rejects(c.start(token,'   '),/PRESAGE_API_KEY/);
 assert.equal(c.owner,null);assert.deepEqual(h.counts(),[0,0]);
});
test('consent revoked during initialization prevents native start',async()=>{
 let resolve,opened=0,closed=0;
 const c=new CameraSession(()=>new Promise(r=>resolve=r));const a=c.issue();
 const starting=c.start(a,'test-key');const stopped=c.stop(a);
 resolve({version:'test',start(){opened++;},async close(){closed++;}});
 await Promise.all([starting,stopped]);assert.equal(opened,0);assert.equal(closed,1);assert.equal(c.state,'idle');
});
test('session expires at two minutes despite owner keepalives',async()=>{
 const h=harness(),c=h.camera,a=c.issue();await c.start(a,'test-key');
 h.advance(120000);c.status(a);await c.tick();assert.deepEqual(h.counts(),[1,1]);
});
test('SDK error fails closed and late events cannot restore signal',async()=>{
 const h=harness(),c=h.camera,a=c.issue();await c.start(a,'test-key');h.events().error();await new Promise(r=>setImmediate(r));
 h.events().validation(0);h.events().sample(1,1);assert.equal(c.status(a).samples,0);assert.deepEqual(h.counts(),[1,1]);
});

test('late owner heartbeat cannot revive an expired camera lease',async()=>{const h=harness(),c=h.camera,a=c.issue();await c.start(a,'test-key');h.advance(10001);assert.equal(c.status(a).state,'idle');await c.stopping;assert.equal(c.owner,null);assert.deepEqual(h.counts(),[1,1]);});
test('failed adapter close still clears ownership and signal',async()=>{const c=new CameraSession(async()=>({start(){},async close(){throw Error('native close failed')}}));const a=c.issue();await c.start(a,'test-key');assert.equal(await c.stop(a),true);assert.equal(c.owner,null);assert.equal(c.status(a).live,false);});
test('failed native start holds ownership until cleanup finishes',async()=>{let release;const c=new CameraSession(async()=>({start(){throw Error('start failed')},close(){return new Promise(r=>release=r)}}));const a=c.issue(),b=c.issue();const pending=c.start(a,'test-key');const rejected=assert.rejects(pending,/Camera unavailable/);await new Promise(r=>setImmediate(r));await assert.rejects(c.start(b,'test-key'),/occupied/);release();await rejected;assert.equal(c.owner,null);});
test('native diagnostic strings are not exposed to browser clients',async()=>{const h=harness(),c=h.camera,a=c.issue();await c.start(a,'test-key');h.events().validation(8,'private native diagnostic');assert.doesNotMatch(c.status(a).hint,/private native diagnostic/);await c.stop(a);});

test('validation guidance distinguishes dark image and low frame rate without leaking native text',async()=>{const h=harness(),c=h.camera,a=c.issue();await c.start(a,'test-key');h.events().validation(5,'secret');assert.match(c.status(a).hint,/too dark/);h.events().validation(11,'secret');assert.match(c.status(a).hint,/frame rate too low/);assert.doesNotMatch(c.status(a).hint,/secret/);assert.equal(c.status(a).live,false);await c.stop(a);});
