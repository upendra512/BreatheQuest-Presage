// Free-roam simulation. Movement, sonar and discovery are independent of sensor access.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),axis=n=>Number.isFinite(n)?clamp(n,-1,1):0;
export const EXPLORER_LIMITS=Object.freeze({x:4.2,minY:-1.25,maxY:3.1,minZ:-39,maxZ:0});
const points=[[-.7,.65,-7],[3,1.75,-13],[-3,-.65,-20],[2.8,.9,-28],[-2.6,2.1,-35]];
export function createExplorer(region=0){
 if(!Number.isInteger(region)||region<0||region>4)throw RangeError('Unknown expedition');
 return {region,x:0,y:.6,z:-1,yaw:0,targets:points.map(([x,y,z],id)=>({id,x:region%2?-x:x,y:clamp(y+(region%3-1)*.23,-1,2.8),z})),found:new Set(),revealed:new Set(),elapsed:0,scanning:null,ping:0,cooldown:0,complete:false};
}
export const explorerDistance=(s,t)=>Math.hypot(t.x-s.x,t.y-s.y,t.z-s.z);
export function pulseExplorer(s){
 if(s.cooldown>0||s.complete)return 0;s.ping=1.7;s.cooldown=1.8;let count=0;
 for(const t of s.targets)if(!s.found.has(t.id)&&explorerDistance(s,t)<=13){s.revealed.add(t.id);count++;}return count;
}
export function stepExplorer(s,i={}){
 if(!Number.isFinite(i.dt)||i.active===false||s.complete)return null;
 const dt=clamp(i.dt,0,.05),f=axis(i.forward),t=axis(i.turn),v=axis(i.vertical),L=EXPLORER_LIMITS,rate=Number.isFinite(i.speed)?clamp(i.speed,.5,1.5):1;
 s.yaw=Math.atan2(Math.sin(s.yaw+t*dt*1.75),Math.cos(s.yaw+t*dt*1.75));
 s.x=clamp(s.x+Math.sin(s.yaw)*f*dt*4.3*rate,-L.x,L.x);s.z=clamp(s.z-Math.cos(s.yaw)*f*dt*4.3*rate,L.minZ,L.maxZ);
 const drift=i.live===true&&i.assist===true&&!v?axis(i.flow)*.24:0;s.y=clamp(s.y+v*dt*2.4*rate+drift*dt,L.minY,L.maxY);
 s.ping=Math.max(0,s.ping-dt);s.cooldown=Math.max(0,s.cooldown-dt);
 let near=null;for(const p of s.targets)if(!s.found.has(p.id)&&explorerDistance(s,p)<2.25){s.revealed.add(p.id);if(!near||explorerDistance(s,p)<explorerDistance(s,near))near=p;}
 if(!near||f||t||v){s.scanning=null;s.elapsed=0;return null;}if(s.scanning!==near.id){s.scanning=near.id;s.elapsed=0;}s.elapsed+=dt;if(s.elapsed<1.15)return null;
 s.found.add(near.id);s.elapsed=0;s.scanning=null;s.complete=s.found.size===s.targets.length;return near.id;
}
export function explorerReadout(s){
 const target=s.targets.filter(t=>!s.found.has(t.id)&&s.revealed.has(t.id)).sort((a,b)=>explorerDistance(s,a)-explorerDistance(s,b))[0]||null;
 return {target,distance:target?explorerDistance(s,target):null,deltaY:target?target.y-s.y:null,progress:s.elapsed/1.15,found:s.found.size,complete:s.complete};
}
