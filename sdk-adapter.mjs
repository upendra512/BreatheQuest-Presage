import {extractChest} from './signal.mjs';
import {requestedMetricTypes,extractExpanded} from './expanded-signals.mjs';
export function captureConfiguration(cameras, env=process.env){
 const raw=env.BREATHEQUEST_CAMERA_INDEX;
 const index=raw===undefined?null:Number(raw);
 if(raw!==undefined&&(!/^\d+$/.test(raw)||!Number.isSafeInteger(index)||index>=cameras.length||!cameras[index]?.id))throw Error('Invalid camera index.');
 const profile=env.BREATHEQUEST_CAMERA_PROFILE??'default';
 if(!['default','low','720p'].includes(profile))throw Error('Invalid camera capture profile.');
 const options=profile==='low'?{width:640,height:480,fps:30}:profile==='720p'?{width:1280,height:720,fps:30}:{};
 return {id:index===null?null:cameras[index].id,options};
}
export async function makeSmartSpectraAdapter(key, handlers, profile='chest'){
 const {SmartSpectraSDK,CameraSelection,MetricType}=await import('@smartspectra/node-sdk');
 const {decodeMetrics}=await import('@smartspectra/node-sdk/messages');
 const cameras=SmartSpectraSDK.availableCameras();
 if(!cameras.length)throw Error('Native camera unavailable.');
 const capture=captureConfiguration(cameras);
 const sdk=new SmartSpectraSDK({apiKey:key,requestedMetrics:requestedMetricTypes(MetricType,profile),enableTelemetry:false,enableAccumulatedOutput:false});
 let closed=false;
 sdk.on('processingStatus',handlers.status);
 sdk.on('validationStatus',(code,_timestamp,description)=>handlers.validation(code,description));
 sdk.on('metrics',(buffer,timestamp)=>{try{const m=decodeMetrics(buffer);if(!Buffer.isBuffer(m)){handlers.sample(extractChest(m),timestamp);if(profile==='ecosystem')handlers.expanded?.(extractExpanded(m,timestamp));}}catch{handlers.validation(-1,'Signal decoding unavailable.');}});
 sdk.on('error',handlers.error);
 return {version:SmartSpectraSDK.version,start(){sdk.useCamera(capture.id===null?CameraSelection.default:CameraSelection.byId(capture.id),capture.options);sdk.start();},async close(){if(closed)return;closed=true;try{await sdk.stopAsync();}finally{await sdk.destroy();}}};
}
