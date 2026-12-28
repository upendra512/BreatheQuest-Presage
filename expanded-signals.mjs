// Optional SDK channels. Only bounded game parameters and an ephemeral switch event
// cross the loopback boundary. No raw vital, facial data, recording or target scores.
export const SENSOR_PROFILES=['chest','ecosystem'];
export function requestedMetricTypes(type,profile='chest'){
 if(!SENSOR_PROFILES.includes(profile))throw Error('Unknown sensor profile');
 const names=profile==='chest'?['CHEST_BREATHING']:['CHEST_BREATHING','BREATHING_RATE','PULSE_RATE','BLINKING','TALKING'];
 if(names.some(name=>!Number.isInteger(type[name])))throw Error('SDK does not support requested profile');
 return names.map(name=>type[name]);
}
const tail=a=>Array.isArray(a)?a.at(-1):null;
const stamp=(x,ts)=>{const v=Number(x?.timestamp??ts);return Number.isSafeInteger(v)&&v>0?v:null;};
function numeric(a,ts){
 const x=tail(a),time=stamp(x,ts);
 if(!x)return undefined;
 return x?.stable===true&&Number.isFinite(x.value)&&x.value>0&&time!==null?{value:x.value,time}:null;
}
function detection(a,ts){
 const x=tail(a),time=stamp(x,ts);
 if(!x)return undefined;
 return x?.stable===true&&typeof x?.detected==='boolean'&&time!==null?{value:x.detected,time}:null;
}
export function extractExpanded(metrics,ts){
 return {rate:numeric(metrics?.breathing?.rate,ts),pulse:numeric(metrics?.cardio?.pulseRate,ts),blink:detection(metrics?.face?.blinking,ts),talk:detection(metrics?.face?.talking,ts)};
}
const clip=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
// Validation, per-channel freshness, unique timestamps, rest-before-gesture,
// continuous detection, release-to-fire and refractory period.
export class ExpandedSignals{
 constructor(clock=Date.now){this.clock=clock;this.reset();}
 reset(){this.valid=false;this.channels={};this.armed=false;this.started=null;this.event=null;this.serial=0;this.lastEvent=-Infinity;}
 validate(code){this.valid=code===0;if(!this.valid){this.channels={};this.armed=false;this.started=null;this.event=null;}}
 ingest(sample){
  if(!this.valid||!sample)return;
  const now=this.clock();
  for(const key of ['rate','pulse','talk','blink']){
   const value=sample[key],prev=this.channels[key];
   if(value===null){delete this.channels[key];if(key==='blink'||key==='talk'){this.armed=false;this.started=null;this.event=null;}continue;}
   if(!value||!Number.isSafeInteger(value.time)||value.time<=0||(prev&&value.time<=prev.time))continue;
   if((key==='rate'||key==='pulse')?(!Number.isFinite(value.value)||value.value<=0):typeof value.value!=='boolean')continue;
   this.channels[key]={...value,seen:now};
   if(key!=='blink')continue;
   const talk=this.channels.talk;
   if(!prev||now-prev.seen>250||value.time-prev.time>250000||!talk||now-talk.seen>1200||talk.value){
    this.armed=false;this.started=null;
   }
   if(!value.value){
    if(this.armed&&this.started!==null&&now-this.started>=420&&now-this.started<=1200&&now-this.lastEvent>=1500){
     this.event={id:++this.serial,seen:now};this.lastEvent=now;
    }
    this.armed=!!talk&&!talk.value&&now-talk.seen<=1200;this.started=null;
   }else if(this.armed&&this.started===null)this.started=now;
  }
  if(this.channels.talk?.value){this.armed=false;this.started=null;this.event=null;}
 }
 snapshot(){
  const now=this.clock(),fresh=(key,ms)=>this.valid&&this.channels[key]&&now-this.channels[key].seen<ms?this.channels[key]:null;
  const rate=fresh('rate',7000),pulse=fresh('pulse',7000),talk=fresh('talk',1200),blink=fresh('blink',1200);
  const ready=!!(blink&&talk&&!talk.value);
  if(!ready){this.armed=false;this.started=null;this.event=null;}
  return {rateTexture:rate?clip(rate.value/40,.06,1):null,pulseTempo:pulse?clip(pulse.value/60,.35,2.5):null,talking:talk?talk.value:null,gestureReady:ready,gesture:this.event&&ready&&now-this.event.seen<850?this.event.id:null};
 }
}
