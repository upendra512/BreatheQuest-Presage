// Pure game rules: inputs are movement and optional validated tide, never breathing targets.
export const REGIONS=[
 {name:'Lumen Reef',palette:['#135b72','#10354e','#071a2f'],life:[
 {name:'Moon jelly',x:.76,y:.25,c:'#c3b6ff',note:'A floating lantern of the reef.'},
 {name:'Glass manta',x:.86,y:.72,c:'#75f1df',note:'A graceful glider in the current.'},
 {name:'Lantern coral',x:.66,y:.46,c:'#ffbc92',note:'A branching home for tiny fish.'},
 {name:'Pearl garden',x:.91,y:.36,c:'#d8f6d1',note:'A quiet cluster of shining pearls.'},
 {name:'Azure bloom',x:.72,y:.84,c:'#82bffa',note:'A fan of petals near the seabed.'}]},
 {name:'Midnight Garden',palette:['#35275f','#19264d','#0b132b'],life:[
 {name:'Violet bell',x:.78,y:.19,c:'#d9aaff',note:'A glowing bell in the dusky deep.'},
 {name:'Ghost ray',x:.86,y:.64,c:'#9af5f1',note:'A pale silhouette crossing the dark water.'},
 {name:'Ember fan',x:.67,y:.39,c:'#ffad78',note:'A warm spark among the shadows.'},
 {name:'Star colony',x:.88,y:.53,c:'#ffefab',note:'A constellation tucked into the reef.'},
 {name:'Opal flower',x:.74,y:.79,c:'#a4bdff',note:'An iridescent bloom at the edge of the abyss.'}]}
];
const clamp=(value,lo,hi)=>Math.max(lo,Math.min(hi,value));
export function makeDive(region=0){
 if(!Number.isInteger(region)||region<0||region>=REGIONS.length)throw RangeError('Unknown dive region');
 return {region,depth:.5,progress:Array(REGIONS[region].life.length).fill(0),found:new Set(),newFinds:[]};
}
export function stepDive(dive,{dt,steer=0,tide=0,live=false,active=true,assist=true}){
 if(!Number.isFinite(dt)||!active)return;
 dt=clamp(dt,0,.05);steer=Number.isFinite(steer)?clamp(steer,-1,1):0;tide=Number.isFinite(tide)?clamp(tide,-1,1):0;
 dive.depth=clamp(dive.depth+dt*(steer*.32+(live&&assist?tide*.045:0)),.13,.87);
 for(const [i,p] of REGIONS[dive.region].life.entries()){
  if(dive.found.has(i))continue;
  const near=Math.abs(dive.depth-p.y)<.048;
  dive.progress[i]=near?Math.min(1,dive.progress[i]+dt/1.1):Math.max(0,dive.progress[i]-dt*.5);
  if(dive.progress[i]>=1){dive.found.add(i);dive.newFinds.push(i);}
 }
}
