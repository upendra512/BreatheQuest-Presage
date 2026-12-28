import {setupExplorer} from '/explorer.js';
import {REGIONS,makeDive,stepDive,navigationReadout} from '/dive-engine.js';
import {loadJournal,saveJournal,clearJournal,foundInRegion,totalLife,regionComplete,unlockedRegion,nextRegion} from '/journal.js';
import {ecosystemState,signalState} from '/ecosystem.js';
import {paintScenery} from '/scenery.js';
import {createWorldRenderer} from '/world3d.js';
import {LiveReceipt} from '/live-receipt.js';
import {LANDMARKS,mapLandmark,landmarkHint,TideHistory} from '/expedition.js';
import {OceanAudio} from '/ocean-audio.js';
import {ECHO_COURSES,echoStatus,echoPulse,ambientChannels,EchoDwell} from '/echo-course.js';
import {SWITCH_ACTIONS,SwitchScanner,SwitchTrial} from '/switch-access.js';
import {RECOVERY_ROUTES,RECOVERY_BOUNDS,createRecovery,movePilot,recoveryReadout,recoveryPing,stepRecovery,readRecoveries,saveRecoveries} from '/recovery.js';
const $=id=>document.getElementById(id),canvas=$('ocean'),ctx=canvas.getContext('2d');
const scene=canvas.closest('.scene'),worldRenderer=createWorldRenderer($('world3d'));
// Cockpit views share the same game state; no navigation reloads, camera starts,
 // signal collection or journal mutations happen merely by selecting a view.
const DECK_VIEWS={mission:'Dive control',atlas:'Expedition atlas',journal:'Field journal',sensors:'Signal console',settings:'Game settings'};
let activeDeck='mission';
function openDeck(view,{focusTab=false,scroll=false}={}){
 if(!Object.hasOwn(DECK_VIEWS,view))return;
 activeDeck=view;
 if(document.body.classList.contains('focus-dive')){$('focusDive').click();}
 for(const name of Object.keys(DECK_VIEWS)){
  const selected=name===view,tab=$('tab-'+name),panel=$('deck-'+name);
  tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;panel.hidden=!selected;
 }
 $('deckHeading').textContent=DECK_VIEWS[view];$('consoleScroll').scrollTop=0;
 if(focusTab)$('tab-'+view).focus();
 if(scroll&&matchMedia('(max-width:760px)').matches&&view!=='mission')$('deck-'+view).scrollIntoView({block:'start',behavior:'instant'});
}
for(const tab of document.querySelectorAll('.deck-nav [role=tab]')){
 tab.onclick=()=>openDeck(tab.dataset.view,{scroll:true});
 tab.onkeydown=e=>{
  const views=Object.keys(DECK_VIEWS);let i=views.indexOf(tab.dataset.view);
  if(e.key==='ArrowRight')i=(i+1)%views.length;else if(e.key==='ArrowLeft')i=(i+views.length-1)%views.length;else if(e.key==='Home')i=0;else if(e.key==='End')i=views.length-1;else if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.stopPropagation();return;}else return;
  e.preventDefault();e.stopPropagation();openDeck(views[i],{focusTab:true});
 };
}
document.querySelector('.brand').onclick=e=>{e.preventDefault();openDeck('mission');$('dive').scrollIntoView({block:'start',behavior:'instant'});};
$('headerStop').onclick=()=>$('stop').click();
let graphicsMode='',depthText='',discoveryUntil=0;
const mappedLandmarks=new Set(),history=new TideHistory(),audio=new OceanAudio();let transitionUntil=0;
$('focusDive').onclick=()=>{const active=document.body.classList.toggle('focus-dive');$('focusDive').setAttribute('aria-pressed',String(active));$('focusDive').textContent=active?'Exit focus':'Focus dive';$('dive').scrollIntoView({block:'start',behavior:'instant'});canvas.focus();};
function immersive(active){document.body.classList.toggle('immersive-dive',active);$('immersive').setAttribute('aria-pressed',String(active));$('immersive').textContent=active?'Exit immersive':'Immersive';if(active){$('dive').scrollIntoView({block:'start',behavior:'instant'});canvas.focus();}}
$('immersive').onclick=()=>immersive(!document.body.classList.contains('immersive-dive'));
$('exitImmersive').onclick=()=>immersive(false);
$('immersiveStop').onclick=()=>$('stop').click();
addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('immersive-dive'))immersive(false);});
$('audioToggle').onchange=async()=>{if(!await audio.setEnabled($('audioToggle').checked))$('audioToggle').checked=false;};
let token='',mode='standby',tide=0,live=false,samples=0,last=performance.now(),polling=false,requestId=0;
let onFreshnessLost=()=>{},lastStatusAt=-Infinity,quality='off',cameraState='idle',keyReady=false,highContrast=false;
let storage;try{storage=window.localStorage;}catch{}
let journal=loadJournal(storage),lastDiscovery=0;
function startDive(region){const d=makeDive(region);d.found=foundInRegion(journal,region);return d;}
let dive=startDive(0);
let recovery=null;const recoveryStates=new Map(),completedRecoveries=readRecoveries(storage);let recoveryUIKey='',radarAt=-Infinity,facing=1;
const echoProgress=Array(5).fill(0),echoDwell=new EchoDwell(),switchScanner=new SwitchScanner(2500);
let switchMode=false,highlight=-1,expanded=null,gestureTrial=null,gesturePassed=false,gestureArmed=false,lastGesture=null;
function renderEcho(){
 const e=echoStatus(dive.region,echoProgress[dive.region]);
 $('echoCount').textContent=echoProgress.filter(n=>n===3).length+' / 5 routes';
 $('echoSequence').replaceChildren(...e.sequence.map((tone,i)=>{
  const b=document.createElement('span');b.className=i<e.index?'echo-done':i===e.index?'echo-next':'';
  b.textContent=(i<e.index?'✓ ':i===e.index?'→ ':'')+tone;return b;
 }));
 $('echoMap').replaceChildren(...e.nodes.map(node=>{
  const b=document.createElement('span');b.textContent=node.tone+' · '+Math.round(node.depth*100)+'% depth';
  if(e.target===node)b.className='echo-target';return b;
 }));
 $('echoHint').textContent=e.complete?'Acoustic map reconstructed. Explore the next region.':'Locate '+e.target.tone+' at '+Math.round(e.target.depth*100)+'% depth, then chart.';
}
function chartEcho(){
 if(paused||recovery||!['live','practice'].includes(mode))return;
 const result=echoPulse(dive.region,echoProgress[dive.region],dive.depth,true);
 if(result.changed){echoDwell.reset();echoProgress[dive.region]=result.progress;audio.effect('discovery');renderEcho();$('sceneMsg').textContent=result.progress===3?'Acoustic map reconstructed!':'Echo relay charted.';}
 else{const e=echoStatus(dive.region,echoProgress[dive.region]);$('echoHint').textContent=e.complete?'Map already complete.':'Not in range. Steer toward '+e.target.tone+' ('+Math.round(e.target.depth*100)+'%).';}
}
$('echoPulse').onclick=chartEcho;
function setSwitch(active){
 switchMode=active;highlight=-1;switchScanner.reset(performance.now());$('switchDeck').hidden=!active;
 $('switchToggle').setAttribute('aria-pressed',String(active));$('switchToggle').textContent=active?'Exit switch scan':'Enable switch scan';
 if(!active)gestureArmed=false;
 if(active&&document.body.classList.contains('immersive-dive'))immersive(false);$('immersive').disabled=active;
 if(active){if(!['practice','live'].includes(mode)){$('practice').click();}$('switchActions').replaceChildren(...SWITCH_ACTIONS.map(name=>{const el=document.createElement('span');el.textContent=name;return el;}));$('switchActivate').focus();}
}
$('switchToggle').onclick=()=>setSwitch(!switchMode);
$('switchInterval').onchange=()=>{switchScanner.setInterval(Number($('switchInterval').value));switchScanner.reset(performance.now());highlight=-1;};
function scanTick(now){
 if(!switchMode)return;
 const i=switchScanner.tick(now);if(i===highlight)return;highlight=i;
 for(const [j,e] of [...$('switchActions').children].entries())e.classList.toggle('selected',j===i);
 $('switchActivate').textContent='Activate · '+SWITCH_ACTIONS[i];$('switchActivate').setAttribute('aria-label','Activate '+SWITCH_ACTIONS[i]);
}
function selectSwitch(){
 if(!switchMode)return;
 const i=highlight<0?switchScanner.tick(performance.now()):highlight,active=!paused&&['practice','live'].includes(mode);
 if(i===0&&active)dive.depth=Math.max(.13,dive.depth-.035*Number($('speed').value));
 else if(i===1&&active)dive.depth=Math.min(.87,dive.depth+.035*Number($('speed').value));
 else if(i===2&&active)ping();
 else if(i===3)$('pause').click();
 else if(i===4&&!$('next').disabled)$('next').click();
 else if(i===5&&active)chartEcho();
 else if(i===6&&['live','connecting'].includes(mode))$('stop').click();
 else if(i===7)setSwitch(false);
 else if((i===8||i===9)&&active){const dir=i===8?-1:1;dive.x=movePilot(dive.x,dir,.05,Number($('speed').value));dive.x=movePilot(dive.x,dir,.05,Number($('speed').value));facing=dir; if(recovery)recovery.elapsed=0;}
}
$('switchActivate').onclick=selectSwitch;
function clearGesture(){expanded=null;gestureTrial=null;gesturePassed=false;gestureArmed=false;lastGesture=null;$('gestureStatus').textContent='Camera switch is experimental. Keyboard switch is always available.';}
function renderExpanded(now=performance.now()){
 const enabled=$('sensorProfile').value==='ecosystem';
 $('expandedPanel').hidden=!enabled;
 const e=expanded;
 $('rateChannel').textContent=e&&Number.isFinite(e.rateTexture)?'Live · ripple spacing':'Unavailable';
 $('pulseChannel').textContent=e&&Number.isFinite(e.pulseTempo)?'Live · glow cadence':'Unavailable';
 $('talkChannel').textContent=e?.talking===true?'Speaking · assist paused':e?.talking===false?'Live · clear':'Unavailable';
 $('blinkChannel').textContent=e?.gestureReady?'Live · ready':'Unavailable';
 $('gestureTrial').disabled=!live||!e?.gestureReady||!!gestureTrial;
 if(gestureTrial){const t=gestureTrial.state(now);if(t.done){gesturePassed=t.passed;gestureTrial=null;$('gestureStatus').textContent='Trial: '+t.hits+'/3 intentional · '+t.unintended+' unintended. '+(t.passed?'Eligible to enable camera switch.':'Use keyboard switch or retry.');}else $('gestureStatus').textContent=(t.prompt?'If comfortable, deliberately close and release your eyes once.':'Rest naturally; no deliberate gesture.')+' · '+(t.hits)+'/3 · '+t.unintended+' unintended';}
 $('gestureArm').disabled=!live||!e?.gestureReady||!gesturePassed||!!gestureTrial;
 $('gestureArm').setAttribute('aria-pressed',String(gestureArmed));$('gestureArm').textContent=gestureArmed?'Disable camera switch':'Enable tested camera switch';
}
$('gestureTrial').onclick=()=>{if(!live||!expanded?.gestureReady)return;gesturePassed=false;gestureArmed=false;gestureTrial=new SwitchTrial(performance.now());renderExpanded();};
$('gestureArm').onclick=()=>{if(!live||!expanded?.gestureReady||!gesturePassed)return;gestureArmed=!gestureArmed;if(gestureArmed){setSwitch(true);$('switchInterval').value='4000';switchScanner.setInterval(4000);switchScanner.reset(performance.now());}renderExpanded();};
$('sensorProfile').onchange=()=>{clearGesture();renderExpanded();};
function receiveExpanded(s,now){
 expanded=live&&s.profile==='ecosystem'&&s.expanded&&typeof s.expanded==='object'?s.expanded:null;
 if(!expanded?.gestureReady&&expanded?.talking!==true){gesturePassed=false;gestureArmed=false;if(gestureTrial)gestureTrial.observe(now,null,false);}
 const id=expanded?.gesture;
 if(Number.isSafeInteger(id)&&id!==lastGesture){lastGesture=id;
  if(gestureTrial)gestureTrial.observe(now,id,expanded.gestureReady===true);
  else if(gestureArmed&&switchMode&&!document.hidden&&[canvas,$('switchActivate')].includes(document.activeElement)&&expanded.gestureReady===true&&now-switchScanner.start>=800&&now-switchScanner.start<switchScanner.interval-350)selectSwitch();
 }else if(gestureTrial)gestureTrial.observe(now,null,expanded?.gestureReady===true);
 renderExpanded(now);
}

