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
 function tri(a,b,c,color,emission=0,sway=0,normals=null){const n=unit(cross(sub(b,a),sub(c,a)));[a,b,c].forEach((v,i)=>verts.push(...v,...(normals?.[i]||n),...color,emission,sway));}
 function quad(a,b,c,d,col,e=0,s=0,n=null){tri(a,b,c,col,e,s,n?[n[0],n[1],n[2]]:null);tri(a,c,d,col,e,s,n?[n[0],n[2],n[3]]:null);}
 function tube(a,b,r0,r1,col,sides=7,e=0,s=0){
  const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.91?[1,0,0]:[0,1,0])),v=cross(axis,u);
  const ring=(center,r,i)=>add(center,add(mul(u,Math.cos(i*2*Math.PI/sides)*r),mul(v,Math.sin(i*2*Math.PI/sides)*r)));
  for(let i=0;i<sides;i++){const q=shade(col,.10);quad(ring(a,r0,i),ring(a,r0,i+1),ring(b,r1,i+1),ring(b,r1,i),q,e,s);tri(b,ring(b,r1,i),ring(b,r1,i+1),q,e,s);}
 }
 function rock(x,y,z,sx,sy,sz,col){
  const rings=[],sides=9,levels=[[-.13,.82],[.15,1],[.48,.82],[.78,.61],[.94,.34]];
  const skewX=(random()-.5)*sx*.55,skewZ=(random()-.5)*sz*.55;
  for(const [height,radius] of levels){const ring=[];for(let i=0;i<sides;i++){const a=i*2*Math.PI/sides,r=radius*(.73+random()*.43);ring.push([x+Math.cos(a)*sx*r+skewX*height,y+sy*(height+(random()-.5)*.09),z+Math.sin(a)*sz*r+skewZ*height]);}rings.push(ring);}
  const normal=p=>unit([(p[0]-x-skewX*.45)/Math.max(.1,sx),Math.max(-.12,(p[1]-y-sy*.25)/Math.max(.1,sy))*1.45,(p[2]-z-skewZ*.45)/Math.max(.1,sz)]);
  for(let r=0;r<rings.length-1;r++)for(let i=0;i<sides;i++){const j=(i+1)%sides,a=rings[r][i],b=rings[r+1][i],c=rings[r+1][j],d=rings[r][j];quad(a,b,c,d,shade(col,.12),0,0,[a,b,c,d].map(normal));}
  const top=[x+skewX,y+sy*(.98+random()*.08),z+skewZ];for(let i=0;i<sides;i++){const a=rings.at(-1)[i],b=rings.at(-1)[(i+1)%sides];tri(top,a,b,shade(col,.12),0,0,[[0,1,0],normal(a),normal(b)]);}
 }
 const ground=(x,z)=>-4.5+.43*Math.sin(x*.58+z*.23)+.29*Math.cos(z*.71)+.19*Math.sin(x*.97-z*.64)+.06*Math.sin(x*3.1+z*2.1);
 // Continuous seabed, true depth-testing and distant ridges. A clear central
 // corridor protects the 2-D discovery markers.
 for(let z=-47;z<4;z+=1.8)for(let x=-28;x<28;x+=1.8){
  const a=[x,ground(x,z),z],b=[x,ground(x,z+1.8),z+1.8],c=[x+1.8,ground(x+1.8,z+1.8),z+1.8],d=[x+1.8,ground(x+1.8,z),z];
  const n=q=>unit([ground(q[0]-.08,q[2])-ground(q[0]+.08,q[2]),.16,ground(q[0],q[2]-.08)-ground(q[0],q[2]+.08)]);quad(a,b,c,d,shade(p.sand,.07),0,0,[a,b,c,d].map(n));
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
 // Habitat silhouettes: sea fans, kelp ribbons, sponge chimneys, and
 // mineral laminations sit at the edges of the swim lane rather than covering UI.
 const ribbon=(x,z,height,width,color,phase)=>{const y=ground(x,z);
  const node=(t,sign)=>[x+Math.sin(t*3+phase)*height*.22*t+sign*width*Math.sin(t*Math.PI)*.5,y+t*height,z+Math.cos(t*4+phase)*.16*t];
  for(let j=0;j<9;j++){const a=j/9,b=(j+1)/9;quad(node(a,-1),node(b,-1),node(b,1),node(a,1),shade(color,.12),.03,b*.8);}
 };
 const fan=(x,z,hue,scale)=>{const y=ground(x,z),base=[x,y,z];for(let j=0;j<11;j++){
  const a=(j-5)*.16,tip=[x+Math.sin(a)*scale*1.4,y+Math.cos(a)*scale,z+Math.sin(a*2)*.3];
  const mid=[x+(tip[0]-x)*.49,y+scale*.44,z+.13];
  tube(base,mid,.036,.023,hue,4,0,.2);tube(mid,tip,.023,.009,hue,4,.12,.45);
  for(let k=1;k<4;k++){const t=k*.20,q=mix(mid,tip,t),off=[q[0]+.12*Math.sign(j-5),q[1]+.15,q[2]-.06];tube(q,off,.012,.003,mix(hue,p.glow,.18),3,.10,.6);}
 }};
 for(const side of [-1,1])for(let i=0;i<7;i++){
  const z=-4.9-i*3.9,x=side*(3.8+i*1.55),y=ground(x,z),h=1.25+random()*1.7;
  if(terrain==='reef'){if(i%3===0)fan(x,z,[.82,.34,.25],h*.85);else for(let j=0;j<4;j++)ribbon(x+j*.18*side,z+j*.13,h*(.6+j*.14),.24,p.plant,j*1.2);}
  if(terrain==='garden'){for(let j=0;j<4;j++)ribbon(x+j*.25*side,z,h*(.8+j*.12),.30,mix(p.plant,p.glow,.16),j*1.6);}
  if(terrain==='cavern'){rock(x,y,z,.65,h*.56,.67,p.stone);for(let j=0;j<3;j++)crystal(x+j*.25*side,z+.2*j,h*(.45+j*.21));}
  if(terrain==='ruins'){if(i%3===0)fan(x,z,mix(p.plant,p.glow,.18),h*.62);else ribbon(x,z,h*.7,.24,p.plant,i);if(i%2===0)rock(x,y,z,.9,.55,.7,p.stone);}
  if(terrain==='abyss'){tube([x,y,z],[x+.14,y+h,z],.44,.27,p.stone,9,.03);tube([x+.14,y+h-.06,z],[x+.14,y+h+.11,z],.31,.32,p.glow,9,.56);for(let j=0;j<3;j++)ribbon(x+j*.23,z+.1*j,h*.54,.17,p.plant,j);}
 }
 // Shoals consist of actual small triangular meshes behind the interactive
 // specimens. They are decorative geometry, never synthetic sensor data.
 for(let group=0;group<4;group++){
  const center=[(group%2?1:-1)*(3+group*.8),.22+(group%3)*1.15,-12-group*6];
  for(let i=0;i<13;i++){const x=center[0]+(random()-.5)*5.5,y=center[1]+(random()-.5)*1.25,z=center[2]+(random()-.5)*4.2,r=.09+random()*.08,col=mix(p.stone,p.glow,.52),direction=group%2?1:-1;
   const nose=[x+direction*r*1.6,y,z],tail=[x-direction*r,y,z],upper=[x,y+r*.5,z],lower=[x,y-r*.40,z],side=[x,y,z+r*.28];
   tri(nose,upper,side,col,.18,2);tri(upper,tail,side,col,.18,2);tri(tail,lower,side,col,.12,2);tri(lower,nose,side,col,.12,2);
   tri(tail,[x-direction*r*1.85,y+r*.56,z],[x-direction*r*1.85,y-r*.50,z],col,.1,2.4);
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
// Smooth, original meshes for the vehicle, five animated specimen families,
// and recoverable survey instruments. All are generated locally, not downloaded.
function meshBuilder(){
 const data=[];
 function vertex(p,n,col,e,s){data.push(...p,...n,...col,e,s);}
 function tri(a,b,c,color,e=0,s=0,normals=null){const n=unit(cross(sub(b,a),sub(c,a)));[a,b,c].forEach((p,i)=>vertex(p,normals?.[i]||n,color,e,s));}
 function quad(a,b,c,d,color,e=0,s=0,n=null){tri(a,b,c,color,e,s,n?[n[0],n[1],n[2]]:null);tri(a,c,d,color,e,s,n?[n[0],n[2],n[3]]:null);}
 function ellipsoid(center,radii,color,e=0,s=0,steps=22,rows=12,from=-Math.PI/2,to=Math.PI/2){
  const sample=(a,b)=>{const q=[Math.cos(a)*Math.cos(b),Math.sin(a),Math.cos(a)*Math.sin(b)];return {p:add(center,q.map((x,i)=>x*radii[i])),n:unit(q.map((x,i)=>x/radii[i]))};};
  for(let j=0;j<rows;j++)for(let i=0;i<steps;i++){const a=from+(to-from)*j/rows,b=from+(to-from)*(j+1)/rows,t=i*2*Math.PI/steps,u=(i+1)*2*Math.PI/steps;const A=sample(a,t),B=sample(b,t),C=sample(b,u),D=sample(a,u);quad(A.p,B.p,C.p,D.p,color,e,s,[A.n,B.n,C.n,D.n]);}
 }
 function tube(a,b,r0,r1,col,sides=12,e=0,s=0){
  const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),v=cross(axis,u);
  const n=i=>add(mul(u,Math.cos(i*2*Math.PI/sides)),mul(v,Math.sin(i*2*Math.PI/sides)));
  for(let i=0;i<sides;i++){const m=n(i),k=n(i+1),A=add(a,mul(m,r0)),B=add(a,mul(k,r0)),C=add(b,mul(k,r1)),D=add(b,mul(m,r1));quad(A,B,C,D,col,e,s,[m,k,k,m]);tri(b,D,C,col,e,s,[axis,axis,axis]);}
 }
 function curve(points,r0,r1,col,e=0,s=0){for(let i=1;i<points.length;i++)tube(points[i-1],points[i],r0+(r1-r0)*(i-1)/(points.length-1),r0+(r1-r0)*i/(points.length-1),col,8,e,s);}
 return {tri,quad,ellipsoid,tube,curve,finish:()=>new Float32Array(data)};
}
export function buildVesselGeometry(){
 const m=meshBuilder(),{ellipsoid:s,tube:t,quad:q}=m;
 const gold=[.82,.58,.24],dark=[.095,.15,.18],steel=[.30,.39,.42],glass=[.065,.30,.40],cream=[.96,.83,.50],light=[.55,1,.93];
 s([0,0,0],[1.00,.47,.48],gold,0,0,32,18);
 for(const x of [-.53,.51])t([x-.028,0,0],[x+.028,0,0],.41,.41,dark,32);
 // A titanium pressure ring, convex cockpit, reflectors and fasteners.
 s([.27,.025,.39],[.44,.382,.16],dark,0,0,30,15);s([.27,.025,.435],[.405,.347,.16],steel,0,0,30,16);s([.27,.025,.52],[.351,.29,.17],glass,.13,0,32,18);
 s([.19,.14,.665],[.16,.05,.017],[.63,.91,.99],.65,0,12,7);
 for(let i=0;i<12;i++){const a=i*2*Math.PI/12;s([.27+Math.cos(a)*.384,.025+Math.sin(a)*.332,.55],[.021,.021,.018],cream,0,0,8,5);}
 // Ducted propulsor, exposed fins, intake ports, twin flood lamps.
 t([-.78,0,0],[-1.12,0,0],.25,.33,dark,24);t([-1.12,0,0],[-1.25,0,0],.33,.30,steel,24);s([-1.25,0,0],[.04,.21,.21],dark,0,0,12,8);
 for(const sign of [-1,1]){const z=sign*.33;t([-.65,-.31,z],[-.58,-.63,z],.043,.043,steel);t([.45,-.33,z],[.55,-.63,z],.043,.043,steel);t([-.80,-.63,z],[.79,-.63,z],.057,.057,dark);s([.79,-.63,z],[.08,.057,.057],cream,0,0,10,6);
  s([.72,-.21,sign*.40],[.23,.135,.15],dark,0,0,16,10);s([.89,-.21,sign*.40],[.105,.10,.105],light,.95,0,16,8);
  s([-.48,-.10,sign*.49],[.28,.13,.10],dark,0,0,18,10);for(let i=0;i<4;i++)t([-.68+i*.11,-.185,z+sign*.215],[-.66+i*.11,-.055,z+sign*.215],.023,.023,steel,6);
 }
 t([-.15,.37,0],[-.15,.63,0],.15,.12,steel,16);t([-.15,.63,0],[-.15,.82,0],.028,.023,dark,10);s([-.15,.82,0],[.061,.045,.061],light,.9,0,12,7);
 q([-1.11,0,0],[-1.34,.42,0],[-.78,.18,0],[-.82,0,0],dark);q([-1.11,0,0],[-.82,0,0],[-.78,-.14,0],[-1.34,-.39,0],dark);
 for(const x of [-.35,-.25,-.15])q([x,.28,.36],[x+.035,.28,.36],[x+.035,.36,.29],[x,.36,.29],cream);
 return m.finish();
}
export function buildSpecimenGeometry(kind){
 if(!Number.isInteger(kind)||kind<0||kind>4)throw RangeError('Unknown specimen family');
 const m=meshBuilder(),{ellipsoid:s,tube:t,curve:c,tri,quad}=m,body=[.67,.83,.89],rim=[.95,1,.98],shade=[.27,.44,.56];
 if(kind===0){ // jelly with a radial bell, internal lobes and curved trailing tentacles
  s([0,.22,0],[.71,.52,.53],body,.24,.1,28,12,-.15,Math.PI/2);
  s([0,.14,0],[.62,.12,.45],shade,.08,.1,24,8);
  for(let j=0;j<10;j++){const a=j*Math.PI/5,x=Math.cos(a)*.53,z=Math.sin(a)*.38;c([[x,.17,z],[x*1.06,-.06,z],[x*.83,-.31,z+.08],[x*1.2,-.60,z-.07],[x*.8,-.88+(j%3)*.09,z]],.033,.009,rim,.33,.83);}
  for(let j=0;j<5;j++){const a=j*Math.PI*2/5;s([Math.cos(a)*.23,.26,Math.sin(a)*.18],[.13,.19,.13],rim,.42,.08,12,7);}
 }else if(kind===1){ // winged ray, front edge ribs and long whip tail
  s([0,.02,0],[.38,.16,.64],body,.10,0,24,12);
  for(const side of [-1,1]){
   const sample=(u,v)=>[side*(.13+u*.99),Math.sin(u*Math.PI)*.13+Math.sin(v*Math.PI)*.055,(.43-u*.34)*(1-v)+(-.46+u*.38)*v];
   for(let j=0;j<7;j++)for(let k=0;k<5;k++){
    const a=sample(j/7,k/5),b=sample((j+1)/7,k/5),c=sample((j+1)/7,(k+1)/5),d=sample(j/7,(k+1)/5);
    const normal=unit([-side*.12,.97,.10]);quad(a,b,c,d,mix(body,shade,j/10),.12,.7,[normal,normal,normal,normal]);
   }
   c([sample(0,0),sample(.5,0),sample(1,0)],.032,.007,rim,.42,.8);
  }
  c([[0,0,-.45],[.05,-.03,-.69],[-.02,-.01,-.92],[.08,0,-1.15]],.05,.009,body,.15,.65);
  for(const sign of [-1,1])s([sign*.14,.09,.43],[.045,.045,.045],shade,.1,0,10,6);
 }else if(kind===2){ // bifurcated bioluminescent coral
  for(let j=0;j<7;j++){const a=j*2.4,h=.62+(j%3)*.16,x=Math.cos(a)*.55,z=Math.sin(a)*.37,mid=[x*.51,-.1+h*.42,z*.52],top=[x,-.55+h,z];c([[0,-.7,0],mid,top],.10,.047,body,.12,.2);for(const sign of [-1,1]){const q=[x+sign*.14,top[1]+.18,z+sign*.08];t(top,q,.047,.016,rim,8,.48,.3);s(q,[.048,.048,.048],rim,.55,.2,8,5);}}
  s([0,-.64,0],[.35,.11,.30],shade,0,0,14,7);
 }else if(kind===3){ // clustered pearls with mineral collar
  s([0,-.31,0],[.73,.24,.52],shade,.1,0,24,11);
  for(let j=0;j<8;j++){const a=j*Math.PI*.25,x=Math.cos(a)*.43,z=Math.sin(a)*.33,k=.18+(j%3)*.038;s([x,-.04+(j%2)*.12,z],[k,k,k],body,.18,.05,16,10);}
  s([0,.14,.02],[.30,.30,.30],rim,.33,0,22,12);
 }else{ // radial anemone, curled bioluminescent petals
  s([0,0,0],[.25,.2,.25],rim,.65,0,20,10);
  for(let j=0;j<10;j++){const a=j*Math.PI*.2,point=r=>[Math.cos(a)*r,Math.sin(a)*r,.08+Math.sin(r*Math.PI)*.16];const tip=point(.85);c([point(.14),point(.43),point(.66),tip],.13,.045,body,.23,.55);s(tip,[.073,.073,.073],rim,.52,.3,10,6);}
 }
 return m.finish();
}
export function buildBeaconGeometry(){const m=meshBuilder(),{ellipsoid:s,tube:t}=m;const metal=[.21,.32,.37],gold=[.86,.64,.31],light=[.31,.99,.86];
 t([0,-.5,0],[0,.34,0],.30,.29,metal,16);t([0,-.54,0],[0,-.39,0],.39,.39,gold,16);t([0,.23,0],[0,.35,0],.38,.38,gold,16);s([0,.38,0],[.245,.27,.245],light,.83,0,20,12);t([0,.55,0],[0,.82,0],.026,.018,metal,8);s([0,.82,0],[.052,.052,.052],light,1,0,9,6);return m.finish();}
// One bounded WebGL 1 pipeline: water, world, and substantially different
// smooth-normal models share a directional lighting and water extinction pass.
const VS=`precision mediump float;attribute vec3 aPosition,aNormal,aColor;attribute float aGlow,aSway;
uniform float uAspect,uTime,uDepth,uFlow,uMotion,uModel,uSize,uYaw,uPitch,uActive;uniform vec2 uAnchor,uPilot;uniform vec3 uTint;
varying vec3 vColor,vPos,vNormal;varying vec2 vScreen;varying float vDistance,vGlow;
void main(){
 vec3 p=aPosition;vec3 n=aNormal;
 if(uModel<-.5){gl_Position=vec4(p.xy,0.999,1.);vColor=vec3(0.);vPos=p;vScreen=p.xy;vNormal=vec3(0.,0.,1.);vDistance=90.;vGlow=0.;return;}
 if(uModel>.5){
  float yaw=uYaw;float pitch=uPitch;
  if(uModel>1.5 && uModel<6.5){
   p.y+=sin(uTime*2.0+p.x*3.6+p.z*2.6)*aSway*.095*uMotion;
   p.x+=sin(uTime*1.4+p.y*3.1)*aSway*.1*uMotion;
  }
  if(uModel>2.5 && uModel<3.5){p.y+=abs(p.x)*sin(uTime*2.9)*.19*uMotion;float ca=.62,sa=.785;p=vec3(p.x,ca*p.y-sa*p.z,sa*p.y+ca*p.z);n=vec3(n.x,ca*n.y-sa*n.z,sa*n.y+ca*n.z);}
  float c=cos(yaw),s=sin(yaw);p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);n=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);
  float cp=cos(pitch),sp=sin(pitch);p=vec3(cp*p.x-sp*p.y,sp*p.x+cp*p.y,p.z);n=vec3(cp*n.x-sp*n.y,sp*n.x+cp*n.y,n.z);
  vec2 clip=vec2(2.*uAnchor.x-1.,1.-2.*uAnchor.y)+p.xy*vec2(uSize/uAspect,uSize);
  gl_Position=vec4(clip,-.36-p.z*.16,1.);vPos=p;vNormal=n;vColor=aColor*uTint;vDistance=.6;vGlow=aGlow;vScreen=clip;return;
 }
 if(aSway>1.5){float shoal=floor((-p.z+3.)/6.);float phase=shoal*1.65; p.x+=sin(uTime*.31+phase)*2.1*uMotion;p.y+=sin(uTime*.64+phase)*.24*uMotion;p.z+=sin(uTime*.24+phase)*.8*uMotion;p.x+=sin(uTime*5.+p.z)*max(0.,aSway-2.)*.10*uMotion;}
 else{p.x+=sin(uTime*.7+p.y*.9+p.z*.26)*aSway*.19*uMotion+uFlow*aSway*.12;}
 float d=7.2-p.z;float y=p.y+(uDepth-.5)*1.45;
 float x=p.x-(uPilot.x-.42)*2.8+sin(uTime*.12)*.18*uMotion;
 gl_Position=vec4(x*1.5/uAspect,y*1.5,(1.007*d-.40),d);
 vPos=p;vNormal=n;vColor=aColor;vDistance=d;vGlow=aGlow;vScreen=gl_Position.xy/d;
}`;
const FS=`precision mediump float;varying vec3 vColor,vPos,vNormal;varying vec2 vScreen;varying float vDistance,vGlow;
uniform vec3 uWater;uniform vec2 uPilot;uniform float uTime,uLight,uModel,uEnv,uActive,uMotion,uFacing,uDetail;
float grain(vec3 p){return sin(p.x*2.71+p.y*4.27+p.z*3.03)*sin(p.x*4.7-p.z*5.13+p.y);}
float caustic(vec3 p){
 vec2 q=p.xz*.92+vec2(sin(p.y*1.6)*.32,uTime*.09);
 float a=sin(q.x*2.9+sin(q.y*2.1+uTime*.47));
 float b=sin(q.y*3.5+sin(q.x*2.3-uTime*.39));
 return pow(1.-abs(a*b),12.);
}
void main(){
 if(uModel<-.5){
  vec2 uv=vScreen*.5+.5;
  float rim=max(0.,1.-length((uv-vec2(.4,.92))*vec2(.84,1.25)));
  vec3 deep=uWater*vec3(.35,.43,.62),shallow=uWater*vec3(1.24,1.55,1.64)+vec3(.018,.024,.025);
  vec3 color=mix(deep,shallow,pow(uv.y,.8));
  float x=uv.x+.42*(1.-uv.y);
  float shaft=pow(max(0.,sin(x*23.+sin(x*5.+uTime*.12))),6.)+.45*pow(max(0.,sin(x*47.+uTime*.21)),8.);
  color+=uWater*shaft*pow(uv.y,1.4)*uEnv*.28;
  float surface=pow(max(0.,sin(uv.x*68.+sin(uv.y*30.+uTime*.23)*2.+uTime*.28)),7.)*smoothstep(.82,1.,uv.y);
  color+=vec3(.12,.25,.26)*surface*uEnv*.38; color+=uWater*rim*.24;
  gl_FragColor=vec4(color,1.);return;
 }
 vec3 n=normalize(vNormal);float lambert=max(0.,dot(n,normalize(vec3(-.36,.85,.36))));
 float bounced=max(0.,dot(n,normalize(vec3(.44,-.4,.7))));float rim=pow(1.-abs(n.z),2.);
 float detail=grain(vPos*1.2);float micro=grain(vPos*5.8);float fleck=(detail*.11+micro*.047)*uDetail;
 float ca=caustic(vPos)*uEnv*(.06+.29*max(n.y,0.))*uLight;
 vec3 color;
 if(uModel>.5){
  float spec=pow(max(0.,dot(n,normalize(vec3(-.4,.65,.68)))),uModel<1.5?34.:16.);
  color=vColor*(.39+lambert*.88+bounced*.19)+vColor*max(vGlow,0.)*.83+vec3(.67,.86,.92)*spec*.34;
  color+=uWater*rim*.30;
  if(uModel<1.5){color+=vec3(.05,.12,.16)*rim; color*=1.+micro*.026;}
  else if(uModel<6.5){float spots=pow(max(0.,sin(vPos.x*19.+vPos.y*6.)*sin(vPos.z*16.-vPos.y*11.)),6.);color+=vColor*spots*(.18+.2*(1.-uEnv));color+=vColor*rim*.20;}
 }else{
  vec2 d=vScreen*.5+.5-vec2(uPilot.x,1.-uPilot.y);
  float forward=d.x*uFacing;float cone=smoothstep(0.,.035,forward)*(1.-smoothstep(.085,.16,abs(d.y)-forward*.19))*(1.-smoothstep(.06,.30,forward))*uActive;
  float cavity=.77+.23*smoothstep(-4.65,-3.15,vPos.y);
  color=vColor*(.31+lambert*.74+bounced*.15+ca+fleck)*cavity+vColor*vGlow*1.1;
  color+=uWater*rim*.25+vColor*cone*.42;
  float fog=1.-exp(-vDistance*.054);color=mix(color,uWater*vec3(.97,1.23,1.38),fog*.94);
 }
 gl_FragColor=vec4(pow(max(color,vec3(0.)),vec3(.88)),1.);
}`;
const rgb=hex=>/^#[0-9a-f]{6}$/i.test(hex||'')?[parseInt(hex.slice(1,3),16)/255,parseInt(hex.slice(3,5),16)/255,parseInt(hex.slice(5,7),16)/255]:[1,1,1];
const lightDepth={reef:1.,garden:.38,cavern:.56,ruins:.80,abyss:.13};
export function createWorldRenderer(canvas){
 if(!canvas?.getContext)return null;
 let gl,program,worldBuffer,background,models=[],locations={},uniforms={},region='',count=0,ready=false,heading=1,pitch=0;
 const attributes=()=>{for(const [name,size,offset] of [['aPosition',3,0],['aNormal',3,3],['aColor',3,6],['aGlow',1,9],['aSway',1,10]]){const loc=locations[name];if(loc<0)continue;gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,44,offset*4);}};
 function modelBuffer(geometry){const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,geometry,gl.STATIC_DRAW);return {buffer,count:geometry.length/11};}
 function init(){
  try{
   gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:false});if(!gl){console.warn('BreatheQuest: WebGL unavailable; using compatibility renderer.');return false;}
   function shader(type,src){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){const detail=gl.getShaderInfoLog(sh);gl.deleteShader(sh);throw Error('Shader unavailable: '+detail);}return sh;}
   const vs=shader(gl.VERTEX_SHADER,VS),fs=shader(gl.FRAGMENT_SHADER,FS);program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Program unavailable: '+gl.getProgramInfoLog(program));
   for(const n of ['aPosition','aNormal','aColor','aGlow','aSway'])locations[n]=gl.getAttribLocation(program,n);
   for(const n of ['uAspect','uTime','uDepth','uFlow','uMotion','uWater','uLight','uModel','uSize','uYaw','uPitch','uAnchor','uPilot','uTint','uEnv','uActive','uFacing','uDetail'])uniforms[n]=gl.getUniformLocation(program,n);
   worldBuffer=gl.createBuffer();models=[buildVesselGeometry(),...Array.from({length:5},(_,i)=>buildSpecimenGeometry(i)),buildBeaconGeometry()].map(modelBuffer);
   const quad=[];for(const [x,y] of [[-1,-1],[1,-1],[-1,1],[-1,1],[1,-1],[1,1]])quad.push(x,y,0,0,0,1,0,0,0,0,0);background=modelBuffer(new Float32Array(quad));
   gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,1);region='';return true;
  }catch(e){console.warn('BreatheQuest: WebGL initialization failed:',e?.message||'unknown issue');return false;}
 }
 ready=init();
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;});
 canvas.addEventListener('webglcontextrestored',()=>{ready=init();});
 if(!ready)return null;
 const finite=(x,fallback)=>Number.isFinite(x)?x:fallback;
 return {
  render(terrain,w,h,{time=0,depth=.5,x=.42,steer=0,horizontal=0,facing=1,motion=true,flow=0,illumination=1,quality='auto',active=false,specimens=[],beacons=[]}={}){
   if(!ready||w<=0||h<=0)return false;
   try{
    const scale=quality==='low'?.65:Math.min(globalThis.devicePixelRatio||1,quality==='high'?2:1.25),cw=Math.max(1,Math.round(w*scale)),ch=Math.max(1,Math.round(h*scale));
    if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
    gl.viewport(0,0,cw,ch);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);
    const f=(n,v)=>gl.uniform1f(uniforms[n],v),v2=(n,a,b)=>gl.uniform2f(uniforms[n],a,b);
    const pilot=clamp(finite(x,.42),.1,.9),dep=clamp(finite(depth,.5),0,1);
    heading=motion?heading+(finite(facing,1)-heading)*.16:finite(facing,1);pitch=motion?pitch+(-finite(steer,0)*.16-pitch)*.12:0;
    f('uAspect',cw/ch);f('uTime',motion?finite(time,0)%180:0);f('uDepth',dep);f('uFlow',motion?clamp(finite(flow,0),-1,1):0);f('uMotion',motion?1:0);f('uLight',clamp(finite(illumination,1),0,2));f('uEnv',lightDepth[terrain]??1);f('uActive',active?1:0);f('uFacing',facing<0?-1:1);f('uDetail',quality==='low'?.45:1);v2('uPilot',pilot,dep);gl.uniform3fv(uniforms.uWater,(palettes[terrain]||palettes.reef).water);
    function drawBuffer(b){gl.bindBuffer(gl.ARRAY_BUFFER,b.buffer);attributes();gl.drawArrays(gl.TRIANGLES,0,b.count);}
    f('uModel',-1);gl.disable(gl.DEPTH_TEST);drawBuffer(background);gl.enable(gl.DEPTH_TEST);
    gl.bindBuffer(gl.ARRAY_BUFFER,worldBuffer);
    if(region!==terrain){const geometry=buildWorldGeometry(terrain);count=geometry.length/11;gl.bufferData(gl.ARRAY_BUFFER,geometry,gl.STATIC_DRAW);region=terrain;}
    f('uModel',0);attributes();gl.drawArrays(gl.TRIANGLES,0,count);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    function model(id,px,py,size,tint,yaw,tilt){f('uModel',id+1);v2('uAnchor',px,py);f('uSize',size/h);f('uYaw',yaw);f('uPitch',tilt);gl.uniform3fv(uniforms.uTint,tint);drawBuffer(models[id]);}
    for(const p of specimens.slice(0,5)){if(!Number.isInteger(p.kind)||p.kind<0||p.kind>4||!Number.isFinite(p.x)||!Number.isFinite(p.y))continue;const bob=motion?Math.sin(time*.9+p.kind*1.7)*.006:0;const c=rgb(p.color).map(v=>v*(p.lit?1:.84));model(p.kind+1,p.x,p.y+bob,w<500?55:78,c,p.kind===1?.35:.35+Math.sin((motion?time:0)*.42+p.kind)*.32,p.kind===1?.13:0);}
    for(const p of beacons.slice(0,4)){if(!Number.isFinite(p.x)||!Number.isFinite(p.y))continue;model(6,p.x,p.y,w<500?30:43,rgb(p.color),.35+(motion?Math.sin(time*.8)*.4:0),0);}
    model(0,pilot,dep,Math.min(h*.46,w<500?96:150),[1,1,1],.22+(1-heading)*Math.PI*.5,pitch);
    return !gl.isContextLost();
   }catch(e){ready=false;console.warn('BreatheQuest: WebGL render failed:',e?.message||'unknown issue');return false;}
  }
 };
}
