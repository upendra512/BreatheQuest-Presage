// Original, non-musical procedural sound design. No remote assets. Audio remains
// opt-in; the engine uses game position and steering, never sensor measurements.
export class OceanAudio {
 constructor(){this.context=null;this.master=null;this.ambient=null;this.motor=null;this.ambFilter=null;this.ambGain=null;this.motorGain=null;this.enabled=false;this.lastAudioState=null;}
 async setEnabled(enabled){
  this.enabled=!!enabled;
  if(!this.enabled){this.stop();return false;}
  try{
   const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)throw Error('Audio unavailable');
   if(!this.context){this.context=new C();this.master=this.context.createGain();this.master.gain.value=.22;this.master.connect(this.context.destination);}
   await this.context.resume();
   if(!this.enabled){this.stop();return false;}
   if(!this.ambient){
    const c=this.context,len=c.sampleRate*4,b=c.createBuffer(1,len,c.sampleRate),d=b.getChannelData(0);
    let seed=83123,last=0;for(let i=0;i<len;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;last=.975*last+.025*(seed/2147483648-1);const edge=Math.min(1,i/(c.sampleRate*.12),(len-1-i)/(c.sampleRate*.12));d[i]=last*edge;}
    const source=c.createBufferSource();source.buffer=b;source.loop=true;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=410;
    const gain=c.createGain();gain.gain.value=.44;source.connect(f).connect(gain).connect(this.master);source.start();this.ambient=source;this.ambFilter=f;this.ambGain=gain;
    const motor=c.createOscillator(),motorFilter=c.createBiquadFilter(),motorGain=c.createGain();motor.type='triangle';motor.frequency.value=46;motorFilter.type='lowpass';motorFilter.frequency.value=150;motorGain.gain.value=0;motor.connect(motorFilter).connect(motorGain).connect(this.master);motor.start();this.motor=motor;this.motorGain=motorGain;
   }
   return true;
  }catch{this.enabled=false;this.stop();return false;}
 }
 update({depth=.5,steer=0,horizontal=0,active=false}={}){
  if(!this.enabled||this.context?.state!=='running'||!this.motor)return;
  const clamp=(n)=>Number.isFinite(n)?Math.max(0,Math.min(1,n)):0;
  const t=this.context.currentTime,power=active?Math.round(clamp(Math.hypot(steer,horizontal))*10)/10:0,d=Math.round(clamp(depth)*20)/20;
  const key=d+':'+power+':'+active;if(key===this.lastAudioState)return;this.lastAudioState=key;
  this.ambFilter.frequency.setTargetAtTime(470-d*215,t,.28);
  this.ambGain.gain.setTargetAtTime(active?.48:.28,t,.25);
  this.motor.frequency.setTargetAtTime(42+power*27,t,.10);
  this.motorGain.gain.setTargetAtTime(power*.11,t,.12);
 }
 stop(){for(const source of [this.ambient,this.motor])if(source){try{source.stop();}catch{}}this.ambient=null;this.motor=null;this.ambFilter=null;this.ambGain=null;this.motorGain=null;this.lastAudioState=null;if(this.context?.state==='running')void this.context.suspend().catch(()=>{});}
 effect(kind){
  if(!this.enabled||this.context?.state!=='running')return;const c=this.context,t=c.currentTime;
  // Short electronics-style chirps and pulses; no melody or soundtrack.
  const presets={sonar:[[680,200,.45,.18,0],[170,92,.48,.07,.035]],discovery:[[980,1500,.25,.13,0],[1420,1700,.14,.07,.065]],recovery:[[510,760,.14,.16,0],[1250,650,.22,.10,.08]],dock:[[150,85,.55,.13,0],[790,420,.38,.17,.04],[1250,620,.22,.09,.15]]};
  for(const [from,to,duration,level,delay] of presets[kind]||presets.discovery){const start=t+delay,o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(from,start);o.frequency.exponentialRampToValueAtTime(to,start+duration*.65);g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(level,start+.02);g.gain.exponentialRampToValueAtTime(.0001,start+duration);o.connect(g).connect(this.master);o.start(start);o.stop(start+duration+.02);}
 }
}