let pingAt=-Infinity,paused=false,steer=0,lateral=0, keys=new Set(), reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
$('reduced').checked=reduced;$('reduced').onchange=()=>reduced=$('reduced').checked;
$('contrast').onchange=()=>{highContrast=$('contrast').checked;document.body.classList.toggle('high-contrast',highContrast);};
function visit(region){
 if(!unlockedRegion(journal,region))return;
 setRecovery(false);
 echoDwell.reset();dive=startDive(region);transitionUntil=performance.now()+1300;$('worldTransitionName').textContent=REGIONS[region].name;$('worldTransition').hidden=reduced;pingAt=-Infinity;discoveryUntil=0;$('discoveryToast').hidden=true;$('sceneMsg').textContent='Welcome to '+REGIONS[region].name+'.';renderJournal();canvas.focus();
}
function renderMap(){
 const count=REGIONS.filter((_,i)=>regionComplete(journal,i)).length;
 $('worldCount').textContent=count+' / '+REGIONS.length+' surveyed';
 for(const [i,r] of REGIONS.entries()){
   const b=document.createElement('button'),n=foundInRegion(journal,i).size;
   b.className='world-tile'+(dive.region===i?' selected':'');b.dataset.region=String(i);b.disabled=!unlockedRegion(journal,i);
   b.setAttribute('aria-label',r.name+', '+n+' of '+r.life.length+' discoveries'+(b.disabled?', locked':''));
   b.setAttribute('aria-current',dive.region===i?'location':'false');
   const thumb=document.createElement('span'),details=document.createElement('span'),top=document.createElement('strong'),bottom=document.createElement('small');
   thumb.className='world-thumb';thumb.setAttribute('aria-hidden','true');details.className='world-details';
   b.style.setProperty('--tile-accent',r.accent);top.textContent=r.name;
   bottom.textContent=b.disabled?'Locked · complete previous region':n===r.life.length?'Survey complete':n+' / '+r.life.length+' discovered';
   details.append(top,bottom);if(completedRecoveries.has(i)){const medal=document.createElement('span');medal.className='recovered-mark';medal.textContent='✓ Recovery complete';details.append(medal);}
   b.append(thumb,details);b.onclick=()=>visit(i);$('worldMap').append(b);
 }
}
function renderJournal(){
 renderEcho();
 $('worldMap').replaceChildren();renderMap();
 $('landmarkObjective').textContent=LANDMARKS[dive.region].description;$('landmarkCount').textContent=mappedLandmarks.size+' / 5 mapped';$('certificate').disabled=journal.size!==totalLife;
 const colors=REGIONS[dive.region].palette;scene.style.setProperty('--water-top',colors[0]);scene.style.setProperty('--water-mid',colors[1]);scene.style.setProperty('--water-bottom',colors[2]);scene.style.setProperty('--sector-accent',REGIONS[dive.region].accent);
 $('worldSubtitle').textContent=REGIONS[dive.region].subtitle;$('panelLocation').textContent=REGIONS[dive.region].name;
 $('missionText').textContent=REGIONS[dive.region].mission;

 $('sector').textContent='0'+(dive.region+1)+' / '+REGIONS[dive.region].name.toUpperCase();
 $('discoveries').textContent=dive.found.size+' / '+REGIONS[dive.region].life.length+' discoveries';
 $('total').textContent=journal.size+' / '+totalLife;
 $('launchCount').textContent=String(journal.size).padStart(2,'0')+' / '+totalLife;
 $('expeditionProgress').max=totalLife;$('expeditionProgress').value=journal.size;
 $('expeditionStatus').textContent=journal.size===totalLife?'Expedition complete! Every lifeform is in your field journal.':(totalLife-journal.size)+' lifeforms left to discover across five worlds.';
 $('journal').replaceChildren(...REGIONS[dive.region].life.map((p,i)=>{
   const li=document.createElement('li'),found=journal.has(dive.region+':'+i);
   const name=document.createElement('strong'),note=document.createElement('span');
   name.textContent=found?p.name:'UNSURVEYED';note.textContent=found?p.note:'Use sonar to find this lifeform.';
   li.className=found?'found':'unknown';li.dataset.specimen=String(i);li.style.setProperty('--specimen',p.c);
   const thumb=document.createElement('canvas');thumb.className='specimen-thumb';thumb.width=110;thumb.height=110;thumb.setAttribute('aria-hidden','true');
   const art=thumb.getContext('2d');if(art){art.scale(2,2);if(found){creature(i,27,24,p.c,0,true,dive.region,art);}else{art.strokeStyle='#698b8c';art.setLineDash([2,4]);art.beginPath();art.arc(27,27,16,0,Math.PI*2);art.stroke();art.setLineDash([]);art.fillStyle='#a0b9b9';art.font='bold 22px Barlow,sans-serif';art.textAlign='center';art.fillText('?',27,34);}}
   li.append(thumb,name,note);if(found){const id=document.createElement('small');id.textContent='SPECIMEN '+String(dive.region*5+i+1).padStart(2,'0');li.append(id);}return li;
 }));
 $('next').disabled=!regionComplete(journal,dive.region);
 $('next').textContent=dive.region===REGIONS.length-1?'Return to Lumen Reef':'Explore '+REGIONS[dive.region+1].name;
}
$('next').onclick=()=>visit(nextRegion(journal,dive.region));
$('clearJournal').onclick=()=>{pingAt=-Infinity;journal.clear();mappedLandmarks.clear();echoProgress.fill(0);echoDwell.reset();recoveryStates.clear();completedRecoveries.clear();saveRecoveries(storage,completedRecoveries);setRecovery(false);clearJournal(storage);dive=startDive(0);renderJournal();$('sceneMsg').textContent='Discovery journal reset.';};
$('certificate').onclick=()=>{if(journal.size!==totalLife)return;const card=document.createElement('canvas');card.width=1200;card.height=700;const c=card.getContext('2d'),g=c.createLinearGradient(0,0,1200,700);g.addColorStop(0,'#0a2637');g.addColorStop(1,'#172142');c.fillStyle=g;c.fillRect(0,0,1200,700);c.strokeStyle='#75eacc';c.lineWidth=4;c.strokeRect(30,30,1140,640);c.fillStyle='#75eacc';c.font='bold 24px sans-serif';c.fillText('BREATHEQUEST  /  THE LIVING TIDE',76,95);c.fillStyle='#f3fff5';c.font='bold 69px sans-serif';c.fillText('EXPEDITION COMPLETE',76,200);c.font='34px sans-serif';c.fillText('25 lifeforms  •  5 worlds surveyed',76,260);REGIONS.forEach((r,i)=>{c.fillStyle=r.accent;c.fillRect(76,310+i*54,15,35);c.font='24px sans-serif';c.fillText(r.name,105,336+i*54);});c.fillStyle='#cfdee8';c.font='20px sans-serif';c.fillText('Fictional field journal · no biometric data · generated locally',76,630);card.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='breathequest-expedition.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},'image/png');};
const specks=Array.from({length:145},(_,i)=>({x:((i*73+13)%173)/173,y:((i*59+21)%163)/163,r:1+(i%5)*.25}));
function resize(){const d=Math.min(devicePixelRatio,2);canvas.width=canvas.clientWidth*d;canvas.height=canvas.clientHeight*d;ctx.setTransform(d,0,0,d,0,0);}resize();addEventListener('resize',resize);if(typeof ResizeObserver==='function')new ResizeObserver(resize).observe(canvas);
function renderTideChart(){
 const c=$('tideChart'),p=c.getContext('2d'),w=c.width,h=c.height;
 c.dataset.samples=String(history.points.length);p.clearRect(0,0,w,h);p.fillStyle='#071621';p.fillRect(0,0,w,h);p.strokeStyle='#284653';p.lineWidth=1;
 for(let x=0;x<w;x+=w/8){p.beginPath();p.moveTo(x,0);p.lineTo(x,h);p.stroke();}
 p.beginPath();p.moveTo(0,h/2);p.lineTo(w,h/2);p.stroke();
 if(history.points.length){p.strokeStyle='#85ffe1';p.lineWidth=2;p.beginPath();history.points.forEach((v,i)=>{const x=(w-4)-(history.points.length-1-i)*(w-8)/(history.limit-1),y=h/2-v*(h*.39);i?p.lineTo(x,y):p.moveTo(x,y);});p.stroke();}
 $('tidePhase').textContent=live?(Math.abs(tide)<.02?'NEUTRAL':tide>0?'DOWNWARD':'UPWARD'):'OFFLINE';
 $('calibrationInfo').textContent=live?'Validated SDK-derived current · transient, not a vital reading.':mode==='live'||mode==='connecting'?'Calibration / waiting for fresh validated signal. Breathe normally.':'No live signal. No medical measurements.';
}
function updateUI(){scene.dataset.mode=mode;$('headerStop').hidden=!['live','connecting'].includes(mode);$('cockpitSignal').textContent=live?'LIVE':mode==='live'||mode==='connecting'?'WAITING':'OFFLINE';$('cockpitSignal').dataset.live=String(live);$('quickDive').firstElementChild.textContent=mode==='practice'?'Manual dive':mode==='live'||mode==='connecting'?'Switch to manual':'Launch dive';if(!live){history.clear();clearGesture();}renderExpanded();$('sensorProfile').disabled=['live','connecting'].includes(mode);$('echoPulse').disabled=!!recovery||paused||!['live','practice'].includes(mode)||echoProgress[dive.region]===3;renderTideChart();$('immersiveSignal').textContent=live?'LIVE TIDE':mode==='live'||mode==='connecting'?'SIGNAL WAITING':'CAMERA OFF';$('immersiveStop').hidden=!['live','connecting'].includes(mode); $('source').textContent=mode==='live'?(live?'LIVE SMARTSPECTRA':'WAITING FOR SIGNAL'):mode==='connecting'?'CONNECTING CAMERA':mode==='practice'?'CAMERA OFF · PRACTICE':'CAMERA OFF';$('source').dataset.mode=mode==='live'&&live?'live':['live','connecting'].includes(mode)?'waiting':'off';$('mode').textContent=mode.toUpperCase();$('quality').textContent=['live','connecting'].includes(mode)?signalState({state:cameraState,quality,live}):'OFF';$('samples').textContent=mode==='live'?String(samples):'—';$('meter').style.width=((tide+1)*50)+'%';$('stop').disabled=!['live','connecting'].includes(mode);$('pointer').style.top=(dive.depth*100)+'%';$('discoveries').textContent=dive.found.size+' / '+REGIONS[dive.region].life.length+' discoveries';}
let receipt=null;
onFreshnessLost=()=>{receipt?.interrupt(performance.now());showReceipt();};
function showReceipt(){
 $('receiptPanel').hidden=!receipt;
 $('receiptOpt').disabled=['live','connecting'].includes(mode);
 if(!receipt)return;
 const r=receipt.report(performance.now());
 $('receiptStatus').textContent=!r.completed?'Observing this session locally':r.validatedPolls?'Session ended · '+r.endReason.replaceAll('-',' '):'No validated live signal observed · '+r.endReason.replaceAll('-',' ');
 $('receiptSamples').textContent=String(r.acceptedSampleCountLastObserved);
 $('receiptLive').textContent=r.observedValidatedSeconds.toFixed(1)+'s';
 $('receiptChanges').textContent=String(r.renderedCurrentChangesObserved);
 $('receiptFallbacks').textContent=String(r.neutralFallbackTransitionsObserved);
 $('receiptDownload').disabled=!r.completed;
 $('receiptClear').disabled=!r.completed;
}
function endReceipt(reason,target=receipt){if(target&&target===receipt){target.finish(performance.now(),reason);showReceipt();}}
$('receiptClear').onclick=()=>{if(receipt?.end){receipt=null;showReceipt();}};
$('receiptDownload').onclick=()=>{if(!receipt?.end)return;const blob=new Blob([JSON.stringify(receipt.report(performance.now()),null,2)+'\n'],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='breathequest-live-observation.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
async function post(path){const r=await fetch('/api/'+path,{method:'POST',signal:path==='status'?AbortSignal.timeout(3000):path==='stop'?AbortSignal.timeout(5000):undefined,headers:{'x-session-token':token,...(path==='start'&&$('consent').checked?{'x-camera-consent':'yes','x-sensor-profile':$('sensorProfile').value}:{})}});const v=await r.json();if(!r.ok)throw Error(v.error);return v;}
async function session(){const r=await fetch('/api/session',{signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error('Unable to issue consent session');const s=await r.json();if(typeof s.token!=='string')throw Error('Invalid consent session');token=s.token;keyReady=Boolean(s.ready);$('keyStatus').textContent=keyReady?'Developer key configured · camera off':'Practice ready · live key not configured';if(!s.ready)$('hint').textContent='Practice is ready. To use live mode, set PRESAGE_API_KEY in the terminal.';}
session().catch(()=>{$('hint').textContent='Server unavailable. Restart the local app.'});
async function stopCamera(){const target=receipt;++requestId;live=false;tide=0;samples=0;mode='standby';quality='off';cameraState='idle';$('lease').textContent='No active session';updateUI();if(token){try{await post('stop');endReceipt('stop-confirmed',target);return true;}catch{$('hint').textContent='Stop request could not be confirmed. Camera lease will expire.';endReceipt('stop-unconfirmed',target);return false;}}endReceipt('stop-unconfirmed',target);return true;}
$('camera').onclick=async()=>{if(['live','connecting'].includes(mode))return;if(!$('consent').checked){$('hint').textContent='Please read and enable camera consent first.';return;}if(!token){$('hint').textContent='Local server unavailable.';return;}$('camera').disabled=true;mode='connecting';cameraState='starting';quality='warming';receipt=$('receiptOpt').checked?new LiveReceipt(performance.now()):null;lastStatusAt=-Infinity;showReceipt();const request=++requestId;updateUI();try{const s=await post('start');if(request!==requestId)return;if(!$('consent').checked||s.state==='idle'){await stopCamera();return;}mode='live';cameraState=s.state;canvas.focus();$('hint').textContent='Camera session started. Breathe normally.';$('sceneMsg').textContent='Waiting for live camera signal…';}catch(e){if(request===requestId){mode='standby';$('hint').textContent=e.message;endReceipt('start-failed');if($('sensorProfile').value==='ecosystem')$('hint').textContent+=' Try Chest only.';}}finally{$('camera').disabled=false;showReceipt();updateUI();}};
$('stop').onclick=async()=>{if(await stopCamera())$('hint').textContent='Camera stopped. Signal buffer cleared.';$('consent').checked=false;};
$('practice').onclick=async()=>{if(['live','connecting'].includes(mode))await stopCamera();mode='practice';canvas.focus();tide=0;live=false;$('hint').textContent='Practice mode uses manual steering only. No camera or synthetic biometric data.';$('sceneMsg').textContent='Explore the reef using the arrow controls.';updateUI();};
$('quickDive').onclick=()=>{openDeck('mission');$('practice').click();$('dive').scrollIntoView({block:'start',behavior:reduced?'instant':'smooth'});};
$('liveSetup').onclick=()=>{openDeck('sensors',{scroll:true});$('consent').focus();$('consent').scrollIntoView({block:'center',behavior:reduced?'instant':'smooth'});};
const explorer=setupExplorer({
 signal:()=>{const v=ecosystemState({live:live&&mode==='live',tide,reduced,strength:Number($('strength').value)});const extra=ambientChannels(expanded,v.source==='live'&&Number($('strength').value)>0,reduced);return {live:v.source==='live',flow:v.flow,illumination:v.illumination,session:['live','connecting'].includes(mode),...extra};},
 settings:()=>({reduced,quality:$('graphicsQuality').value,speed:Number($('speed').value),assist:$('assist').checked&&expanded?.talking!==true}),
 stopSignal:()=>$('stop').click(),
 onOpen:()=>{keys.clear();steer=0;lateral=0;audio.update({depth:dive.depth,steer:0,horizontal:0,active:false});},
 onClose:()=>{keys.clear();steer=0;lateral=0;}
});
$('explorerLaunch').onclick=()=>explorer.open(dive.region);


function pilotPosition(){return {x:dive.x,y:dive.depth};}
function setRecovery(enable){
 if(enable){if(!recoveryStates.has(dive.region))recoveryStates.set(dive.region,createRecovery(dive.region));recovery=recoveryStates.get(dive.region);if(mode==='standby')$('practice').click();}
 else{if(recovery)recovery.elapsed=0;recovery=null;}
 $('standardMission').hidden=!!recovery;$('recoveryPanel').hidden=!recovery;$('next').hidden=!!recovery;
 $('surveyMode').setAttribute('aria-pressed',String(!recovery));$('recoveryToggle').setAttribute('aria-pressed',String(!!recovery));
 $('pilotReadout').hidden=!recovery;scene.dataset.recovery=String(!!recovery);recoveryUIKey='';radarAt=-Infinity;
 if(recovery){$('sceneMsg').textContent='Recovery sortie · follow the bearing and pulse sonar.';renderRecovery(performance.now(),true);}
}
$('surveyMode').onclick=()=>{setRecovery(false);$('sceneMsg').textContent='Life survey selected. Explore the reef.';canvas.focus();};
$('recoveryToggle').onclick=()=>{setRecovery(true);canvas.focus();};
$('recoveryReplay').onclick=()=>{recoveryStates.set(dive.region,createRecovery(dive.region));setRecovery(true);canvas.focus();};
function renderRecovery(now,force=false){
 if(!recovery)return;
 const r=RECOVERY_ROUTES[recovery.region],read=recoveryReadout(recovery,pilotPosition());
 const status=read.complete?'Sortie complete':read.dock?'Return to dock':read.visible?'Contact located':'Awaiting sonar';
 const values={recoveryTitle:r.name,recoveryCount:completedRecoveries.size+' / 5',recoveryBearing:read.bearing,recoveryRange:read.range,recoveryAction:status,pilotReadout:'EAST '+Math.round(dive.x*100)};
 for(const [id,value] of Object.entries(values))if($(id).textContent!==value)$(id).textContent=value;
 $('recoveryProgress').value=read.complete?100:read.progress;$('recoveryReplay').hidden=!read.complete;
 const hint=read.complete?'Recovery logged. Replay or return to the life survey.':paused?'Paused — resume when ready.':read.dock?'Navigate to the survey dock, then release steering to upload.':read.visible?(read.inRange?'In contact range — release steering to recover.':'Approach the located instrument using W A S D or the helm.'):(read.range==='Sonar range'?'Signal nearby — pulse sonar to locate the instrument.':'Follow '+read.bearing+' and pulse sonar when in range.');
 if($('recoveryHint').textContent!==hint)$('recoveryHint').textContent=hint;
 const key=recovery.region+':'+read.index+':'+read.visible+':'+read.complete;
 if(key!==recoveryUIKey){recoveryUIKey=key;
 $('recoverySteps').replaceChildren(...[...r.contacts,r.dock].map((p,i)=>{const li=document.createElement('li'),name=document.createElement('span'),state=document.createElement('b');name.textContent=p.label;li.dataset.state=i<read.index||read.complete?'done':i===read.index?'active':'pending';state.textContent=li.dataset.state==='done'?'RECOVERED':li.dataset.state==='active'?(read.visible?'LOCATED':'SEARCH'):'—';if(i===3&&read.complete)state.textContent='DOCKED';li.append(name,state);return li;}));}
 if(!force&&(now-radarAt<90||activeDeck!=='mission'))return;radarAt=now;
 const c=$('recoveryRadar'),g=c.getContext('2d'),w=c.width,h=c.height;g.clearRect(0,0,w,h);
 g.fillStyle='#07191a';g.fillRect(0,0,w,h);g.strokeStyle='#23453e';g.lineWidth=1;
 for(let i=1;i<6;i++){g.beginPath();g.moveTo(w*i/6,0);g.lineTo(w*i/6,h);g.stroke();}for(let i=1;i<4;i++){g.beginPath();g.moveTo(0,h*i/4);g.lineTo(w,h*i/4);g.stroke();}
 const px=dive.x*w,py=dive.depth*h;g.strokeStyle='#40675f';g.setLineDash([3,4]);g.beginPath();g.ellipse(px,py,.27*w,.27*h,0,0,Math.PI*2);g.stroke();g.setLineDash([]);
 if(read.visible&&read.target){const x=read.target.x*w,y=read.target.y*h;g.strokeStyle='#e4c07b';g.setLineDash([4,4]);g.beginPath();g.moveTo(px,py);g.lineTo(x,y);g.stroke();g.setLineDash([]);g.fillStyle='#e4c07b';g.fillRect(x-4,y-4,8,8);}
 g.save();g.translate(px,py);g.rotate(facing<0?Math.PI:0);g.fillStyle='#a7ffe3';g.beginPath();g.moveTo(7,0);g.lineTo(-5,-4);g.lineTo(-2,0);g.lineTo(-5,4);g.closePath();g.fill();g.restore();
}

function ping(){
 if(paused||!['practice','live'].includes(mode))return;
 pingAt=performance.now();audio.effect('sonar');
 if(recovery){const located=recoveryPing(recovery,pilotPosition(),true);$('sceneMsg').textContent=located?'Contact acquired — approach the instrument.':recovery.complete?'Sortie complete.':recoveryReadout(recovery,pilotPosition()).visible?'Contact already located.':'No contact in sonar range. Follow the bearing.';renderRecovery(performance.now(),true);canvas.focus();return;}
 if(mapLandmark(mappedLandmarks,dive.region,dive.depth,true)){$('landmarkCount').textContent=mappedLandmarks.size+' / 5 mapped';$('sceneMsg').textContent=LANDMARKS[dive.region].name+' mapped!';audio.effect('discovery');canvas.focus();return;}
 const n=navigationReadout(dive);
 $('sceneMsg').textContent=n.state==='complete'?'Sector surveyed. Explore the atlas.':n.direction==='hold'?'Sonar contact — stay at this depth to scan.':'Sonar contact — steer '+n.direction+'.';
 canvas.focus();
}
$('ping').onclick=ping;
$('pause').onclick=()=>{paused=!paused;pingAt=-Infinity;keys.clear();steer=0;lateral=0;$('pause').setAttribute('aria-pressed',String(paused));$('pause').textContent=paused?'Resume exploration':'Pause exploration';$('sceneMsg').textContent=paused?'Exploration paused. Stop camera separately if desired.':'Exploration resumed.';};
$('restart').onclick=()=>{pingAt=-Infinity;dive=startDive(dive.region);if(recovery)recovery.elapsed=0;renderJournal();$('sceneMsg').textContent=recovery?'Pilot recentered. Continue recovery.':'New dive. Explore the reef.';updateUI();};
$('consent').onchange=()=>{if(!$('consent').checked&&['live','connecting'].includes(mode))void stopCamera();};
addEventListener('keydown',e=>{if(explorer.active())return;if(e.code==='Space'&&switchMode&&document.activeElement===canvas){e.preventDefault();if(!e.repeat)selectSwitch();return;}if(e.code==='Space'&&document.activeElement===canvas){e.preventDefault();if(!e.repeat)ping();return;}if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','s','a','d','W','S','A','D'].includes(e.key)&&!['INPUT','SUMMARY','SELECT','TEXTAREA'].includes(document.activeElement?.tagName)){e.preventDefault();keys.add(e.key.toLowerCase());}});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>{keys.clear();steer=0;lateral=0;});
for(const [id,v] of [['up',-1],['down',1]]){const b=$(id);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);steer=v;};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>steer=0;b.onclick=e=>{if(!paused&&e.detail===0&&['practice','live'].includes(mode))dive.depth=Math.max(.13,Math.min(.87,dive.depth+v*.065*Number($('speed').value)));};}
for(const [id,v] of [['left',-1],['right',1]]){const b=$(id);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);lateral=v;facing=v;};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>lateral=0;b.onclick=e=>{if(!paused&&e.detail===0&&['practice','live'].includes(mode)){dive.x=movePilot(movePilot(dive.x,v,.05,Number($('speed').value)),v,.05,Number($('speed').value));facing=v;if(recovery)recovery.elapsed=0;}};}
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();steer=0;lateral=0;$('audioToggle').checked=false;void audio.setEnabled(false);if(['live','connecting'].includes(mode))void stopCamera();}});
addEventListener('pagehide',()=>{if(token&&['live','connecting'].includes(mode))fetch('/api/stop',{method:'POST',headers:{'x-session-token':token},keepalive:true}).catch(()=>{});});
setInterval(async()=>{if(!['live','connecting'].includes(mode)||polling)return;polling=true;const request=requestId;try{const s=await post('status');if(request!==requestId||!['live','connecting'].includes(mode))return;lastStatusAt=performance.now();if(s.state==='idle'){if(mode==='connecting')return;mode='standby';endReceipt('server-idle');live=false;tide=0;samples=0;quality='off';cameraState='idle';$('consent').checked=false;$('hint').textContent=s.hint;$('lease').textContent='Session ended';}else{cameraState=s.state;quality=s.quality;live=s.live===true&&s.quality==='live'&&Number.isFinite(s.tide)&&s.state==='measuring';tide=live?s.tide*($('invertTide').checked?-1:1):0;receiveExpanded(s,lastStatusAt);history.update({live,tide});samples=Number.isSafeInteger(s.samples)&&s.samples>=0?s.samples:0;const effect=ecosystemState({live,tide,reduced,strength:Number($('strength').value)});receipt?.observe(lastStatusAt,s,effect.flow);showReceipt();$('hint').textContent=s.hint;$('lease').textContent=s.secondsRemaining+'s remaining · SDK '+(s.sdkVersion||'starting');if(!paused&&!recovery&&Date.now()-lastDiscovery>3500)$('sceneMsg').textContent=live?'Your live signal animates the ocean current.':'Live signal not ready. Manual steering remains available.';}}catch{if(request!==requestId)return;live=false;tide=0;samples=0;quality='off';cameraState='idle';receipt?.interrupt(performance.now());showReceipt();$('hint').textContent='Connection lost. Camera lease will expire.';}finally{polling=false;updateUI();}},450);
function circle(x,y,r,color,target=ctx){target.beginPath();target.arc(x,y,r,0,Math.PI*2);target.fillStyle=color;target.fill();}
function line(points,color,width){ctx.beginPath();for(let i=0;i<points.length;i++)i?ctx.lineTo(...points[i]):ctx.moveTo(...points[i]);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
function reef(x,y,h,col,target=ctx){target.save();target.translate(x,y);for(let j=0;j<7;j++){let a=(j-3)*.42;target.beginPath();target.moveTo(0,0);target.quadraticCurveTo(Math.sin(a)*h*.5,-h*.45,Math.sin(a)*h,-h*(.6+Math.cos(a)*.4));target.strokeStyle=col;target.lineWidth=3+(j%2)*2;target.stroke();circle(Math.sin(a)*h,-h*(.6+Math.cos(a)*.4),3,col,target);}target.restore();}
function creature(i,x,y,c,t,lit,region,target=ctx){
 target.save();target.translate(x,y+Math.sin(t+i)*5);target.globalAlpha=lit?1:.5;target.shadowColor=c;target.shadowBlur=lit?18:5;target.fillStyle=c;target.strokeStyle=c;target.lineWidth=1.8;
 if(i===0){ // jelly: bell and independently swaying fronds
  target.beginPath();target.ellipse(0,-2,13,11,0,Math.PI,2*Math.PI);target.lineTo(13,3);target.quadraticCurveTo(0,9,-13,3);target.closePath();target.fill();
  for(let j=-2;j<=2;j++){target.beginPath();target.moveTo(j*4,5);target.bezierCurveTo(j*4+Math.sin(t+j)*7,12,j*4-5,16,j*4+Math.sin(t-j)*5,22);target.stroke();}
 }else if(i===1){ // manta silhouette
  target.beginPath();target.moveTo(-25,0);target.quadraticCurveTo(-8,-19,0,-6);target.quadraticCurveTo(8,-19,25,0);target.quadraticCurveTo(8,15,0,6);target.quadraticCurveTo(-8,15,-25,0);target.fill();
  target.beginPath();target.moveTo(0,6);target.quadraticCurveTo(3,19,Math.sin(t)*7,25);target.stroke();
 }else if(i===2){ // coral branches
  reef(0,13,24,c,target);
 }else if(i===3){ // pearl cluster
  for(let j=0;j<6;j++){let a=j*Math.PI/3;circle(Math.cos(a)*11,Math.sin(a)*8,5,c,target);}circle(0,0,7,'#f1fff4',target);
 }else{ // radial bloom
  for(let j=0;j<9;j++){target.save();target.rotate(j*Math.PI*2/9+t*.08);target.beginPath();target.ellipse(8,0,10,3,0,0,Math.PI*2);target.fill();target.restore();}circle(0,0,6,'#ddffff',target);
 }
 // Each biome gives its specimens a distinct anatomical detail, drawn in the
 // same canvas without shipping external art or using personal signals.
 target.globalAlpha=lit?.88:.44;target.shadowBlur=0;target.lineWidth=1.2;target.strokeStyle='#eafff6';target.fillStyle='#eafff6';
 if(region===1){for(let j=0;j<4;j++)circle(Math.cos(j*1.57)*8,Math.sin(j*1.57)*4,1.3,'#fff4da',target);}
 if(region===2){target.beginPath();target.moveTo(-9,0);target.lineTo(0,-9);target.lineTo(9,0);target.lineTo(0,9);target.closePath();target.stroke();}
 if(region===3){target.beginPath();for(let j=0;j<6;j++){const a=j*Math.PI/3;j?target.lineTo(Math.cos(a)*7,Math.sin(a)*7):target.moveTo(Math.cos(a)*7,Math.sin(a)*7);}target.closePath();target.stroke();}
 if(region===4){target.setLineDash([1,3]);target.beginPath();target.arc(0,0,13+(i%2)*4,0,Math.PI*2);target.stroke();target.setLineDash([]);}
 target.restore();
}
// Shaded, original submersible sprite: lens, skids, metal hull and beam.
function paintSubmersible(ctx,x,y,active,t,contrast){
 ctx.save();ctx.translate(x,y);
 const size=ctx.canvas.clientWidth<500?.85:1.18;ctx.scale(size,size);
 if(active){const cone=ctx.createLinearGradient(28,0,155,0);cone.addColorStop(0,'#bcffdf55');cone.addColorStop(1,'#90ffed00');ctx.fillStyle=cone;ctx.beginPath();ctx.moveTo(31,-5);ctx.lineTo(155,-43);ctx.lineTo(155,43);ctx.lineTo(31,5);ctx.closePath();ctx.fill();}
 ctx.shadowColor='#000';ctx.shadowBlur=12;ctx.shadowOffsetY=5;
 const hull=ctx.createLinearGradient(0,-21,0,20);hull.addColorStop(0,'#f9e1a1');hull.addColorStop(.24,'#e0ad49');hull.addColorStop(.55,'#a7652a');hull.addColorStop(1,'#4b3327');
 ctx.fillStyle=hull;ctx.strokeStyle='#f7ca6a';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(0,0,35,19,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.shadowOffsetY=0;
 ctx.fillStyle='#c77e30';ctx.strokeStyle='#f3cb80';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(-17,-3,7,15,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#213b4a';ctx.strokeStyle='#86a6af';ctx.lineWidth=1.3;ctx.beginPath();ctx.roundRect(-30,-10,10,20,3);ctx.fill();ctx.stroke();ctx.fillStyle='#314552';ctx.beginPath();ctx.moveTo(-30,-5);ctx.lineTo(-46,-15);ctx.lineTo(-46,14);ctx.lineTo(-30,6);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.strokeStyle='#1b3442';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-18,15);ctx.lineTo(-23,25);ctx.lineTo(20,25);ctx.lineTo(25,15);ctx.stroke();ctx.strokeStyle='#b67a42';ctx.lineWidth=1;ctx.stroke();
 const lens=ctx.createRadialGradient(4,-7,2,8,0,15);lens.addColorStop(0,'#d9fff6');lens.addColorStop(.25,'#43c2c9');lens.addColorStop(.65,'#1e6379');lens.addColorStop(1,'#0b233c');ctx.strokeStyle='#67472e';ctx.lineWidth=4;ctx.fillStyle=lens;ctx.beginPath();ctx.ellipse(10,-2,17,14,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle='#e9ce8d';ctx.lineWidth=1;ctx.stroke();for(let j=0;j<8;j++){const a=j*Math.PI/4;ctx.fillStyle='#ead6ae';ctx.beginPath();ctx.arc(10+Math.cos(a)*18.2,-2+Math.sin(a)*15.2,.8,0,Math.PI*2);ctx.fill();}ctx.fillStyle='#e6fff966';ctx.beginPath();ctx.ellipse(5,-8,7,3,-.5,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#162d3d';ctx.beginPath();ctx.roundRect(-12,-24,18,7,3);ctx.fill();ctx.fillStyle='#dca657';ctx.fillRect(-6,-29,3,5);ctx.fillStyle=contrast?'white':'#baffea';ctx.shadowColor='#79ffcb';ctx.shadowBlur=12;ctx.beginPath();ctx.arc(31,1,4,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
 ctx.fillStyle='#283d42';ctx.fillRect(-31,5,13,2);ctx.fillStyle='#edbd66';ctx.fillRect(-30,3,12,1);ctx.fillStyle='#f5d898';ctx.font='700 8px Space, sans-serif';ctx.textAlign='center';ctx.fillText('BQ',-11,5);
 if(active){for(let i=0;i<3;i++){ctx.strokeStyle='#a9f7ec44';ctx.lineWidth=1;ctx.beginPath();ctx.arc(-51-i*8-(t*12%7),Math.sin(t*3+i)*5,2+i,0,Math.PI*2);ctx.stroke();}}
 ctx.restore();
}
function updateObjective(active){
 const n=navigationReadout(dive,{active});
 const title=n.state==='complete'?'SECTOR SURVEYED':paused?'EXPEDITION PAUSED':n.state==='scanning'?'CONTACT ACQUIRED':n.state==='seeking'?(n.direction==='up'?'ASCEND TO CONTACT':'DESCEND TO CONTACT'):'BEGIN YOUR SURVEY';
 const desc=n.state==='complete'?'Select your next destination in the atlas.':paused?'Resume whenever you are ready.':n.state==='scanning'?'Hold your position, not your breath.':n.state==='seeking'?'Steer toward the nearest undiscovered lifeform.':'Choose manual controls or connect a live tide.';
 const values={objectiveTitle:title,objectiveText:desc,scanPercent:n.progress+'%'};
 for(const [id,value] of Object.entries(values))if($(id).textContent!==value)$(id).textContent=value;
 $('scanProgress').value=n.progress;$('ping').disabled=!active;
 const sonar=n.state==='complete'?'All lifeforms discovered in this reef.':n.state==='scanning'?'Sonar: lifeform nearby. Hold position to scan.':n.state==='seeking'?'Sonar: swim '+n.direction+' toward the next lifeform.':'Sonar inactive.';
 if($('sonar').textContent!==sonar)$('sonar').textContent=sonar;
 return n;
}
function draw(now){
 const dt=Math.min(.05,(now-last)/1000);last=now;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h){requestAnimationFrame(draw);return;}
 if(mode==='live'&&live&&now-lastStatusAt>1800){live=false;tide=0;quality='warming';onFreshnessLost();$('hint').textContent='Waiting for fresh SDK status. Manual steering is available.';updateUI();}
 if(explorer.active()){requestAnimationFrame(draw);return;}
 scanTick(now);
 const active=!paused&&['practice','live'].includes(mode),life=REGIONS[dive.region].life;
 $('echoPulse').disabled=!!recovery||!active||echoProgress[dive.region]===3;
 const m=(keys.has('arrowup')||keys.has('w')?-1:0)+(keys.has('arrowdown')||keys.has('s')?1:0)+steer;
 const horizontal=(keys.has('arrowleft')||keys.has('a')?-1:0)+(keys.has('arrowright')||keys.has('d')?1:0)+lateral;
 audio.update({depth:dive.depth,steer:m,horizontal,active});
 if(active&&horizontal){dive.x=movePilot(dive.x,horizontal,dt,Number($('speed').value));facing=Math.sign(horizontal);}
 if(active&&recovery){const event=stepRecovery(recovery,pilotPosition(),dt,{active,moving:!!(m||horizontal)});if(event){audio.effect(event==='complete'?'dock':'recovery');lastDiscovery=Date.now();$('sceneMsg').textContent=event==='complete'?'Recovery sortie complete — data logged.':'Instrument recovered. Follow the next bearing.';if(event==='complete'){completedRecoveries.add(dive.region);saveRecoveries(storage,completedRecoveries);renderJournal();}discoveryUntil=now+3400;$('discoveryName').textContent=event==='complete'?'RECOVERY COMPLETE':RECOVERY_ROUTES[dive.region].contacts[recovery.index-1].label;$('discoveryToast').hidden=false;}}
 if(recovery&&!active)stepRecovery(recovery,pilotPosition(),dt,{active:false});
 stepDive(dive,{dt,steer:m,tide,live,active,assist:$('assist').checked&&expanded?.talking!==true,speed:Number($('speed').value),strength:Number($('strength').value),handsFree:$('handsFree').checked,scan:!recovery});
 if(echoDwell.step(dive.region,echoProgress[dive.region],dive.depth,dt,active&&!recovery&&$('autoEcho').checked))chartEcho();
 const landmark=LANDMARKS[dive.region],landmarkMsg=landmarkHint(mappedLandmarks,dive.region,dive.depth);if($('landmarkInfo').textContent!==landmarkMsg)$('landmarkInfo').textContent=landmarkMsg;if(transitionUntil&&now>transitionUntil){$('worldTransition').hidden=true;transitionUntil=0;}
 const subY=dive.depth,discovered=dive.found,scanProgress=dive.progress;
 const nav=updateObjective(active);if(recovery)renderRecovery(now);
 if(dive.newFinds.length){for(const i of dive.newFinds){journal.add(dive.region+':'+i);audio.effect('discovery');lastDiscovery=Date.now();discoveryUntil=now+3400;$('discoveryName').textContent=life[i].name;$('discoveryToast').hidden=false;$('sceneMsg').textContent='Discovered: '+life[i].name+(discovered.size===life.length?' — '+REGIONS[dive.region].name+' complete!':'');}dive.newFinds=[];saveJournal(storage,journal);renderJournal();}
 if(discoveryUntil&&now>discoveryUntil){$('discoveryToast').hidden=true;discoveryUntil=0;}
 const t=reduced||paused?0:now/1000;
 const effects=ecosystemState({live:live&&mode==='live',tide,reduced,strength:Number($('strength').value)});
 const effectText=effects.source==='live'?(Math.abs(effects.flow)<.02?'Neutral':effects.flow>0?'Downward current':'Upward current'):'Neutral';
 const uiEffects={cockpitCurrent:effectText,flowEffect:effectText,lightEffect:effects.source==='live'&&!reduced&&effects.flow!==0?'Live modulation':'Ambient',creatureEffect:effects.source==='live'&&!reduced&&effects.flow!==0?'Live sway':'Ambient'};
 for(const [id,value] of Object.entries(uiEffects))if($(id).textContent!==value)$(id).textContent=value;
 const missionRead=recovery?recoveryReadout(recovery,pilotPosition()):null;
 const specimenArt=life.map((p,i)=>({kind:i,x:Math.max(90,w*p.x)/w+effects.creatureSway/w,y:p.y,color:p.c,lit:discovered.has(i)||Math.abs(subY-p.y)<.048&&active}));
 const beacons=missionRead?.visible&&missionRead.target?[{x:missionRead.target.x,y:missionRead.target.y,color:missionRead.dock?'#76ffe4':'#f9da92'}]:[];
 const rendered=Boolean($('graphics').checked&&worldRenderer?.render(REGIONS[dive.region].terrain,w,h,{time:t,depth:dive.depth,x:dive.x,steer:m,horizontal,facing,motion:!reduced&&!paused,flow:effects.flow,illumination:effects.illumination,quality:$('graphicsQuality').value,active,specimens:specimenArt,beacons}));
 const nextGraphics=rendered?'webgl':'compatibility';
 if(graphicsMode!==nextGraphics){graphicsMode=nextGraphics;scene.dataset.graphics=graphicsMode;$('rendererState').textContent=rendered?'3D OCEAN · WEBGL':'COMPATIBILITY · 2D';}
 const nextDepth=Math.round(dive.depth*100)+'% DEPTH';if(nextDepth!==depthText){depthText=nextDepth;$('depthReadout').textContent=depthText;}
 ctx.clearRect(0,0,w,h);
 if(!rendered){const g=ctx.createLinearGradient(0,0,0,h);const palette=REGIONS[dive.region].palette;g.addColorStop(0,palette[0]);g.addColorStop(.35,palette[1]);g.addColorStop(1,palette[2]);ctx.fillStyle=g;ctx.fillRect(0,0,w,h);paintScenery(ctx,w,h,REGIONS[dive.region],effects,t,highContrast);}
 if(!rendered)for(let i=0;i<5;i++){const ray=ctx.createLinearGradient(0,0,0,h*.78);ray.addColorStop(0,'rgba(174,247,231,'+(.075*effects.illumination)+')');ray.addColorStop(1,'rgba(142,245,226,0)');ctx.fillStyle=ray;ctx.beginPath();ctx.moveTo(w*(.08+i*.19),0);ctx.lineTo(w*(.14+i*.19),0);ctx.lineTo(w*(.55+i*.17),h*.78);ctx.lineTo(w*(.25+i*.17),h*.78);ctx.fill();}
 for(const p of ($('graphicsQuality').value==='low'?specks.slice(0,60):specks)){circle((((p.x*w+t*2+effects.particleDrift)%w+w)%w),p.y*h,p.r,'rgba(144,238,215,'+(.12+p.r*.05)+')');}
 for(let i=0;i<(rendered?(live?2:0):6);i++){let pts=[];for(let x=0;x<w;x+=12)pts.push([x,h*(.26+i*.10)+Math.sin(x*.009+t*.6+i)*10+effects.current]);line(pts,'rgba(124,240,216,'+(live?.13:.045)+')',1.3);}
 if(!rendered){const floor=ctx.createLinearGradient(0,h*.82,0,h);floor.addColorStop(0,'#163044');floor.addColorStop(1,'#050c19');ctx.fillStyle=floor;ctx.beginPath();ctx.moveTo(0,h);for(let x=0;x<=w+30;x+=30)ctx.lineTo(x,h*.92+Math.sin(x*.015)*14+Math.cos(x*.007)*20);ctx.lineTo(w,h);ctx.fill();
 for(let i=0;i<12;i++)reef(w*(i/11),h*.99,18+(i*37)%75,['#2c6264','#24515d','#52747b','#3f4765'][i%4]);}
 const ambient=ambientChannels(expanded,live&&mode==='live'&&Number($('strength').value)>0,reduced||paused);
 if(ambient.texture!==null){const spacing=18+ambient.texture*48;for(let n=1;n<6;n++){const y=(h*.13+n*spacing+t*7)%h;line([[w*.10,y],[w*.33,y+4],[w*.58,y],[w*.88,y+4]],'rgba(103,231,250,.10)',1.1);}}
 if(ambient.tempo!==null){const glow=.10+.12*(.5+.5*Math.sin(t*Math.PI*2*ambient.tempo));const g=ctx.createRadialGradient(w*.72,h*.46,0,w*.72,h*.46,w*.31);g.addColorStop(0,'rgba(125,170,255,'+glow+')');g.addColorStop(1,'rgba(125,170,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}
 const vignette=ctx.createRadialGradient(w*.5,h*.44,Math.min(w,h)*.22,w*.5,h*.44,Math.max(w,h)*.72);vignette.addColorStop(0,'#00000000');vignette.addColorStop(1,'#0307129c');ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
 for(let i=0;i<life.length;i++){
  const p=life[i],x=Math.max(90,w*p.x),y=h*p.y,near=!recovery&&Math.abs(subY-p.y)<.048&&active;
  if(near){line([[w*dive.x,h*subY],[x,y]],'rgba(137,255,228,.4)',1.4);}
  const lit=discovered.has(i)||near;if(!rendered)creature(i,x+effects.creatureSway,y,p.c,t,lit,dive.region);
  if(recovery)continue;
  if(!discovered.has(i)){ctx.beginPath();ctx.arc(x,y+Math.sin(t+i)*5,w<500?30:41,-Math.PI/2,-Math.PI/2+Math.PI*2*(near?scanProgress[i]:1));ctx.strokeStyle=near?p.c:'#517b8a';ctx.lineWidth=near?2:1;ctx.setLineDash(near?[]:[3,5]);ctx.stroke();ctx.setLineDash([]);}
  ctx.fillStyle=highContrast?'#ffffff':lit?p.c:'#94bcc7';ctx.font='12px Space, system-ui';ctx.textAlign='right';ctx.shadowColor='#021019';ctx.shadowBlur=5;ctx.fillText(discovered.has(i)?p.name:near?'Scanning…':'?',x-(w<500?31:45),y+4);ctx.shadowBlur=0;
 }
 const sx=w*dive.x,sy=h*subY;
 const echo=echoStatus(dive.region,echoProgress[dive.region]);
 if(active&&!recovery){ctx.save();ctx.textAlign='center';ctx.font='11px Space,system-ui';
  const points=echo.mapped.map((node,i)=>[w*(.49+i*.055),h*node.depth]);
  if(points.length>1){ctx.strokeStyle=echo.complete?'#a3ffe1':'#e6d5a1';ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=8;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],bend=effects.flow*38;ctx.bezierCurveTo(a[0]+45+bend,a[1],b[0]-45+bend,b[1],...b);}ctx.stroke();ctx.shadowBlur=0;}
  for(const node of echo.nodes){const mapped=echo.mapped.indexOf(node);if(mapped<0&&node!==echo.target)continue;const x=mapped>=0?points[mapped][0]:w*.56,y=h*node.depth;ctx.strokeStyle=mapped>=0?'#91f7d7':node===echo.target?'#f7d9a8':'#7b98aa';ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=node===echo.target||mapped>=0?2:1;ctx.beginPath();ctx.moveTo(x,y-7);ctx.lineTo(x+8,y);ctx.lineTo(x,y+7);ctx.lineTo(x-8,y);ctx.closePath();ctx.stroke();ctx.fillText(node.tone,x,y-11);}ctx.restore();}

 const lx=w*landmark.x,ly=h*landmark.depth,landmarkMapped=mappedLandmarks.has(dive.region);
 if(active&&!recovery){ctx.save();ctx.translate(lx,ly);ctx.strokeStyle=landmarkMapped?'#9df5d0':'#efc87d';ctx.lineWidth=1.4;ctx.setLineDash(landmarkMapped?[]:[3,5]);ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(12,0);ctx.lineTo(0,12);ctx.lineTo(-12,0);ctx.closePath();ctx.stroke();ctx.setLineDash([]);ctx.fillStyle=ctx.strokeStyle;ctx.font='10px Space,system-ui';ctx.textAlign='center';ctx.fillText(landmarkMapped?'MAPPED':'SONAR',0,23);ctx.restore();}

 if(active&&now-pingAt<1800&&!reduced){
  const phase=Math.max(0,Math.min(1,(now-pingAt)/1800));
  ctx.save();ctx.strokeStyle='rgba(143,255,221,'+(.75*(1-phase))+')';ctx.lineWidth=2;ctx.setLineDash([5,8]);
  ctx.beginPath();ctx.arc(sx,sy,20+phase*Math.max(w,h)*.6,0,Math.PI*2);ctx.stroke();ctx.restore();
 }
 if(active&&!recovery&&nav.index!==null&&now-pingAt<1800){
   const target=life[nav.index],tx=Math.max(90,w*target.x),ty=h*target.y;
   ctx.save();ctx.strokeStyle=highContrast?'white':'#93fff0';ctx.lineWidth=2;
   ctx.beginPath();ctx.arc(tx,ty,37,0,Math.PI*2);ctx.stroke();ctx.restore();
 }
 if(recovery&&missionRead?.visible&&missionRead.target){const target=missionRead.target,x=target.x*w,y=target.y*h;ctx.save();ctx.strokeStyle=missionRead.dock?'#9cfde0':'#f6d58c';ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=1.5;ctx.setLineDash([4,4]);ctx.beginPath();ctx.arc(x,y,32,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.font='700 12px Space,system-ui';ctx.textAlign='center';ctx.shadowColor='#00121b';ctx.shadowBlur=5;ctx.fillText(target.label,x,y-39);if(!rendered){ctx.fillRect(x-7,y-13,14,26);ctx.fillStyle='#193a40';ctx.fillRect(x-4,y-9,8,18);}if(missionRead.inRange){ctx.beginPath();ctx.arc(x,y,36,-Math.PI/2,-Math.PI/2+Math.PI*2*missionRead.progress/100);ctx.stroke();}ctx.restore();}
 if(!rendered){ctx.save();if(facing<0){ctx.translate(sx,0);ctx.scale(-1,1);ctx.translate(-sx,0);}paintSubmersible(ctx,sx,sy,active,t,highContrast);ctx.restore();}
 if(active){ctx.textAlign='center';ctx.fillStyle='rgba(211,255,240,.78)';ctx.font='11px Space, system-ui';ctx.fillText(recovery?'RECOVERY':live?'LIVE TIDE':'MANUAL',sx,sy+(w<500?38:54));}
 $('pointer').style.top=(dive.depth*100)+'%';requestAnimationFrame(draw);
}
renderJournal();updateUI();requestAnimationFrame(draw);
