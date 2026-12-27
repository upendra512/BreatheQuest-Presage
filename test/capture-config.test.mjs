import {test} from 'node:test';
import assert from 'node:assert/strict';
import {captureConfiguration} from '../sdk-adapter.mjs';
const cams=[{id:'physical'},{id:'virtual'}];
test('capture configuration defaults to native selection without forced settings',()=>assert.deepEqual(captureConfiguration(cams,{}),{id:null,options:{}}));
test('explicit camera index and low resolution request 30fps',()=>assert.deepEqual(captureConfiguration(cams,{BREATHEQUEST_CAMERA_INDEX:'0',BREATHEQUEST_CAMERA_PROFILE:'low'}),{id:'physical',options:{width:640,height:480,fps:30}}));
test('invalid camera and profile fail before capture',()=>{for(const index of ['','-1','2','1.5','abc'])assert.throws(()=>captureConfiguration(cams,{BREATHEQUEST_CAMERA_INDEX:index}));assert.throws(()=>captureConfiguration(cams,{BREATHEQUEST_CAMERA_PROFILE:'unknown'}));});
