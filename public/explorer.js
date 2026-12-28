import {REGIONS} from '/dive-engine.js';
import {createExplorer,pulseExplorer,stepExplorer,explorerReadout,EXPLORER_LIMITS} from '/explorer-engine.js';
import {createExplorerRenderer,projectExplorer} from '/explorer-renderer.js';
const get=id=>document.getElementById(id);
export function setupExplorer({signal,settings,stopSignal,onOpen,onClose}){
 const dialog=get('explorerScreen'),canvas=get('explorerCanvas'),map=get('explorerMap'),ctx=map.getContext('2d'),keys=new Set(),held=new Map(),states=new Map();
 let renderer=null,state=null,raf=0,last=0,paused=false,failed=false,toastUntil=0,trigger=null;
 const keyMap={w:'forward',arrowup:'forward',s:'reverse',arrowdown:'reverse',a:'left',arrowleft:'left',d:'right',arrowright:'right',q:'rise',e:'sink'};
 const pressed=name=>[...keys].some(k=>keyMap[k]===name)||[...held.values()].some(v=>v===name);
 const value=(a,b)=>Number(pressed(a))-Number(pressed(b));
 const say=message=>{if(get('explorerMessage').textContent!==message)get('explorerMessage').textContent=message;};
 const resetInputs=()=>{keys.clear();held.clear();};
 function choose(region){
  if(!states.has(region))states.set(region,createExplorer(region));state=states.get(region);get('explorerRegion').value=String(region);get('explorerTitle').textContent=REGIONS[region].name;get('explorerSubtitle').textContent=REGIONS[region].subtitle;say('Pulse sonar to locate lifeforms. Approach and release controls to survey.');get('explorerToast').hidden=true;toastUntil=0;resetInputs();
 }
 function readout(read){
  get('explorerTarget').textContent=read.complete?'REGION SURVEYED':read.target?REGIONS[state.region].life[read.target.id].name+' · '+read.distance.toFixed(1)+' m · '+(Math.abs(read.deltaY)<.6?'level':read.deltaY>0?'rise':'descend'):'Sonar contacts unknown';
 }
 function pulse(){if(paused||failed||!state||state.cooldown>0)return;const n=pulseExplorer(state);readout(explorerReadout(state));if(state.ping>0)say(n?n+' lifeform contact'+(n===1?'':'s')+' located. Follow the radar.':'Sonar sweep — explore farther into the reef.');}
 function setPause(v){paused=v;resetInputs();get('explorerPause').textContent=v?'Resume':'Pause';get('explorerPause').setAttribute('aria-pressed',String(v));if(v)say('Dive paused. Stop camera separately if desired.');else if(state)say('Pulse sonar to locate lifeforms. Approach and release controls to survey.');}
 function drawMap(read){const w=map.width,h=map.height,L=EXPLORER_LIMITS;ctx.clearRect(0,0,w,h);ctx.fillStyle='#071c26bb';ctx.fillRect(0,0,w,h);const point=(x,z)=>[w*.5+x/(L.x*2)*w*.70,12+(-z)/(-L.minZ)*(h-24)];ctx.strokeStyle='#579c9a38';ctx.lineWidth=1;for(let z=0;z>=L.minZ;z-=5){const [,y]=point(0,z);ctx.beginPath();ctx.moveTo(8,y);ctx.lineTo(w-8,y);ctx.stroke();}
  for(const t of state.targets){if(!state.revealed.has(t.id)&&!state.found.has(t.id))continue;const [x,y]=point(t.x,t.z);ctx.fillStyle=state.found.has(t.id)?'#499789':'#fad49a';ctx.beginPath();ctx.arc(x,y,read.target?.id===t.id?5:3.5,0,Math.PI*2);ctx.fill();}
  const [x,y]=point(state.x,state.z);ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI-state.yaw);ctx.fillStyle='#aefff0';ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(5,5);ctx.lineTo(0,3);ctx.lineTo(-5,5);ctx.closePath();ctx.fill();ctx.restore();}
 function frame(now){
  if(!dialog.open)return;const dt=Math.min(.25,Math.max(0,(now-last)/1000));last=now;const config=settings(),sig=signal(),active=!paused&&!failed&&!document.hidden;
  let event=null;for(let r=dt;r>0;r-=.05){const result=stepExplorer(state,{dt:Math.min(.05,r),forward:value('forward','reverse'),turn:value('right','left'),vertical:value('rise','sink'),live:sig.live,flow:-sig.flow,assist:config.assist,speed:config.speed,active});if(result!==null)event=result;}
  if(active&&event!==null){get('explorerToast').textContent='Surveyed · '+REGIONS[state.region].life[event].name;get('explorerToast').hidden=false;toastUntil=now+3500;say(state.complete?'Survey complete. Choose another region or return to cockpit.':'Discovery logged. Pulse sonar for the next contact.');}
  if(now>toastUntil)get('explorerToast').hidden=true;const read=explorerReadout(state);canvas.dataset.position=[state.x,state.y,state.z].map(v=>v.toFixed(2)).join(',');
  get('explorerDepth').textContent=(32-state.y*3).toFixed(0)+' m';get('explorerHeading').textContent=String(Math.round((state.yaw*180/Math.PI+360)%360)).padStart(3,'0')+'°';get('explorerCount').textContent=read.found+' / 5';get('explorerProgress').value=read.found;
  get('explorerSignal').textContent=sig.live?'VALIDATED LIVE TIDE':sig.session?'SIGNAL WARMING':'MANUAL · CAMERA OFF';get('explorerSignal').dataset.live=String(sig.live);get('explorerStop').hidden=!sig.session;
  get('explorerCurrent').textContent=sig.live?(Math.abs(sig.flow)<.02?'Current neutral':sig.flow>0?'Current descending':'Current rising'):'Ambient current';get('explorerChannels').textContent=[sig.texture!==null?'Water texture':'',sig.tempo!==null?'Glow rhythm':''].filter(Boolean).join(' · ')||'Natural breathing · game effects';
  get('explorerScan').value=read.progress;get('explorerScan').hidden=state.scanning===null;readout(read);drawMap(read);
  if(!failed)try{const camera=renderer?.render(state,REGIONS[state.region].terrain,{time:now/1000,motion:!config.reduced&&!paused,flow:sig.flow,illumination:sig.illumination,texture:sig.texture,tempo:sig.tempo,quality:config.quality});
   if(!camera){failed=true;dialog.dataset.renderer='unavailable';say('3D renderer unavailable. Return to cockpit for the compatible game.');}
   else{dialog.dataset.renderer='webgl';const mark=get('explorerMarker'),p=read.target?projectExplorer(camera,[read.target.x,read.target.y+.9,read.target.z]):null;mark.hidden=!p;if(p){mark.style.left=p.x*100+'%';mark.style.top=p.y*100+'%';mark.textContent=REGIONS[state.region].life[read.target.id].name;}}
  }catch(error){console.warn('BreatheQuest Explorer render:',error?.message);failed=true;dialog.dataset.renderer='unavailable';say('3D renderer unavailable. Return to cockpit for the compatible game.');}
  raf=requestAnimationFrame(frame);
 }
 function close(){if(!dialog.open)return;cancelAnimationFrame(raf);resetInputs();dialog.close();document.body.classList.remove('exploring-3d');onClose();trigger?.focus();}
 function open(region){if(dialog.open)return;trigger=document.activeElement;onOpen();document.body.classList.add('exploring-3d');dialog.showModal();choose(region);setPause(false);try{if(!renderer)renderer=createExplorerRenderer(canvas);failed=!renderer;}catch(error){console.warn('Explorer initialization:',error?.message);failed=true;}dialog.dataset.renderer=failed?'unavailable':'pending';if(failed)say('3D renderer unavailable. Return to cockpit for the compatible game.');canvas.focus();last=performance.now();raf=requestAnimationFrame(frame);}
 get('explorerExit').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();close();});get('explorerPause').onclick=()=>setPause(!paused);get('explorerPing').onclick=pulse;get('explorerStop').onclick=stopSignal;get('explorerRegion').onchange=e=>choose(Number(e.target.value));get('explorerReplay').onclick=()=>{const r=state.region;states.delete(r);choose(r);};canvas.onclick=()=>canvas.focus();
 addEventListener('keydown',e=>{if(!dialog.open||['SELECT','INPUT','TEXTAREA'].includes(e.target?.tagName))return;const k=e.key.toLowerCase();if((e.code==='Space'||k===' ')&&e.target?.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)pulse();}if(Object.hasOwn(keyMap,k)){e.preventDefault();keys.add(k);}});
 addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',resetInputs);document.addEventListener('visibilitychange',resetInputs);
 for(const b of dialog.querySelectorAll('[data-pilot]')){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);held.set(e.pointerId,b.dataset.pilot);};b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>held.delete(e.pointerId);b.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();held.set('keyboard-'+b.dataset.pilot,b.dataset.pilot);}};b.onkeyup=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();held.delete('keyboard-'+b.dataset.pilot);}};b.onblur=()=>held.delete('keyboard-'+b.dataset.pilot);}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;dialog.dataset.renderer='unavailable';say('Graphics context lost. Return to cockpit.');});canvas.addEventListener('webglcontextrestored',()=>{renderer=null;try{renderer=createExplorerRenderer(canvas);failed=!renderer;}catch{failed=true;}});
 return {open,active:()=>dialog.open};
}
