import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
test('loopback server requires token, explicit consent and never starts without a key',async()=>{
 const env={...process.env,PORT:'4187'};delete env.PRESAGE_API_KEY;
 const child=spawn(process.execPath,['server.mjs'],{env,stdio:['ignore','pipe','pipe']});
 try{
  await new Promise((resolve,reject)=>{let timer=setTimeout(()=>reject(Error('startup timeout')),5000);child.stdout.once('data',()=>{clearTimeout(timer);resolve()});child.once('error',reject);});
  const origin='http://127.0.0.1:4187';
  assert.equal((await fetch(origin+'/api/session',{headers:{origin:'https://example.invalid'}})).status,403);
  const r=await fetch(origin+'/api/session');assert.equal(r.headers.get('cross-origin-resource-policy'),'same-origin');assert.equal(r.headers.get('referrer-policy'),'no-referrer');for(const asset of ['/ecosystem.js','/scenery.js','/journal.js','/live-receipt.js']){const module=await fetch(origin+asset);assert.equal(module.status,200);assert.match(module.headers.get('content-type'),/javascript/);}
  for(const asset of ['/fonts/barlow-condensed-bold.ttf','/fonts/space-grotesk-regular.ttf']){const font=await fetch(origin+asset);assert.equal(font.status,200);assert.equal(font.headers.get('content-type'),'font/ttf');assert.equal(font.headers.get('cross-origin-resource-policy'),'same-origin');assert.ok((await font.arrayBuffer()).byteLength>1000);}
  assert.equal((await fetch(origin+'/fonts/unknown.ttf')).status,404);
  const page=await fetch(origin);assert.equal(page.headers.get('cross-origin-resource-policy'),'same-origin');const session=await r.json();assert.equal(session.ready,false);assert.equal(session.state,'idle');
  const send=(path,h={})=>fetch(origin+'/api/'+path,{method:'POST',headers:{origin,...h}});
  assert.equal((await send('start')).status,403);
  assert.equal((await send('start',{'x-session-token':session.token})).status,403);
  const denied=await send('start',{'x-session-token':session.token,'x-camera-consent':'yes'});assert.equal(denied.status,400);
  assert.match((await denied.json()).error,/PRESAGE_API_KEY/);
  const status=await (await send('status',{'x-session-token':session.token})).json();
  assert.equal(status.state,'idle');assert.equal(status.live,false);assert.equal(status.samples,0);
  assert.equal((await send('stop',{'x-session-token':session.token})).status,200);
 }finally{child.kill();}
});
