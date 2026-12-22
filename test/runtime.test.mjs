import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parsePort} from '../runtime.mjs';

test('server port is deterministic and validated',()=>{
  assert.equal(parsePort(undefined),4173);
  assert.equal(parsePort('4187'),4187);
  for(const value of ['0','65536','12.5','abc',''])assert.throws(()=>parsePort(value),/PORT/);
});
