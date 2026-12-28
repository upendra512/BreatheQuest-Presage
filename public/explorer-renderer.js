// World-space rendering with shared perspective/depth, original procedural geometry.
import {buildWorldGeometry,buildVesselGeometry,buildSpecimenGeometry} from './world3d.js';
const waterColors=[[.027,.21,.29],[.075,.075,.22],[.023,.14,.25],[.055,.17,.20],[.025,.035,.115]];
const V=`precision mediump float;attribute vec3 aPosition,aNormal,aColor;attribute float aGlow,aSway;
uniform mat4 uView,uProjection;uniform vec3 uPosition;uniform float uYaw,uScale,uTime,uMotion,uFlow,uWorld;
varying vec3 vPosition,vNormal,vColor;varying float vDistance,vGlow;
void main(){vec3 p=aPosition,n=aNormal;p.x+=sin(uTime*.9+p.y*1.2+p.z*.4)*aSway*.13*uMotion+uFlow*aSway*.08;
 if(uWorld>.5&&aSway>1.5){p.x+=sin(uTime*.42+p.z*.3)*1.4*uMotion;p.y+=sin(uTime*.65+p.z)*.22*uMotion;}
 float c=cos(uYaw),s=sin(uYaw);p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z)*uScale+uPosition;n=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);
 vec4 view=uView*vec4(p,1.);gl_Position=uProjection*view;vPosition=p;vNormal=n;vColor=aColor;vGlow=aGlow;vDistance=length(view.xyz);}`;
const F=`precision mediump float;uniform vec3 uWater,uPilot,uLamp;uniform float uTime,uDay,uPing,uLight,uTexture,uTempo;
varying vec3 vPosition,vNormal,vColor;varying float vDistance,vGlow;
void main(){vec3 n=normalize(vNormal);float sky=max(0.,dot(n,normalize(vec3(-.45,.87,.2))));float fill=max(0.,dot(n,normalize(vec3(.65,-.2,.7))));
 vec3 rel=vPosition-uPilot;float range=length(rel);float beam=smoothstep(.68,.95,dot(normalize(rel+vec3(.0001)),uLamp))*exp(-range*.22)*2.;
 vec2 p=vPosition.xz*1.15;float waves=sin(p.x*2.8+sin(p.y*1.9+uTime*.4))*sin(p.y*3.4+sin(p.x*2.4-uTime*.37));
 float ca=pow(1.-abs(waves),12.)*uDay*max(n.y,0.)*.4;float spec=pow(max(0.,dot(n,normalize(vec3(-.25,.73,.64)))),26.);
 float grit=sin(vPosition.x*23.+vPosition.z*12.)*sin(vPosition.y*31.-vPosition.z*17.)*.035;
 vec3 color=vColor*(.30+sky*.83+fill*.22+ca*uLight+beam+grit)+vColor*vGlow*(.92+.10*uTempo*sin(uTime*2.+vPosition.y))+vec3(.53,.75,.82)*spec*.22;
 float pulse=(1.7-uPing)*12.;float ring=(1.-smoothstep(.10,.52,abs(range-pulse)))*step(.001,uPing);color+=vec3(.13,.75,.67)*ring*.55;
 float fog=1.-exp(-vDistance*(.068+uTexture*.005));color=mix(color,uWater*vec3(.82,1.12,1.28),fog*.97);gl_FragColor=vec4(pow(max(color,vec3(0.)),vec3(.86)),1.);}`;
