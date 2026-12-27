// Original recovery sorties add two-axis navigation and active sonar. The route
// contains only fictional game coordinates; no physiological values or timers.
const route=(name,points,dock)=>Object.freeze({name,contacts:Object.freeze(points.map(([label,x,y])=>Object.freeze({label,x,y}))),dock:Object.freeze({label:'Survey dock',x:dock[0],y:dock[1]})});
export const RECOVERY_ROUTES=Object.freeze([
 route('Nursery telemetry',[['Drift recorder',.22,.27],['Reef transponder',.71,.44],['Depth logger',.62,.76]],[.35,.57]),
 route('Garden blackbox',[['Light profiler',.73,.23],['Hydrophone',.26,.49],['Garden relay',.57,.76]],[.30,.66]),
 route('Crystal resonance',[['Resonance recorder',.63,.31],['Cavern relay',.26,.72],['Mineral logger',.76,.59]],[.42,.42]),
 route('Sanctuary archive',[['Archive capsule',.25,.57],['Survey anchor',.70,.77],['Inscription scan',.59,.24]],[.34,.38]),
 route('Abyss observatory',[['Vent monitor',.72,.74],['Pressure recorder',.23,.32],['Deep transponder',.67,.42]],[.35,.69])
]);
export const RECOVERY_STORAGE='breathequest.recovery.v1';
export const RECOVERY_BOUNDS=Object.freeze({left:.16,right:.82,top:.13,bottom:.87});
const SEARCH_RANGE=.27,CONTACT_RANGE=.062,DWELL=1.0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function createRecovery(region){
 if(!Number.isInteger(region)||!RECOVERY_ROUTES[region])throw RangeError('Unknown recovery route');
 return {region,index:0,located:false,elapsed:0,complete:false};
}
export function movePilot(x,horizontal,dt,speed=1){
 if(!Number.isFinite(x))x=.42;if(!Number.isFinite(horizontal))horizontal=0;if(!Number.isFinite(dt))dt=0;if(!Number.isFinite(speed))speed=1;
 return clamp(x+clamp(horizontal,-1,1)*clamp(dt,0,.05)*.35*clamp(speed,.5,1.5),RECOVERY_BOUNDS.left,RECOVERY_BOUNDS.right);
}
function targetOf(state){const r=RECOVERY_ROUTES[state?.region];return !r||state.complete?null:r.contacts[state.index]??r.dock;}
function distance(p,t){return t&&Number.isFinite(p?.x)&&Number.isFinite(p?.y)?Math.hypot(p.x-t.x,p.y-t.y):Infinity;}
function bearing(p,t){if(!Number.isFinite(distance(p,t)))return '—';
 const dx=t.x-p.x,dy=t.y-p.y;
 if(Math.hypot(dx,dy)<=CONTACT_RANGE)return 'In range';
 const h=Math.abs(dx)>.035?(dx<0?'W':'E'):'',v=Math.abs(dy)>.035?(dy<0?'N':'S'):'';
 return (v+h)||'Close';
}
export function recoveryReadout(state,pilot){
 const target=targetOf(state),dist=distance(pilot,target),dock=state.index===3&&!state.complete;
 return {target,visible:!!target&&(state.located||dock),bearing:bearing(pilot,target),range:dist<=CONTACT_RANGE?'Contact':dist<=SEARCH_RANGE?'Sonar range':'Distant',inRange:dist<=CONTACT_RANGE,progress:Math.round(clamp(state.elapsed/DWELL,0,1)*100),dock,complete:state.complete,index:state.index};
}
export function recoveryPing(state,pilot,active=true){
 const target=targetOf(state);
 if(!active||!target||state.index===3||state.located)return false;
 if(distance(pilot,target)>SEARCH_RANGE)return false;
 state.located=true;return true;
}
export function stepRecovery(state,pilot,dt,{active=true,moving=false}={}){
 if(!state||state.complete)return null;
 const target=targetOf(state),inRange=distance(pilot,target)<=CONTACT_RANGE;
 if(!active||moving||!Number.isFinite(dt)||!inRange||(!state.located&&state.index<3)){state.elapsed=0;return null;}
 state.elapsed=Math.min(DWELL,state.elapsed+clamp(dt,0,.05));
 if(state.elapsed+1e-9<DWELL)return null;
 state.elapsed=0;
 if(state.index===3){state.complete=true;return 'complete';}
 state.index++;state.located=false;return 'recovered';
}
export function readRecoveries(storage){
 try{const data=JSON.parse(storage?.getItem(RECOVERY_STORAGE)??'[]');return new Set(Array.isArray(data)?data.filter(n=>Number.isInteger(n)&&n>=0&&n<RECOVERY_ROUTES.length):[]);}catch{return new Set();}
}
export function saveRecoveries(storage,completed){
 try{storage?.setItem(RECOVERY_STORAGE,JSON.stringify([...completed].filter(n=>Number.isInteger(n)&&n>=0&&n<RECOVERY_ROUTES.length).sort((a,b)=>a-b)));}catch{}
}
