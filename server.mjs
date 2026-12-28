import http from 'node:http';
import {readFile} from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {CameraSession} from './camera-session.mjs';
import {makeSmartSpectraAdapter} from './sdk-adapter.mjs';
import {parsePort,keyReady} from './runtime.mjs';
const port=parsePort(process.env.PORT),host='127.0.0.1',origin='http://'+host+':'+port;
const camera=new CameraSession(makeSmartSpectraAdapter);
const allowed={"/explorer.js":"explorer.js","/explorer-engine.js":"explorer-engine.js","/explorer-renderer.js":"explorer-renderer.js","/":"index.html","/game.js":"game.js","/dive-engine.js":"dive-engine.js","/style.css":"style.css","/biome-art.css":"biome-art.css","/journal.js":"journal.js","/ecosystem.js":"ecosystem.js","/scenery.js":"scenery.js","/world3d.js":"world3d.js","/expedition.js":"expedition.js","/ocean-audio.js":"ocean-audio.js","/live-receipt.js":"live-receipt.js","/echo-course.js":"echo-course.js","/recovery.js":"recovery.js","/switch-access.js":"switch-access.js","/fonts/barlow-condensed-bold.ttf":"fonts/barlow-condensed-bold.ttf","/fonts/space-grotesk-regular.ttf":"fonts/space-grotesk-regular.ttf"};
function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin'});res.end(JSON.stringify(data));}
const server=http.createServer(async (req,res)=>{
  if(req.headers.host!==host+':'+port){return json(res,403,{error:'Loopback host required'});}
  let url;try{url=new URL(req.url,origin);}catch{return json(res,400,{error:'Malformed request URL'});}
  if(url.origin!==origin)return json(res,403,{error:'Loopback URL required'});
  if(req.method==='GET' && url.pathname==='/api/session') {
    if(req.headers['sec-fetch-site']==='cross-site'||(req.headers.origin&&req.headers.origin!==origin))return json(res,403,{error:'Same-origin session required'});
    return json(res,200,{token:camera.issue(),ready:keyReady(process.env.PRESAGE_API_KEY),state:'idle'});
  }
  if(req.method==='POST'&&url.pathname.startsWith('/api/')){
    if(req.headers.origin!==origin||!camera.authorized(req.headers['x-session-token']))return json(res,403,{error:'Consent session required'});
    const token=req.headers['x-session-token'];
    if(url.pathname==='/api/start'){if(req.headers['x-camera-consent']!=='yes')return json(res,403,{error:'Explicit camera consent required'});try {const state=await camera.start(token,process.env.PRESAGE_API_KEY,req.headers['x-sensor-profile']??'chest');return json(res,200,{state});}catch(e){return json(res,400,{error:e.message});}}
    if(url.pathname==='/api/stop'){await camera.stop(token);return json(res,200,{state:'idle'});}
    if(url.pathname==='/api/status'){return json(res,200,camera.status(token));}
    return json(res,404,{error:'Unknown route'});
  }
  if(req.method==='GET'&&Object.hasOwn(allowed,url.pathname)){
    try{
      const file=allowed[url.pathname],data=await readFile(fileURLToPath(new URL('./public/'+file,import.meta.url)));
      res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'application/javascript':file.endsWith('.ttf')?'font/ttf':'text/css','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'",'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin'});res.end(data);
    }catch{json(res,500,{error:'Unable to load local interface'});}return;
  }
  json(res,404,{error:'Not found'});
});
setInterval(()=>void camera.tick(),1000).unref();
for(const name of ['SIGINT','SIGTERM'])process.on(name,async()=>{await camera.stop(camera.owner);server.close(()=>process.exit(0));});
server.listen(port,host,()=>console.log('BreatheQuest: '+origin+' (local only; camera off)'));
