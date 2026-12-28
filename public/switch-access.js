// Single-input scanner for entertainment. It does not assess a medical condition
// and does not claim suitability as an assistive communication device.
export const SWITCH_ACTIONS=['Up','Down','Sonar','Pause / resume','Next region','Chart echo','Stop camera','End switch mode','Left','Right'];
export class SwitchScanner{
 constructor(interval=1800){this.setInterval(interval);this.reset();}
 setInterval(ms){this.interval=Number.isFinite(ms)?Math.max(900,Math.min(4000,ms)):1800;}
 reset(now=0){this.start=now;this.index=0;}
 tick(now){
  if(!Number.isFinite(now)||now<this.start)return this.index;
  const steps=Math.floor((now-this.start)/this.interval);
  if(steps){this.index=(this.index+steps)%SWITCH_ACTIONS.length;this.start+=steps*this.interval;}return this.index;
 }
}
// Deliberate validation of the optional camera switch. Each 4-second stage
// alternates rest and prompt. No biometric samples or events are retained afterward.
export class SwitchTrial{
 constructor(now){this.start=now;this.hits=new Set();this.unintended=0;this.last=null;this.failed=false;}
 state(now){
  const stage=Math.max(0,Math.floor((now-this.start)/4000)),done=stage>=6;
  return {done,prompt:!done&&stage%2===1,hits:this.hits.size,unintended:this.unintended,passed:done&&!this.failed&&this.hits.size===3&&this.unintended===0,stage};
 }
 observe(now,id,ready){
  const state=this.state(now);if(state.done)return;
  if(!ready){this.failed=true;return;}
  if(!Number.isSafeInteger(id)||id===this.last)return;
  this.last=id;
  if(!state.prompt||this.hits.has(state.stage))this.unintended++;
  else this.hits.add(state.stage);
 }
}
