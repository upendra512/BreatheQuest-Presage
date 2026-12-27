// Pure game rules: inputs are movement and optional validated tide, never breathing targets.
export const REGIONS=[
 {name:'Lumen Reef',subtitle:'Sunlit shallows',mission:'Catalog the reef nursery and its five lifeforms.',accent:'#71f2d2',terrain:'reef',palette:['#135b72','#10354e','#071a2f'],life:[
 {name:'Moon jelly',x:.76,y:.25,c:'#c3b6ff',note:'A floating lantern of the reef.'},
 {name:'Glass manta',x:.86,y:.72,c:'#75f1df',note:'A graceful glider in the current.'},
 {name:'Lantern coral',x:.66,y:.46,c:'#ffbc92',note:'A branching home for tiny fish.'},
 {name:'Pearl garden',x:.91,y:.36,c:'#d8f6d1',note:'A quiet cluster of shining pearls.'},
 {name:'Azure bloom',x:.72,y:.84,c:'#82bffa',note:'A fan of petals near the seabed.'}]},
 {name:'Midnight Garden',subtitle:'Living light',mission:'Survey the bioluminescent garden in the twilight zone.',accent:'#b7a3ff',terrain:'garden',palette:['#35275f','#19264d','#0b132b'],life:[
 {name:'Violet bell',x:.78,y:.19,c:'#d9aaff',note:'A glowing bell in the dusky deep.'},
 {name:'Ghost ray',x:.86,y:.64,c:'#9af5f1',note:'A pale silhouette crossing the dark water.'},
 {name:'Ember fan',x:.67,y:.39,c:'#ffad78',note:'A warm spark among the shadows.'},
 {name:'Star colony',x:.88,y:.53,c:'#ffefab',note:'A constellation tucked into the reef.'},
 {name:'Opal flower',x:.74,y:.79,c:'#a4bdff',note:'An iridescent bloom at the edge of the abyss.'}]},
 {name:'Crystal Caverns',subtitle:'Light beneath stone',mission:'Map the crystal chambers and their hidden inhabitants.',accent:'#7fe9ff',terrain:'cavern',palette:['#16435a','#153959','#06172b'],life:[
 {name:'Crystal medusa',x:.76,y:.25,c:'#9efbff',note:'A translucent fictional jelly shimmering beside the crystals.'},
 {name:'Prism skate',x:.85,y:.72,c:'#90c8ff',note:'A ray-like explorer gliding through the rocky arches.'},
 {name:'Quartz sponge',x:.65,y:.46,c:'#7fe9ff',note:'A branching sponge nestled near the stone.'},
 {name:'Sapphire snail',x:.88,y:.36,c:'#b1adff',note:'A tiny shelled creature of the cavern floor.'},
 {name:'Frost anemone',x:.73,y:.84,c:'#d2faff',note:'Pale tendrils gather drifting particles.'}]},
 {name:'Lost Sanctuary',subtitle:'Echoes of the past',mission:'Survey the life that has reclaimed the submerged ruins.',accent:'#ffca8b',terrain:'ruins',palette:['#315b62','#24424d','#10242f'],life:[
 {name:'Amber jelly',x:.77,y:.25,c:'#ffe4a6',note:'A warm glow among the submerged pillars.'},
 {name:'Temple ray',x:.86,y:.72,c:'#9de4ca',note:'A graceful visitor to the ancient archways.'},
 {name:'Guardian coral',x:.65,y:.46,c:'#ffa374',note:'Coral grows over fragments of the sanctuary.'},
 {name:'Mosaic colony',x:.89,y:.36,c:'#f6d4a5',note:'A little mosaic of living shells.'},
 {name:'Sunken lotus',x:.74,y:.84,c:'#ffbc9f',note:'A petal-shaped fictional inhabitant of the ruins.'}]},
 {name:'Abyssal Kingdom',subtitle:'Beyond the light',mission:'Complete the final survey of the deep-ocean refuge.',accent:'#ed9dff',terrain:'abyss',palette:['#231e53','#111d40','#050a1b'],life:[
 {name:'Nebula jelly',x:.77,y:.25,c:'#fabbff',note:'A luminous visitor in the dark water.'},
 {name:'Shadow manta',x:.86,y:.72,c:'#a5baff',note:'A glider whose edges shimmer against the darkness.'},
 {name:'Vent coral',x:.65,y:.46,c:'#ffb5a1',note:'A branching shelter near the thermal landscape.'},
 {name:'Comet colony',x:.90,y:.36,c:'#e8edff',note:'A constellation of tiny lights.'},
 {name:'Abyss crown',x:.74,y:.84,c:'#e5a7ff',note:'The final fictional lifeform of the expedition.'}]}
];
const clamp=(value,lo,hi)=>Math.max(lo,Math.min(hi,value));
export function makeDive(region=0){
 if(!Number.isInteger(region)||region<0||region>=REGIONS.length)throw RangeError('Unknown dive region');
 return {region,depth:.5,x:.42,progress:Array(REGIONS[region].life.length).fill(0),found:new Set(),newFinds:[]};
}
export function stepDive(dive,{dt,steer=0,tide=0,live=false,active=true,assist=true,speed=1,strength=1,handsFree=false,scan=true}){
 if(!Number.isFinite(dt)||!active)return;
 dt=clamp(dt,0,.05);steer=Number.isFinite(steer)?clamp(steer,-1,1):0;tide=Number.isFinite(tide)?clamp(tide,-1,1):0;
 speed=Number.isFinite(speed)?clamp(speed,.5,1.5):1;strength=Number.isFinite(strength)?clamp(strength,0,1):0;
 // Manual steering always takes precedence; drift is never a prerequisite for scanning.
 const drift=live&&assist&&steer===0?tide*(handsFree?.18:.045)*strength:0;
 dive.depth=clamp(dive.depth+dt*(steer*.32*speed+drift),.13,.87);
 if(!scan)return;
 for(const [i,p] of REGIONS[dive.region].life.entries()){
  if(dive.found.has(i))continue;
  const near=Math.abs(dive.depth-p.y)<.048;
  dive.progress[i]=near?Math.min(1,dive.progress[i]+dt/1.1):Math.max(0,dive.progress[i]-dt*.5);
  if(dive.progress[i]>=1){dive.found.add(i);dive.newFinds.push(i);}
 }
}

// Read-only gameplay navigation, derived exclusively from position and discoveries.
// No camera state, signal value, or biometric target is required.
export function navigationReadout(dive,{active=true}={}){
 if(!active)return {state:'standby',direction:'none',progress:0,index:null};
 const region=REGIONS[dive?.region];
 if(!region||!Number.isFinite(dive.depth)||!(dive.found instanceof Set))return {state:'standby',direction:'none',progress:0,index:null};
 const targets=region.life.map((p,index)=>({index,delta:p.y-dive.depth})).filter(p=>!dive.found.has(p.index));
 if(!targets.length)return {state:'complete',direction:'none',progress:100,index:null};
 const target=targets.reduce((a,b)=>Math.abs(a.delta)<=Math.abs(b.delta)?a:b);
 const near=Math.abs(target.delta)<.048;
 const p=dive.progress?.[target.index];
 return {state:near?'scanning':'seeking',direction:near?'hold':target.delta<0?'up':'down',
  progress:near&&Number.isFinite(p)?Math.round(clamp(p,0,1)*100):0,index:target.index};
}
