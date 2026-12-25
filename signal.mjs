// Input processing for a game, not a clinical measurement or breathing target.
export class TideSignal {
  constructor(clock=Date.now) { this.clock=clock; this.reset(); }
  reset() { this.values=[];this.last=-Infinity;this.timestamp=-Infinity;this.count=0;this.valid=false;this.tide=0; }
  validate(code) { this.valid=code===0; if(!this.valid){this.values=[];this.last=-Infinity;this.tide=0;} }
  ingest(value, timestamp) {
    if(!this.valid || !Number.isFinite(value) || !Number.isFinite(timestamp) || timestamp<=this.timestamp) return false;
    if(this.clock()-this.last>=4000){this.values=[];this.tide=0;}
    this.timestamp=timestamp;this.last=this.clock();this.count++;
    this.values.push(value); if(this.values.length>72)this.values.shift();
    const ordered=[...this.values].sort((a,b)=>a-b);
    if(ordered.length<8){this.tide=0;return true;}
    const lo=ordered[Math.floor((ordered.length-1)*.10)],hi=ordered[Math.ceil((ordered.length-1)*.90)];
    // No arbitrary breath-rate interpretation. Flat or missing signal yields calm/neutral.
    const range=hi-lo;
    const usable=Number.isFinite(range)&&range>1e-7;
    const next=usable?Math.max(-1,Math.min(1,2*(value-lo)/range-1)):0;
    this.tide=usable?.7*this.tide+.3*next:0;return true;
  }
  snapshot() {
    const live=this.valid && this.values.length>=8 && this.clock()-this.last<4000;
    return {live,tide:live?this.tide:0,samples:this.count,quality:!this.valid?"reposition":live?"live":"warming"};
  }
}
export function extractChest(metrics) {
  const trace=metrics?.breathing?.upperTrace;
  return Array.isArray(trace)?trace.at(-1)?.value:undefined;
}
