import {extractChest} from './signal.mjs';
export async function makeSmartSpectraAdapter(key, handlers){
 const {SmartSpectraSDK,CameraSelection,MetricType,decodeMetrics}=await import('@smartspectra/node-sdk');
 if(!SmartSpectraSDK.availableCameras().length)throw Error('Native camera unavailable.');
 const sdk=new SmartSpectraSDK({apiKey:key,requestedMetrics:[MetricType.CHEST_BREATHING],enableTelemetry:false,enableAccumulatedOutput:false});
 let closed=false;
 sdk.on('processingStatus',handlers.status);
 sdk.on('validationStatus',(code,_timestamp,description)=>handlers.validation(code,description));
 sdk.on('metrics',(buffer,timestamp)=>{try{const m=decodeMetrics(buffer);if(!Buffer.isBuffer(m))handlers.sample(extractChest(m),timestamp);}catch{handlers.validation(-1,'Signal decoding unavailable.');}});
 sdk.on('error',handlers.error);
 return {version:SmartSpectraSDK.version,start(){sdk.useCamera(CameraSelection.default);sdk.start();},async close(){if(closed)return;closed=true;try{await sdk.stopAsync();}finally{await sdk.destroy();}}};
}
