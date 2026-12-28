// Optional expedition objectives; manual exploration always wins. No biometrics
// or personal data are stored or needed to map landmarks.
export const LANDMARKS=[
 {name:'Reef beacon',description:'Map the nursery beacon with sonar.',depth:.46,x:.59},
 {name:'Bloom lantern',description:'Illuminate the twilight bloom with sonar.',depth:.31,x:.61},
 {name:'Prism arch',description:'Survey the crystal arch resonance.',depth:.58,x:.61},
 {name:'Sanctuary relay',description:'Read the submerged relay echo.',depth:.68,x:.62},
 {name:'Hadal obelisk',description:'Record the final deep-water landmark.',depth:.80,x:.61}
];
export function mapLandmark(mapped,region,depth,active){
 const target=LANDMARKS[region];
 if(!active||!target||mapped.has(region)||!Number.isFinite(depth)||Math.abs(depth-target.depth)>.09)return false;
 mapped.add(region);return true;
}
export function landmarkHint(mapped,region,depth){
 const t=LANDMARKS[region];if(!t||!Number.isFinite(depth))return 'No landmark selected.';
 return mapped.has(region)?t.name+' mapped':Math.abs(depth-t.depth)<=.09?'Landmark in range · pulse sonar':t.name+' · '+(depth>t.depth?'ascend':'descend')+' to map';
}
// Transient normalized game-current history. Never retain raw measurements or
// infer breathing rate, phase, medical state, or sensor accuracy.
export class TideHistory {
 constructor(limit=48){this.limit=Math.max(2,Math.min(120,limit));this.points=[];}
 update({live=false,tide=0}={}){
  if(!live||!Number.isFinite(tide)){this.clear();return;}
  this.points.push(Math.max(-1,Math.min(1,tide)));if(this.points.length>this.limit)this.points.shift();
 }
 clear(){this.points.length=0;}
}
