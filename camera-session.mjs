import {randomBytes} from 'node:crypto';
import {TideSignal} from './signal.mjs';
import {ExpandedSignals,SENSOR_PROFILES} from './expanded-signals.mjs';
const TOKEN_TTL_MS=3600000;
// Only allowlisted guidance is exposed; never forward native strings or credentials.
const validationHints={0:'Signal validated; collecting live samples. Breathe normally.',1:'Face not detected. Face the camera.',2:'Only one person should be in frame.',3:'Center your face in the camera.',4:'Adjust distance from the camera.',5:'Camera image too dark. Add light in front of you.',6:'Camera image too bright. Avoid backlighting.',7:'Upper chest not visible. Adjust framing.',10:'Camera tuning. Please wait.',11:'Camera frame rate too low. Improve lighting, close other camera apps and try the 640x480 / 30 fps profile.',12:'Too much movement. Sit comfortably and breathe normally.',13:'Move slightly away from the camera.',14:'Move slightly closer to the camera.',15:'Adjust camera angle; face too high.',16:'Adjust camera angle; face too low.',17:'Face the camera directly.'};

export class CameraSession {
  constructor(makeAdapter, clock=Date.now) {
    this.makeAdapter=makeAdapter;this.clock=clock;this.tokens=new Map();this.signal=new TideSignal(clock);this.expanded=new ExpandedSignals(clock);this.profile='chest';
    this.owner=null;this.state='idle';this.generation=0;this.hint='Camera is off';
  }
  issue() {
    const now=this.clock();
    for(const [t,time] of this.tokens)if(t!==this.owner&&now-time>TOKEN_TTL_MS)this.tokens.delete(t);
    while(this.tokens.size>=64){const t=[...this.tokens.keys()].find(t=>t!==this.owner);this.tokens.delete(t);}
    const token=randomBytes(24).toString('hex');this.tokens.set(token,now);return token;
  }
  authorized(token){
    if(!this.tokens.has(token))return false;
    if(token!==this.owner&&this.clock()-this.tokens.get(token)>TOKEN_TTL_MS){this.tokens.delete(token);return false;}
    return true;
  }
  async start(token,key,profile='chest'){
    if(!SENSOR_PROFILES.includes(profile))throw Error('Invalid sensor profile');
    if(!this.authorized(token))throw Error('Invalid session');
    if(this.owner||this.state==='stopping')throw Error('Camera is occupied. Stop the active tab first.');
    if(typeof key!=='string'||!key.trim())throw Error('Set PRESAGE_API_KEY in your terminal before starting.');
    key=key.trim();
    this.profile=profile;this.owner=token;this.state='starting';this.hint='Connecting to SmartSpectra';this.sdkVersion=null;this.signal.reset();this.expanded.reset();
    this.started=this.lastPing=this.clock();const id=++this.generation;const current=()=>id===this.generation;
    this.pending=(async()=>{
      let adapter;
      try{
        adapter=await this.makeAdapter(key,{
          status:status=>{if(current()&&status===3){this.state='measuring';this.hint='Breathe normally.';}else if(current()&&status===5)void this.stop(token,'Camera processing failed.');},
          validation:(code,description)=>{if(current()){this.signal.validate(code);this.expanded.validate(code);this.hint=Object.hasOwn(validationHints,code)?validationHints[code]:'Signal not validated. Adjust framing and lighting.';}},
          sample:(value,ts)=>{if(current())this.signal.ingest(value,ts);},
          expanded:sample=>{if(current()&&profile==='ecosystem')this.expanded.ingest(sample);},
          error:()=>{if(current())void this.stop(token,'SmartSpectra session closed after an error.');}
        },profile);
        if(!current()){await adapter.close();return;}
        this.adapter=adapter;this.sdkVersion=adapter.version;adapter.start();
      }catch{
        if(current()){this.hint='Camera unavailable. Verify the key, permissions and camera in your terminal.';this.generation++;this.signal.reset();this.expanded.reset();this.adapter=null;this.sdkVersion=null;this.state='stopping';try{if(adapter)await Promise.resolve().then(()=>adapter.close()).catch(()=>{});}finally{this.owner=null;this.state='idle';}throw Error(this.hint);}
      }
    })();
    await this.pending;
    return this.state;
  }
  async stop(token,reason='Camera stopped and signal cleared.'){
    if(this.owner!==token)return false;
    if(this.state==='stopping')return this.stopping;
    this.stopping=this.teardown(reason);return this.stopping;
  }
  async teardown(reason){
    ++this.generation;this.state='stopping';this.signal.reset();this.expanded.reset();this.hint=reason;
    const current=this.adapter;this.adapter=null;
    // Pending native initialization can never start an invalidated session.
    try{if(current)await Promise.resolve().then(()=>current.close()).catch(()=>{});await this.pending?.catch(()=>{});}catch{}
    finally{this.owner=null;this.state='idle';this.sdkVersion=null;this.signal.reset();this.expanded.reset();}
    return true;
  }
  status(token){
    if(this.owner!==token)return {live:false,tide:0,samples:0,quality:'off',state:'idle',hint:this.owner?'Camera occupied in another tab.':this.hint,secondsRemaining:0};
    const now=this.clock();
    if(now-this.started>=120000||now-this.lastPing>10000){void this.stop(token,'Camera session expired automatically.');return {live:false,tide:0,samples:0,quality:'off',state:'idle',hint:this.hint,secondsRemaining:0};}
    this.lastPing=now;
    return {...this.signal.snapshot(),profile:this.profile,...(this.profile==='ecosystem'?{expanded:this.state==='measuring'?this.expanded.snapshot():null}:{}),state:this.state,hint:this.hint,sdkVersion:this.sdkVersion,secondsRemaining:Math.max(0,Math.ceil((120000-(this.clock()-this.started))/1000))};
  }
  async tick(){if(this.owner&&this.state!=='stopping'&&(this.clock()-this.lastPing>10000||this.clock()-this.started>=120000))await this.stop(this.owner,'Camera session expired automatically.');}
}
