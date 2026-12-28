// Optional local, aggregate-only observation of the game/SDK integration.
// No raw samples, tide values, frames, identities, wall-clock dates or token
// are returned. "Observed" does not imply clinical accuracy or sensor uptime.
const ENDS=new Set(['stop-confirmed','server-idle','stop-unconfirmed','start-failed']);
const MAX_MS=120000;
export class LiveReceipt {
 constructor(now){if(!Number.isFinite(now))throw new TypeError('Monotonic time required');this.start=now;this.last=now;this.wasLive=false;this.first=null;this.liveMs=0;this.polls=0;this.livePolls=0;this.accepted=0;this.changes=0;this.fallbacks=0;this.previousEffect=null;this.end=null;}
 observe(now,status,flow=0){
  if(this.end||!Number.isFinite(now)||now<this.last)return;
  const valid=status?.state==='measuring'&&status.quality==='live'&&status.live===true&&Number.isSafeInteger(status.samples)&&status.samples>=8&&status.samples>=this.accepted&&Number.isFinite(status.tide);
  const n=status?.samples;
  if(Number.isSafeInteger(n)&&n>=this.accepted)this.accepted=n;
  this.polls++;
  const elapsed=now-this.last;
  // Do not infer uninterrupted signal through an unobserved interval.
  if(valid&&this.wasLive&&elapsed<=1200)this.liveMs+=elapsed;
  if(valid){
    this.livePolls++;
    if(this.first===null)this.first=now-this.start;
    // Count changes in rendered current direction, not breathing cycles.
    const effect=!Number.isFinite(flow)||Math.abs(flow)<.02?0:Math.sign(flow);
    if(this.wasLive&&elapsed<=1200&&this.previousEffect!==null&&effect!==this.previousEffect)this.changes++;
    this.previousEffect=effect;
  }else{
    if(this.wasLive)this.fallbacks++;
    this.previousEffect=null;
  }
  this.wasLive=valid;this.last=now;
 }
 interrupt(now){if(this.end||!Number.isFinite(now)||now<this.last)return;if(this.wasLive)this.fallbacks++;this.wasLive=false;this.previousEffect=null;this.last=now;}
 finish(now,reason){if(this.end)return;if(!ENDS.has(reason))throw new TypeError('Unknown completion reason');this.end={now:Number.isFinite(now)?Math.max(this.last,now):this.last,reason};this.previousEffect=null;this.wasLive=false;}
 report(now){
  const end=this.end?.now??Math.max(this.last,Number.isFinite(now)?now:this.last);
  const duration=Math.max(0,Math.min(MAX_MS,end-this.start));
  const seconds=ms=>Math.round(ms/100)/10;
  return {schema:'breathequest.live-observation.v1',source:'local UI observation of SmartSpectra SDK status; not independently authenticated',completed:!!this.end,endReason:this.end?.reason??'in-progress',durationSeconds:seconds(duration),observedValidatedSeconds:seconds(Math.min(duration,this.liveMs)),timeToFirstValidatedSeconds:this.first===null?null:seconds(Math.min(duration,this.first)),statusPolls:this.polls,validatedPolls:this.livePolls,acceptedSampleCountLastObserved:this.accepted,renderedCurrentChangesObserved:this.changes,neutralFallbackTransitionsObserved:this.fallbacks};
 }
}
