// Original geometry and WebGL water renderer. No files, network or third-party
// runtime. This visual layer is optional: gameplay and consent stay in game.js.
const palettes={
 reef:{water:[.035,.20,.26],stone:[.18,.34,.38],sand:[.37,.42,.37],plant:[.15,.53,.39],glow:[.24,.91,.73]},
 garden:{water:[.09,.09,.24],stone:[.25,.25,.40],sand:[.22,.24,.35],plant:[.43,.19,.58],glow:[.78,.48,1]},
 cavern:{water:[.025,.16,.28],stone:[.17,.32,.46],sand:[.23,.36,.45],plant:[.19,.59,.80],glow:[.35,.85,1]},
 ruins:{water:[.055,.19,.22],stone:[.36,.42,.35],sand:[.45,.43,.30],plant:[.14,.47,.35],glow:[.95,.66,.31]},
 abyss:{water:[.035,.045,.15],stone:[.18,.18,.31],sand:[.13,.16,.26],plant:[.35,.20,.58],glow:[.84,.37,.93]},
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const sub=(a,b)=>a.map((x,i)=>x-b[i]),add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,s)=>a.map(x=>x*s);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>mul(a,1/(Math.hypot(...a)||1));
function rng(seed){let s=seed>>>0;return()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);}
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export function buildWorldGeometry(terrain){
 const p=palettes[terrain]||palettes.reef,random=rng(173+Object.keys(palettes).indexOf(terrain)*997),verts=[];
 const shade=(c,amount=.17)=>c.map(v=>clamp(v*(1+(random()-.5)*amount),0,1));
 function tri(a,b,c,color,emission=0,sway=0){const n=unit(cross(sub(b,a),sub(c,a)));for(const v of [a,b,c])verts.push(...v,...n,...color,emission,sway);}
 function quad(a,b,c,d,col,e=0,s=0){tri(a,b,c,col,e,s);tri(a,c,d,col,e,s);}
 function tube(a,b,r0,r1,col,sides=7,e=0,s=0){
  const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.91?[1,0,0]:[0,1,0])),v=cross(axis,u);
  const ring=(center,r,i)=>add(center,add(mul(u,Math.cos(i*2*Math.PI/sides)*r),mul(v,Math.sin(i*2*Math.PI/sides)*r)));
  for(let i=0;i<sides;i++){const q=shade(col,.10);quad(ring(a,r0,i),ring(a,r0,i+1),ring(b,r1,i+1),ring(b,r1,i),q,e,s);tri(b,ring(b,r1,i),ring(b,r1,i+1),q,e,s);}
 }
 function rock(x,y,z,sx,sy,sz,col){
  const rings=[],sides=9,levels=[[-.13,.82],[.15,1],[.48,.82],[.78,.61],[.94,.34]];
  const skewX=(random()-.5)*sx*.55,skewZ=(random()-.5)*sz*.55;
  for(const [height,radius] of levels){const ring=[];for(let i=0;i<sides;i++){const a=i*2*Math.PI/sides,r=radius*(.73+random()*.43);ring.push([x+Math.cos(a)*sx*r+skewX*height,y+sy*(height+(random()-.5)*.09),z+Math.sin(a)*sz*r+skewZ*height]);}rings.push(ring);}
  for(let r=0;r<rings.length-1;r++)for(let i=0;i<sides;i++){const j=(i+1)%sides;quad(rings[r][i],rings[r+1][i],rings[r+1][j],rings[r][j],shade(col,.24));}
  const top=[x+skewX,y+sy*(.98+random()*.08),z+skewZ];for(let i=0;i<sides;i++)tri(top,rings.at(-1)[i],rings.at(-1)[(i+1)%sides],shade(col,.22));
 }
 const ground=(x,z)=>-4.5+.36*Math.sin(x*.58+z*.23)+.25*Math.cos(z*.71)+.20*Math.sin(x*.97-z*.64);
 // Continuous seabed, true depth-testing and distant ridges. A clear central
 // corridor protects the 2-D discovery markers.
 for(let z=-47;z<4;z+=1.8)for(let x=-28;x<28;x+=1.8){
  const a=[x,ground(x,z),z],b=[x,ground(x,z+1.8),z+1.8],c=[x+1.8,ground(x+1.8,z+1.8),z+1.8],d=[x+1.8,ground(x+1.8,z),z];
  quad(a,b,c,d,shade(p.sand,.12));
 }
 for(let i=0;i<45;i++){
  const z=-3-random()*42,x=(random()-.5)*44,edge=Math.abs(x)/(Math.abs(z)+8),size=.32+random()*1.5;
  rock(x,ground(x,z)-.22,z,size*(1+random()*.7),size*(edge>.48?1.5: .70),size,shade(p.stone,.26));
 }
 // Massive side structures frame the view; the central swim lane remains open.
 for(const side of [-1,1])for(let i=0;i<7;i++){
  const z=-6-i*5.2,x=side*(6.5+i*2.7),y=ground(x,z);
  rock(x,y-1,z,2.3+i*.20,3.3+random()*3.2,3.6,shade(p.stone,.24));
 }
 const branching=(x,z,scale,color)=>{
  const y=ground(x,z),root=[x,y,z],mid=[x+.07*scale,y+scale*.58,z],tip=[x-.12*scale,y+scale,z];
  tube(root,mid,.13*scale,.085*scale,color,7,0,.08);tube(mid,tip,.085*scale,.026*scale,color,7,.12,.12);
  for(let j=0;j<4;j++){const a=j*1.77+random()*.5,st=[x,y+scale*(.22+j*.12),z],b=[x+Math.cos(a)*scale*.36,y+scale*(.52+j*.08),z+Math.sin(a)*scale*.36],c=[b[0]*1+(b[0]-x)*.24,b[1]+scale*.30,b[2]+(b[2]-z)*.24];tube(st,b,.074*scale,.052*scale,color,6,0,.16);tube(b,c,.052*scale,.012*scale,mix(color,p.glow,.25),5,.16,.25);}
 };
 const crystal=(x,z,scale)=>{
  const y=ground(x,z),a=[x,y,z],b=[x+.18*scale,y+scale*.83,z+.05*scale],tip=[b[0]+.08*scale,y+scale,z+.07*scale];
  tube(a,b,scale*.13,scale*.16,mix(p.plant,p.glow,.25),5,.20);tube(b,tip,scale*.16,.006,p.glow,5,.67);
 };
 for(let i=0;i<75;i++){
  const z=-4-random()*35,x=(random()-.5)*(18+Math.abs(z)*.72),s=.70+random()*1.55,y=ground(x,z);
  if(terrain==='cavern'){for(let j=0;j<3;j++)crystal(x+(random()-.5)*.7,z+(random()-.5)*.7,s*(.55+random()*.65));}
  else if(terrain==='abyss'){if(i%4===0){tube([x,y,z],[x+.12,y+s,z],s*.23,s*.14,p.stone,8);tube([x+.12,y+s,z],[x+.16,y+s+.13,z],s*.14,s*.18,p.glow,8,.75);}else branching(x,z,s*.8,mix(p.plant,p.glow,.25));}
  else if(terrain==='garden'){tube([x,y,z],[x+s*.13,y+s,z],s*.045,s*.027,p.plant,6,.2,.45);rock(x+s*.13,y+s,z,s*.17,s*.22,s*.17,mix(p.glow,p.plant,.1));for(let j=0;j<3;j++)tube([x+s*.13,y+s,z],[x+Math.cos(j*2.1)*s*.28,y+s*.98,z+Math.sin(j*2.1)*s*.28],s*.06,.014,p.glow,5,.75,.3);}
  else if(i%3===0){for(let j=0;j<3;j++){const dx=(j-1)*.20,tip=[x+dx+s*.18,y+s*(.72+j*.2),z+dx],base=[x+dx,y,z+dx];tube(base,tip,.069,.025,p.plant,5,0,1);const leaf=[tip[0]+s*.27,tip[1]-.16,tip[2]+.13];tri(base,tip,leaf,shade(p.plant),.02,1);}}
  else branching(x,z,s,terrain==='reef'?[[.72,.30,.23],[.75,.48,.26],p.plant,[.35,.43,.65]][i%4]:p.plant);
 }
 // Tall, varied foreground silhouettes give the horizon real framing.
 for(const side of [-1,1])for(let k=0;k<5;k++){
  const z=-3.8-k*2.2,x=side*(3.8+k*.7),size=1.7+random()*.9;
  if(terrain==='cavern'){crystal(x,z,size*1.3);crystal(x+.4*side,z+.5,size*.75);}
  else if(terrain==='garden'||terrain==='abyss'){branching(x,z,size,mix(p.plant,p.glow,.32));}
  else branching(x,z,size,terrain==='reef'?[[.76,.33,.24],[.87,.57,.28],[.19,.55,.48],[.39,.43,.68],[.61,.31,.46]][k]:p.plant);
 }
 // Shoals consist of actual small triangular meshes behind the interactive
 // specimens. They are decorative geometry, never synthetic sensor data.
 for(let group=0;group<4;group++){
  const center=[(group%2?1:-1)*(3+group*.8),.22+(group%3)*1.15,-12-group*6];
  for(let i=0;i<13;i++){const x=center[0]+(random()-.5)*5.5,y=center[1]+(random()-.5)*1.25,z=center[2]+(random()-.5)*4.2,r=.09+random()*.08,col=mix(p.stone,p.glow,.52),direction=group%2?1:-1;
   const nose=[x+direction*r*1.6,y,z],tail=[x-direction*r,y,z],upper=[x,y+r*.5,z],lower=[x,y-r*.40,z],side=[x,y,z+r*.28];
   tri(nose,upper,side,col,.18,.25);tri(upper,tail,side,col,.18,.25);tri(tail,lower,side,col,.12,.25);tri(lower,nose,side,col,.12,.25);
   tri(tail,[x-direction*r*1.85,y+r*.56,z],[x-direction*r*1.85,y-r*.50,z],col,.1,.45);
  }
 }
 if(terrain==='reef'){for(let j=0;j<3;j++){const x=4.7+j*.8,z=-17-j*4,y=ground(x,z);tube([x,y,z],[x,y+2.1+j*.35,z],.11,.1,p.stone,7);tube([x,y+2.1+j*.35,z],[x,y+2.45+j*.35,z],.25,.18,p.glow,8,.85);}}
 if(terrain==='garden'){for(let j=0;j<6;j++){const x=(j-2.5)*2.6,z=-21-Math.abs(j-2)*2, y=ground(x,z);tube([x,y,z],[x,y+3.4,z],.15,.08,p.plant,6,.13,.20);rock(x,y+3.2,z,.43,.55,.43,p.glow);}}
 if(terrain==='abyss'){for(let j=0;j<7;j++){const x=(j%2?-1:1)*(4.6+j*.68),z=-16-j*4,y=ground(x,z),size=3+random()*2;rock(x,y,z,.8,size,.9,p.stone);tube([x,y+size*.85,z],[x+.1,y+size*1.15,z],.25,.07,p.glow,6,.8);}}
 if(terrain==='cavern'){for(let i=0;i<12;i++){const z=-9-i*3,x=(i%2?-1:1)*(5+i*1.1);rock(x,2.4,z,2.2,2.5,2.7,p.stone);tube([x,3.4,z],[x+.3,.5-random()*1.3,z],.40,.02,p.stone,6);}}
 if(terrain==='ruins'){
  for(const z of [-10,-18,-26])for(const side of [-1,1]){
   const x=side*(4.8+Math.abs(z)*.13),y=ground(x,z);tube([x,y,z],[x,y+.28,z],.72,.72,p.stone,4);tube([x,y+.28,z],[x,y+3.8,z],.38,.34,p.stone,8);tube([x,y+3.8,z],[x,y+4.15,z],.68,.68,p.stone,4);
  }
  for(let k=0;k<13;k++){const a=k*Math.PI/12,b=(k+1)*Math.PI/12;const pt=t=>[Math.cos(t)*6, -.2+Math.sin(t)*6,-26];tube(pt(a),pt(b),.47,.47,p.stone,6);}
 }
 return new Float32Array(verts);
}
// A shaded original research submersible, generated as an actual 3D mesh.
export function buildVesselGeometry(){
 const v=[],gold=[.82,.48,.13],steel=[.18,.26,.31],glass=[.09,.51,.61],brass=[.93,.69,.30],light=[.48,.98,.84];
 const tri=(a,b,c,color,glow=0)=>{const n=unit(cross(sub(b,a),sub(c,a)));for(const q of [a,b,c])v.push(...q,...n,...color,glow,0);};
 const quad=(a,b,c,d,color,glow=0)=>{tri(a,b,c,color,glow);tri(a,c,d,color,glow);};
 function sphere(cx,cy,cz,rx,ry,rz,col,glow=0){
  const p=(a,b)=>[cx+rx*Math.cos(a)*Math.cos(b),cy+ry*Math.sin(a),cz+rz*Math.cos(a)*Math.sin(b)];
  for(let j=0;j<12;j++){const a=-Math.PI/2+j*Math.PI/12,b=a+Math.PI/12;for(let i=0;i<24;i++){const t=i*Math.PI/12,u=t+Math.PI/12;
   // Order produces outward-facing normals; avoid zero-area poles.
   if(j!==0)tri(p(a,t),p(b,u),p(a,u),col,glow);
   if(j!==11)tri(p(a,t),p(b,t),p(b,u),col,glow);
  }}
 }
 function cylinder(a,b,r0,r1,col,glow=0){
  const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),w=cross(axis,u);
  const ring=(c,r,i)=>add(c,add(mul(u,Math.cos(i*Math.PI/8)*r),mul(w,Math.sin(i*Math.PI/8)*r)));
  for(let i=0;i<16;i++){const x=ring(a,r0,i),y=ring(a,r0,i+1),z=ring(b,r1,i+1),q=ring(b,r1,i);quad(x,y,z,q,col,glow);tri(b,q,z,col,glow);}
 }
 sphere(0,0,0,1.03,.48,.50,gold);
 sphere(.25,.04,.39,.44,.37,.18,brass);sphere(.25,.04,.49,.365,.30,.13,glass,.25);
 sphere(.16,.15,.59,.10,.065,.035,[.75,.98,.97],.65);
 cylinder([-.78,0,0],[-1.18,0,0],.25,.31,steel);
 cylinder([-1.18,0,0],[-1.33,0,0],.31,.20,brass);
 for(const side of [-1,1]){
  const z=side*.33;
  cylinder([-.57,-.38,z],[-.46,-.60,z],.055,.055,steel);
  cylinder([.45,-.35,z],[.54,-.60,z],.055,.055,steel);
  cylinder([-.75,-.60,z],[.76,-.60,z],.058,.058,brass);
  sphere(.79,-.12,side*.30,.18,.13,.17,steel);
  sphere(.92,-.12,side*.30,.085,.09,.09,light,.9);
 }
 cylinder([-.15,.39,0],[-.15,.62,0],.16,.13,steel);cylinder([-.15,.62,0],[-.15,.73,0],.025,.025,brass);
 sphere(-.15,.74,0,.055,.048,.055,light,.8);
 quad([-1.15,0,0],[-1.39,.37,0],[-.89,.15,0],[-.82,0,0],steel);
 quad([-1.15,0,0],[-.82,0,0],[-.89,-.15,0],[-1.39,-.37,0],steel);
 return new Float32Array(v);
}
const VS=`precision mediump float;attribute vec3 aPosition,aNormal,aColor;attribute float aGlow,aSway;
uniform float uAspect,uTime,uDepth,uFlow,uMotion,uVehicle,uSize; varying vec3 vColor,vPos,vNormal;varying float vDistance,vGlow;
void main(){vec3 p=aPosition;
 if(uVehicle>.5){float a=.27+sin(uTime*.7)*.07*uMotion;float c=cos(a),s=sin(a);p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);vec3 n=vec3(c*aNormal.x+s*aNormal.z,aNormal.y,-s*aNormal.x+c*aNormal.z);
 gl_Position=vec4(-.16+p.x*uSize/uAspect,1.-2.*uDepth+p.y*uSize, -.30-p.z*.2,1.);vPos=p;vNormal=n;vColor=aColor;vDistance=.4;vGlow=aGlow;return;}
 p.x+=sin(uTime*.7+p.y*.9+p.z*.26)*aSway*.18*uMotion+uFlow*aSway*.08;
 float d=7.2-p.z;float y=p.y+(uDepth-.5)*1.8*uMotion;float x=p.x+sin(uTime*.12)*.20*uMotion;
 gl_Position=vec4(x*1.5/uAspect,y*1.5,(1.007*d-.40),d);
 vPos=p;vNormal=aNormal;vColor=aColor;vDistance=d;vGlow=aGlow;}`;
