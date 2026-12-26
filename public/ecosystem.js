// Maps the validated, normalized SDK input to non-medical visual parameters.
// Nothing in this function changes a score, unlocks, scan timing or rewards.
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function ecosystemState({live=false,tide=0,reduced=false,strength=1}={}){
 const input=live===true&&Number.isFinite(tide)?clamp(tide,-1,1):0;
 const amount=Number.isFinite(strength)?clamp(strength,0,1):0;
 const flow=reduced?0:input*amount;
 return {source:live===true&&Number.isFinite(tide)?'live':'neutral',flow,
  current:flow*26,particleDrift:flow*32,creatureSway:flow*9,
  illumination:1+(reduced?0:flow*.19)};
}
export function signalState({state='idle',quality='off',live=false}={}){
 if(state==='stopping')return 'STOPPING';
 if(state==='starting')return 'CONNECTING';
 if(live&&quality==='live')return 'VALIDATED';
 if(state==='idle')return 'OFF';
 return quality==='reposition'?'REPOSITION':'CALIBRATING';
}
