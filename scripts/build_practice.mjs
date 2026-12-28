// Make a fully offline, camera-free reviewer build from the existing game.
// Deliberately excludes live API code rather than pretending to have sensor data.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>readFileSync(resolve(root,'public',p),'utf8').replace(/\r\n?/g,'\n');
function replaceOnce(src,from,to){
  if(!src.includes(from)||src.indexOf(from)!==src.lastIndexOf(from))throw Error('Expected unique source: '+from.slice(0,100));
  return src.replace(from,to);
}
function bundle(path,variable,names,prelude=''){
  const code=read(path).replace(/^import .+;$/gm,'').replace(/^export /gm,'');
  return `const ${variable}=(()=>{\n${prelude}\n${code}\nreturn {${names.join(',')}};\n})();\n`;
}
const dive=['REGIONS','makeDive','stepDive','navigationReadout'];
const journal=['loadJournal','saveJournal','clearJournal','foundInRegion','totalLife','regionComplete','unlockedRegion','nextRegion'];
const ecosystem=['ecosystemState','signalState'];
const scenery=['paintScenery'];
const world=['createWorldRenderer','buildWorldGeometry','buildVesselGeometry','buildSpecimenGeometry'];
const ee=['createExplorer','pulseExplorer','stepExplorer','explorerReadout','EXPLORER_LIMITS'];
const er=['createExplorerRenderer','projectExplorer'];
const explorer=['setupExplorer'];
const expedition=['LANDMARKS','mapLandmark','landmarkHint','TideHistory'];
const audio=['OceanAudio'];
const echo=['ECHO_COURSES','echoStatus','echoPulse','ambientChannels','EchoDwell'];
const access=['SWITCH_ACTIONS','SwitchScanner','SwitchTrial'];
const recover=['RECOVERY_ROUTES','RECOVERY_BOUNDS','createRecovery','movePilot','recoveryReadout','recoveryPing','stepRecovery','readRecoveries','saveRecoveries'];
let script=bundle('dive-engine.js','diveModule',dive)
  +bundle('journal.js','journalModule',journal,'const {REGIONS}=diveModule;')
  +bundle('ecosystem.js','ecosystemModule',ecosystem)
  +bundle('scenery.js','sceneryModule',scenery)
  +bundle('world3d.js','worldModule',world)
  +bundle('explorer-engine.js','eeModule',ee)
  +bundle('explorer-renderer.js','erModule',er,'const {buildWorldGeometry,buildVesselGeometry,buildSpecimenGeometry}=worldModule;')
  +bundle('explorer.js','explorerModule',explorer,'const {REGIONS}=diveModule;const {'+ee+'}=eeModule;const {'+er+'}=erModule;')
  +bundle('expedition.js','expeditionModule',expedition)
  +bundle('ocean-audio.js','audioModule',audio)
  +bundle('echo-course.js','echoModule',echo)
  +bundle('switch-access.js','switchModule',access)
  +bundle('recovery.js','recoveryModule',recover)
  +`const {${dive}}=diveModule;\nconst {${journal}}=journalModule;\nconst {${ecosystem}}=ecosystemModule;\nconst {${scenery}}=sceneryModule;\nconst {${world}}=worldModule;\nconst {${explorer}}=explorerModule;\nconst {${expedition}}=expeditionModule;\nconst {${audio}}=audioModule;\nconst {${echo}}=echoModule;\nconst {${access}}=switchModule;\nconst {${recover}}=recoveryModule;\n`;