const BV=`attribute vec2 a;varying vec2 uv;void main(){uv=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;
const BF=`precision mediump float;varying vec2 uv;uniform vec3 water;uniform float time,day;void main(){vec2 p=uv;float ray=pow(max(0.,sin((p.x+(1.-p.y)*.36)*25.+sin(p.x*8.+time*.12))),9.);float shimmer=pow(max(0.,sin(p.x*95.+sin(p.y*20.+time*.3)*3.)),8.)*smoothstep(.78,1.,p.y);
 vec3 col=mix(water*.30,water*vec3(1.3,1.65,1.7),pow(p.y,.85));col+=water*ray*p.y*day*.34+shimmer*day*vec3(.045,.11,.13);col*=1.-.29*dot(p-.5,p-.5);gl_FragColor=vec4(col,1.);}`;
const PV=`precision mediump float;attribute vec3 pos;uniform mat4 view,projection;uniform float time,flow;varying float alpha;void main(){vec3 p=pos+vec3(sin(time*.32+pos.z)*.24,cos(time*.22+pos.x)*.17+flow*.12,0.);vec4 v=view*vec4(p,1.);gl_Position=projection*v;gl_PointSize=clamp(14./max(1.,-v.z),1.,3.4);alpha=.32*exp(-length(v.xyz)*.05);}`;
const PF=`precision mediump float;varying float alpha;void main(){float a=(1.-smoothstep(.1,.5,length(gl_PointCoord-.5)))*alpha;gl_FragColor=vec4(.68,.94,.94,a);}`;
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n);};
export function explorerCamera({x,y,z,yaw},aspect){
 const f=[Math.sin(yaw),0,-Math.cos(yaw)],r=[Math.cos(yaw),0,Math.sin(yaw)],eye=[x-f[0]*5.7+r[0]*.65,y+2.4,z-f[2]*5.7+r[2]*.65],target=[x+f[0]*3.6,y-.15,z+f[2]*3.6],back=unit(sub(eye,target)),right=unit(cross([0,1,0],back)),up=cross(back,right);
 const view=new Float32Array([right[0],up[0],back[0],0,right[1],up[1],back[1],0,right[2],up[2],back[2],0,-dot(right,eye),-dot(up,eye),-dot(back,eye),1]);
 const q=1/Math.tan(Math.PI/5.6),near=.12,far=95;return {view,projection:new Float32Array([q/aspect,0,0,0,0,q,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0]),eye};
}
export function projectExplorer(camera,p){const apply=(m,v)=>[0,1,2,3].map(i=>m[i]*v[0]+m[i+4]*v[1]+m[i+8]*v[2]+m[i+12]*v[3]);const v=apply(camera.projection,apply(camera.view,[...p,1]));if(v[3]<=0)return null;const x=v[0]/v[3],y=v[1]/v[3];return Math.abs(x)>1||Math.abs(y)>1?null:{x:(x+1)/2,y:(1-y)/2};}
export function createExplorerRenderer(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'low-power'});if(!gl)return null;
 let current=-1,world=null;
 const program=(vs,fs)=>{const p=gl.createProgram();for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s);gl.deleteShader(s);}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;};
 const mesh=data=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return {b,count:data.length/11};};
 const p=program(V,F),bg=program(BV,BF),particlesProgram=program(PV,PF),quad=gl.createBuffer(),particleBuffer=gl.createBuffer();
 let seed=209;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),particles=[];for(let i=0;i<380;i++)particles.push((random()-.5)*28,-3.1+random()*10,3-random()*47);
 gl.bindBuffer(gl.ARRAY_BUFFER,particleBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(particles),gl.STATIC_DRAW);
 gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
 const vessel=mesh(buildVesselGeometry()),creatures=Array.from({length:5},(_,i)=>mesh(buildSpecimenGeometry(i)));
 const u=Object.fromEntries(['uView','uProjection','uPosition','uYaw','uScale','uTime','uMotion','uFlow','uWorld','uWater','uPilot','uLamp','uDay','uPing','uLight','uTexture','uTempo'].map(n=>[n,gl.getUniformLocation(p,n)]));
 const attr=[['aPosition',3,0],['aNormal',3,3],['aColor',3,6],['aGlow',1,9],['aSway',1,10]].map(([n,size,offset])=>[gl.getAttribLocation(p,n),size,offset*4]);
 const f=(n,v)=>gl.uniform1f(u[n],v),vec=(n,v)=>gl.uniform3fv(u[n],v),draw=(m,pos,yaw,scale,isWorld=0)=>{vec('uPosition',pos);f('uYaw',yaw);f('uScale',scale);f('uWorld',isWorld);gl.bindBuffer(gl.ARRAY_BUFFER,m.b);for(const [a,s,o] of attr)if(a>=0){gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,s,gl.FLOAT,false,44,o);}gl.drawArrays(gl.TRIANGLES,0,m.count);};
 return {render(state,terrain,{time=0,motion=true,flow=0,illumination=1,texture=null,tempo=null,quality='auto'}={}){
  if(gl.isContextLost())return null;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return null;
  const ratio=quality==='low'?.65:Math.min(globalThis.devicePixelRatio||1,quality==='high'?1.7:1.05),width=Math.max(1,Math.round(w*ratio)),height=Math.max(1,Math.round(h*ratio));if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  if(current!==state.region){if(world)gl.deleteBuffer(world.b);world=mesh(buildWorldGeometry(terrain));current=state.region;}
  const cam=explorerCamera(state,width/height),water=waterColors[state.region],day=[1,.36,.54,.75,.14][state.region],t=motion?time%180:0;
  gl.viewport(0,0,width,height);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);gl.useProgram(bg);for(const [a] of attr)if(a>=0)gl.disableVertexAttribArray(a);
  gl.bindBuffer(gl.ARRAY_BUFFER,quad);const a=gl.getAttribLocation(bg,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);gl.uniform3fv(gl.getUniformLocation(bg,'water'),water);gl.uniform1f(gl.getUniformLocation(bg,'time'),t);gl.uniform1f(gl.getUniformLocation(bg,'day'),day);gl.drawArrays(gl.TRIANGLES,0,6);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.useProgram(p);gl.uniformMatrix4fv(u.uView,false,cam.view);gl.uniformMatrix4fv(u.uProjection,false,cam.projection);vec('uWater',water);vec('uPilot',[state.x,state.y,state.z]);vec('uLamp',[Math.sin(state.yaw),0,-Math.cos(state.yaw)]);f('uTime',t);f('uMotion',motion?1:0);f('uFlow',motion?flow:0);f('uDay',day);f('uPing',state.ping);f('uLight',illumination);f('uTexture',motion&&Number.isFinite(texture)?Math.max(0,Math.min(1,texture)):0);f('uTempo',motion&&Number.isFinite(tempo)?Math.max(0,Math.min(2.5,tempo)):0);
  draw(world,[0,0,0],0,1,1);for(const c of state.targets)draw(creatures[c.id],[c.x,c.y,c.z],c.id*.78+(motion?Math.sin(t*.55+c.id)*.35:0),c.id===1?1.3:.85);draw(vessel,[state.x,state.y,state.z],Math.PI/2-state.yaw,.88);
  if(quality!=='low'){for(const [a] of attr)if(a>=0)gl.disableVertexAttribArray(a);gl.useProgram(particlesProgram);gl.bindBuffer(gl.ARRAY_BUFFER,particleBuffer);const pos=gl.getAttribLocation(particlesProgram,'pos');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,0,0);gl.uniformMatrix4fv(gl.getUniformLocation(particlesProgram,'view'),false,cam.view);gl.uniformMatrix4fv(gl.getUniformLocation(particlesProgram,'projection'),false,cam.projection);gl.uniform1f(gl.getUniformLocation(particlesProgram,'time'),t);gl.uniform1f(gl.getUniformLocation(particlesProgram,'flow'),motion?flow:0);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.drawArrays(gl.POINTS,0,particles.length/3);gl.depthMask(true);gl.disable(gl.BLEND);gl.disableVertexAttribArray(pos);}
  return cam;
 }};
}
