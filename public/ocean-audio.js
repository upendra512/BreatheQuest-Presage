// Original non-musical procedural sound design. No remote assets. Audio is
// explicitly opt-in, and releases the ambient source on mute/hidden tab.
export class OceanAudio {
 constructor(){this.context=null;this.master=null;this.ambient=null;this.enabled=false;}
 async setEnabled(enabled){
  this.enabled=!!enabled;
  if(!this.enabled){this.stop();return false;}
  try{
   const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)throw Error('Audio unavailable');
   if(!this.context){this.context=new C();this.master=this.context.createGain();this.master.gain.value=.26;this.master.connect(this.context.destination);}
   await this.context.resume();
   if(!this.enabled)return false;
   if(!this.ambient){
    const c=this.context,len=c.sampleRate*3,b=c.createBuffer(1,len,c.sampleRate),d=b.getChannelData(0);
    let seed=83123,last=0;for(let i=0;i<len;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;last=.965*last+.035*(seed/2147483648-1);d[i]=last;}
    const source=c.createBufferSource();source.buffer=b;source.loop=true;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=430;
    const gain=c.createGain();gain.gain.value=.38;source.connect(f).connect(gain).connect(this.master);source.start();this.ambient=source;
   }
   return true;
  }catch{this.enabled=false;this.stop();return false;}
 }
 stop(){if(this.ambient){try{this.ambient.stop();}catch{}this.ambient=null;}if(this.context?.state==='running')void this.context.suspend().catch(()=>{});}
 effect(kind){if(!this.enabled||this.context?.state!=='running')return;const c=this.context,t=c.currentTime,o=c.createOscillator(),g=c.createGain();const success=kind==='discovery';o.type='sine';o.frequency.setValueAtTime(success?900:650,t);o.frequency.exponentialRampToValueAtTime(success?1380:220,t+.19);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.20,t+.025);g.gain.exponentialRampToValueAtTime(.0001,t+.32);o.connect(g).connect(this.master);o.start();o.stop(t+.35);}
}