let game=read('game.js').replace(/^import .+;$/gm,'');
const begin=game.indexOf('let receipt=null;'),end=game.indexOf("$('quickDive').onclick=");
if(begin<0||end<=begin)throw Error('Live section boundary changed');
game=game.slice(0,begin)+`
$('keyStatus').textContent='Offline review · no setup required';
$('camera').disabled=true;$('consent').disabled=true;$('liveSetup').disabled=true;
$('practice').onclick=()=>{mode='practice';canvas.focus();tide=0;live=false;$('hint').textContent='Manual controls only. No camera or biometric data.';$('sceneMsg').textContent='Explore the reef using the arrow controls.';updateUI();};
`+game.slice(end);
game=game.split('\n').filter(line=>!line.startsWith("$('consent').onchange=")&&!line.startsWith("addEventListener('pagehide'")&&!line.startsWith('setInterval(async()=>')).join('\n');
game=replaceOnce(game,"if(['live','connecting'].includes(mode))void stopCamera();",'');
game=replaceOnce(game,'Exploration paused. Stop camera separately if desired.','Exploration paused.');
game=replaceOnce(game,'Choose manual controls or connect a live tide.','Launch your dive to begin the survey.');
if(/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|getUserMedia|stopCamera|post)\s*\(/.test(game)||/LiveReceipt|receiptPanel|receiptDownload|receiptOpt/.test(game))throw Error('Live API remains in practice code');
script+=game;
let html=read('index.html');
html=replaceOnce(html,'<title>BreatheQuest — The Living Tide</title>','<title>BreatheQuest — Camera-free review</title><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; font-src data:; img-src data:; connect-src \'none\'; media-src \'none\'; object-src \'none\'; base-uri \'none\'; form-action \'none\'">');
html=replaceOnce(html,'<div id="reviewMount"></div>','<div id="reviewMount"><div class="review-banner" role="note"><strong>CAMERA-FREE REVIEW BUILD</strong><span>No key or camera · <a href="https://dev.to/upendrasingh/breathequest-20-the-living-tide-an-ocean-that-moves-with-you-34cn">Original submitted live demo</a></span></div></div>');
html=replaceOnce(html,'Play without camera','Start expedition');
html=replaceOnce(html,'Choose manual dive or live camera setup.','Launch your dive to explore the reef.');
html=replaceOnce(html,'Choose manual controls or connect a live tide.','Launch your dive to begin the survey.');
html=html.replace(/<label class="consent receipt-opt">.*?<\/label>/,'');
html=html.replace(/<section class="receipt-panel".*?<\/section>/,'');
if(html.includes('receiptOpt')||html.includes('receiptPanel'))throw Error('Live summary remained in offline markup');

html=replaceOnce(html,'No camera access requested.','Offline practice only. Use W / S or the arrow controls, then release near a lifeform to scan.');
html=replaceOnce(html,'<summary>Consent &amp; data handling</summary>','<summary>Offline data handling</summary>');
html=html.replace(/<p>Camera starts only after consent.*?<\/p><a href="https:\/\/presagetech\.com\/legal\/privacy-policy"[^>]*>Presage privacy policy<\/a>/,'<p>This preview never requests a camera, connects to the SmartSpectra SDK, or sends measurements. The journal stores discovery identifiers in browser storage only, where supported. Reset journal clears those identifiers.</p>');
if(html.includes('Camera starts only after consent'))throw Error('Privacy text replacement failed');
let css=read('style.css');
for(const filename of ['barlow-condensed-bold.ttf','space-grotesk-regular.ttf']){
  const data=readFileSync(resolve(root,'public','fonts',filename)).toString('base64');
  css=replaceOnce(css,"url('/fonts/"+filename+"')","url('data:font/ttf;base64,"+data+"')");
}
css+=`\n.control .consent,#camera,#stop,#liveSetup,#headerStop,.settings-panel label:has(#assist),.settings-panel label:has(#strength),.sensor-profile,#expandedPanel,.settings-panel label:has(#handsFree),.settings-panel label:has(#invertTide),.tide-chart{display:none!important}.mode-actions #practice{width:100%;background:#a5e8c9;color:#112720;font-weight:700}.monitor .meter{opacity:.4}\n`;
html=replaceOnce(html,'<link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/biome-art.css">','<style>'+css+'\n'+read('biome-art.css')+'</style>');
const licenseText=['BARLOW-LICENSE.txt','SPACE-GROTESK-LICENSE.txt'].map(name=>read('fonts/'+name)).join('\n\n');
html=replaceOnce(html,'<script type="module" src="/game.js"></script>','<script type="text/plain" id="font-licenses">'+licenseText+'</script><script>\n'+script+'\n</script>');
mkdirSync(resolve(root,'review'),{recursive:true});
writeFileSync(resolve(root,'review','BreatheQuest_Practice.html'),html);
console.log('Built offline review/BreatheQuest_Practice.html ('+Buffer.byteLength(html)+' bytes)');
