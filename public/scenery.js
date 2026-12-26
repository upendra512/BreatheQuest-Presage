// Original procedural scenery, no external assets, no sensor data storage.
export function paintScenery(ctx,w,h,region,effect,t,highContrast=false){
 const tone=region.accent,terrain=region.terrain;
 // Layered distant topography and a subtle vignette create depth.
 for(let layer=0;layer<3;layer++){
  ctx.beginPath();ctx.moveTo(0,h);
  for(let x=0;x<=w+20;x+=20){
   const y=h*(.62+layer*.095)+Math.sin(x*.012+layer*2)*h*.035+Math.cos(x*.023+layer)*h*.028;
   ctx.lineTo(x,y);
  }
  ctx.lineTo(w,h);ctx.fillStyle=['#07203955','#06192899','#061523bb'][layer];ctx.fill();
 }
 const shine=ctx.createRadialGradient(w*.35,h*.12,0,w*.45,h*.18,Math.max(w,h)*.85);
 shine.addColorStop(0,highContrast?'#ffffff20':tone+'30');shine.addColorStop(1,'#00000000');ctx.fillStyle=shine;ctx.fillRect(0,0,w,h);
 ctx.save();ctx.globalAlpha=.68;
 if(terrain==='cavern'){
  for(let i=0;i<17;i++){
   const x=w*(i+.5)/17,base=h*(.98-(i%3)*.03),height=h*(.06+(i*19%17)*.008),width=13+i%4*5;
   ctx.fillStyle=i%2?'#265b77':'#3c89a1';
   ctx.beginPath();ctx.moveTo(x-width,base);ctx.lineTo(x-width*.6,base-height*.8);ctx.lineTo(x,base-height);ctx.lineTo(x+width*.65,base-height*.76);ctx.lineTo(x+width,base);ctx.closePath();ctx.fill();
   ctx.strokeStyle=tone+'77';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,base-height);ctx.lineTo(x,base);ctx.stroke();
  }
  ctx.fillStyle='#051322ce';ctx.beginPath();ctx.moveTo(0,0);for(let i=0;i<=14;i++)ctx.lineTo(i*w/14,h*(.07+(i*13%9)*.018));ctx.lineTo(w,0);ctx.fill();
 }else if(terrain==='ruins'){
  const y=h*.85;ctx.strokeStyle='#bbad8755';ctx.fillStyle='#294a4a';
  for(let i=0;i<5;i++){const x=w*(.13+i*.18),height=h*(.18+(i%3)*.065);ctx.fillRect(x-12,y-height,24,height);ctx.strokeRect(x-12,y-height,24,height);ctx.fillRect(x-18,y-height-5,36,12);ctx.fillRect(x-17,y-9,34,9);}
  ctx.lineWidth=16;ctx.strokeStyle='#67736c';ctx.beginPath();ctx.arc(w*.49,y-h*.15,w*.13,Math.PI,0);ctx.stroke();
 }else if(terrain==='abyss'){
  for(let i=0;i<9;i++){const x=w*(i+.5)/9,y=h*.95;ctx.fillStyle='#181e39';ctx.beginPath();ctx.moveTo(x-16,y);ctx.lineTo(x-8,y-h*.09);ctx.lineTo(x+7,y-h*.12);ctx.lineTo(x+16,y);ctx.fill();ctx.strokeStyle=tone+'4f';ctx.beginPath();ctx.moveTo(x,y-h*.12);ctx.lineTo(x+Math.sin(t+i)*4,y-h*.2);ctx.stroke();}
 }else if(terrain==='garden'){
  for(let i=0;i<22;i++){const x=w*(i+.5)/22,y=h*.93,stem=h*(.045+(i%5)*.019);ctx.strokeStyle='#6f6faa';ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+effect.creatureSway,y-stem*.6,x+effect.creatureSway*.6,y-stem);ctx.stroke();ctx.fillStyle=tone+'99';ctx.beginPath();ctx.arc(x+effect.creatureSway*.6,y-stem,3+i%4,0,Math.PI*2);ctx.fill();}
 }else{
  // Distant kelp fronds, behind the foreground reef.
  for(let i=0;i<20;i++){const x=w*(i+.5)/20,y=h*.98,stem=h*(.06+(i%6)*.025);ctx.strokeStyle='#3d917b88';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+Math.sin(t+i)*10+effect.creatureSway,y-stem*.55,x+5,y-stem);ctx.stroke();}
 }
 ctx.restore();
 // School of distant fish; purely decorative in practice; motion follows signed flow in live.
 ctx.fillStyle=tone+'52';
 for(let i=0;i<26;i++){
  const x=((i*97+t*12+effect.particleDrift)%w+w)%w,y=h*(.18+(i*37%53)/100)+Math.sin(i+t)*4;
  ctx.beginPath();ctx.ellipse(x,y,5,2,0,0,Math.PI*2);ctx.moveTo(x-4,y);ctx.lineTo(x-9,y-3);ctx.lineTo(x-9,y+3);ctx.closePath();ctx.fill();
 }
 const vignette=ctx.createRadialGradient(w*.5,h*.42,Math.min(w,h)*.22,w*.5,h*.45,Math.max(w,h)*.71);
 vignette.addColorStop(0,'#00000000');vignette.addColorStop(1,'#020818aa');ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
}
