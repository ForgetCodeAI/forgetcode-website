import test from 'node:test';
import assert from 'node:assert/strict';
import {compare} from '../prototypes/logits-check.mjs';

test('double softmax pulls both correct and wrong predictions toward 50%',()=>{
  for(const p of [.01,.05,.25,.5,.75,.95,.99]){
    const v=compare(p);
    const q=Math.exp(p)/(Math.exp(p)+Math.exp(1-p));
    assert.ok(Math.abs(q-v.actual)<1e-12);
    assert.ok(Math.abs(-Math.log(q)-v.mistakenLoss)<1e-12);
    if(p!==.5)assert.ok(Math.abs(q-.5)<Math.abs(p-.5));
  }
  assert.equal(compare(.95).expectedLoss.toFixed(4),'0.0513');
  assert.equal(compare(.95).mistakenLoss.toFixed(4),'0.3412');
  assert.equal(compare(.05).mistakenLoss.toFixed(4),'1.2412');
  assert.throws(()=>compare(0),RangeError);
});
