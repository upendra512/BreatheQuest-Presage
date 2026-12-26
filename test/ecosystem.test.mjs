import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ecosystemState,signalState} from '../public/ecosystem.js';
test('validated signed motion maps to distinct world effects',()=>{const a=ecosystemState({live:true,tide:-1}),b=ecosystemState({live:true,tide:1});for(const k of ['flow','current','particleDrift','creatureSway','illumination'])assert.ok(a[k]<b[k]);assert.equal(a.source,'live');});
test('unvalidated, missing and nonfinite readings are neutral',()=>{for(const o of [{tide:1},{live:true,tide:NaN},{live:true,tide:Infinity}]){const s=ecosystemState(o);assert.equal(s.flow,0);assert.equal(s.illumination,1);assert.equal(s.source,'neutral');}});
test('reduced motion and zero visual strength suppress every effect',()=>{for(const o of [{reduced:true},{strength:0}]){const s=ecosystemState({live:true,tide:1,...o});for(const k of ['current','particleDrift','creatureSway'])assert.equal(s[k],0);assert.equal(s.illumination,1);}});
test('extreme but finite inputs are bounded',()=>{const s=ecosystemState({live:true,tide:999,strength:12});assert.equal(s.flow,1);assert.equal(s.current,26);});
test('camera states never label unvalidated samples as validated',()=>{assert.equal(signalState({state:'starting',live:true,quality:'live'}),'CONNECTING');assert.equal(signalState({state:'measuring',quality:'warming'}),'CALIBRATING');assert.equal(signalState({state:'measuring',quality:'reposition'}),'REPOSITION');assert.equal(signalState({state:'measuring',quality:'live',live:true}),'VALIDATED');assert.equal(signalState({state:'idle'}),'OFF');});
