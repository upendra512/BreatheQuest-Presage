// Original optional navigation puzzle: reconstruct a three-note acoustic map by
// visiting relay depths in the indicated order. No time limit or physiological target.
const tones=['Pearl','Indigo','Amber'];
const depths=[[.31,.68,.51],[.65,.23,.46],[.75,.39,.56],[.36,.72,.54],[.79,.52,.28]];
const sequences=[[2,0,1],[1,2,0],[0,2,1],[2,1,0],[1,0,2]];
export const ECHO_COURSES=depths.map((d,i)=>({nodes:d.map((depth,j)=>({depth,tone:tones[j]})),order:sequences[i]}));
export function echoStatus(region,progress=0){
 const course=ECHO_COURSES[region];if(!course)return null;
 const index=Math.min(3,Math.max(0,Number.isInteger(progress)?progress:0));
 return {mapped:course.order.slice(0,index).map(i=>course.nodes[i]),sequence:course.order.map(i=>course.nodes[i].tone),nodes:course.nodes,index,target:course.nodes[course.order[index]]??null,complete:index===3};
}
export function echoPulse(region,progress,depth,active){
 const info=echoStatus(region,progress);
 if(!active||!info||info.complete||!Number.isFinite(depth))return {progress,changed:false};
 const correct=Math.abs(depth-info.target.depth)<=.055;
 return {progress:correct?info.index+1:info.index,changed:correct};
}
// Non-medical, visual-only modulation. Missing/disabled/reduced channels stay neutral.
export function ambientChannels(expanded,enabled=true,reduced=false){
 const bounded=(x,lo,hi)=>Number.isFinite(x)?Math.max(lo,Math.min(hi,x)):null;
 return {texture:enabled&&!reduced?bounded(expanded?.rateTexture,.06,1):null,tempo:enabled&&!reduced?bounded(expanded?.pulseTempo,.35,2.5):null};
}

// Optional dwell interaction is based solely on vessel position. A keyboard,
// switch input or a live current can reach every relay.
export class EchoDwell{
 constructor(){this.reset();}
 reset(){this.key=null;this.elapsed=0;}
 step(region,progress,depth,dt,enabled){
  const e=echoStatus(region,progress),key=region+':'+progress;
  if(!enabled||!e?.target||!Number.isFinite(depth)||!Number.isFinite(dt)||Math.abs(depth-e.target.depth)>.045){this.reset();return false;}
  if(this.key!==key){this.reset();this.key=key;}
  this.elapsed+=Math.max(0,Math.min(.05,dt));
  if(this.elapsed<1.2)return false;this.reset();return true;
 }
}