const FS=`precision mediump float;varying vec3 vColor,vPos,vNormal;varying float vDistance,vGlow;uniform vec3 uWater;uniform float uTime,uLight;
void main(){vec3 n=normalize(vNormal);float lambert=max(0.,dot(n,normalize(vec3(-.38,.85,.28))));float rim=pow(1.-abs(n.z),2.);
 float wave=sin(vPos.x*2.1+vPos.z*.9+uTime*.54)*sin(vPos.x*1.36-vPos.z*1.8-uTime*.36);
 float caustic=pow(max(0.,wave),3.)*.29;vec3 surface=vColor*(.40+lambert*.76+caustic*uLight)+vColor*vGlow*.92+uWater*rim*.16;
 float fog=1.-exp(-vDistance*.055);vec3 color=mix(pow(max(surface,vec3(0.)),vec3(.90)),uWater*vec3(1.08,1.17,1.25),fog*.92);gl_FragColor=vec4(color,1.);}
`;
export function createWorldRenderer(canvas){
 if(!canvas?.getContext)return null;
 let gl,program,buffer,vesselBuffer,vesselCount=0,locations={},uniforms={},region='',count=0,ready=false;
 function init(){
  try{
   gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:false});if(!gl){console.warn('BreatheQuest: WebGL unavailable; using compatibility renderer.');return false;}
   function shader(type,src){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){const detail=gl.getShaderInfoLog(sh);gl.deleteShader(sh);throw Error('Shader unavailable: '+detail);}return sh;}
   const vs=shader(gl.VERTEX_SHADER,VS),fs=shader(gl.FRAGMENT_SHADER,FS);program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Program unavailable: '+gl.getProgramInfoLog(program));
   for(const n of ['aPosition','aNormal','aColor','aGlow','aSway'])locations[n]=gl.getAttribLocation(program,n);
   for(const n of ['uAspect','uTime','uDepth','uFlow','uMotion','uWater','uLight','uVehicle','uSize'])uniforms[n]=gl.getUniformLocation(program,n);
   buffer=gl.createBuffer();vesselBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vesselBuffer);const vessel=buildVesselGeometry();vesselCount=vessel.length/11;gl.bufferData(gl.ARRAY_BUFFER,vessel,gl.STATIC_DRAW);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);region='';return true;
  }catch(e){console.warn('BreatheQuest: WebGL initialization failed:',e?.message||'unknown issue');return false;}
 }
 ready=init();
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;});
 canvas.addEventListener('webglcontextrestored',()=>{ready=init();});
 if(!ready)return null;
 return {
  render(terrain,w,h,{time=0,depth=.5,motion=true,flow=0,illumination=1,quality='auto'}={}){
   if(!ready||w<=0||h<=0)return false;
   try{
    const scale=quality==='low'?.7:Math.min(globalThis.devicePixelRatio||1,quality==='high'?2:1.5),cw=Math.max(1,Math.round(w*scale)),ch=Math.max(1,Math.round(h*scale));
    if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
    gl.viewport(0,0,cw,ch);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    if(region!==terrain){const geometry=buildWorldGeometry(terrain);count=geometry.length/11;gl.bufferData(gl.ARRAY_BUFFER,geometry,gl.STATIC_DRAW);region=terrain;}
    const attributes=()=>{for(const [name,size,offset] of [['aPosition',3,0],['aNormal',3,3],['aColor',3,6],['aGlow',1,9],['aSway',1,10]]){const loc=locations[name];if(loc<0)continue;gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,44,offset*4);}};attributes();
    gl.uniform1f(uniforms.uAspect,cw/ch);gl.uniform1f(uniforms.uTime,motion?time%10000:0);gl.uniform1f(uniforms.uDepth,clamp(Number.isFinite(depth)?depth:.5,0,1));gl.uniform1f(uniforms.uFlow,motion&&Number.isFinite(flow)?clamp(flow,-1,1):0);gl.uniform1f(uniforms.uMotion,motion?1:0);gl.uniform1f(uniforms.uLight,clamp(Number.isFinite(illumination)?illumination:1,0,2));gl.uniform3fv(uniforms.uWater,(palettes[terrain]||palettes.reef).water);
    gl.uniform1f(uniforms.uVehicle,0);gl.drawArrays(gl.TRIANGLES,0,count);
    gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform1f(uniforms.uVehicle,1);gl.uniform1f(uniforms.uSize,Math.min(.42,(w<500?72:105)/h));gl.bindBuffer(gl.ARRAY_BUFFER,vesselBuffer);attributes();gl.drawArrays(gl.TRIANGLES,0,vesselCount);
    return !gl.isContextLost();
   }catch(e){ready=false;console.warn('BreatheQuest: WebGL render failed:',e?.message||'unknown issue');return false;}
  }
 };
}
