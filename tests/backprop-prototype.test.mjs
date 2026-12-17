import {test} from 'node:test';
import assert from 'node:assert/strict';
import {forward,experiment} from '../prototypes/backprop.mjs';
test('the two interventions change exactly one weight and match the lesson',()=>{
  assert.deepEqual(forward(1,3),{z:1,h:1,prediction:3,loss:4});
  const hidden=experiment('hidden',1.01);
  const output=experiment('output',3.01);
  assert.equal(hidden.next.loss.toFixed(4),'4.2436');
  assert.equal(output.next.loss.toFixed(4),'4.0401');
  assert.equal(output.next.h,1);
  assert.equal(forward(0,3).h,0);
});
test('both quoted gradients agree with an independent finite difference',()=>{
  for(const [layer,w] of [['hidden',1],['output',3]]){
    const a=experiment(layer,w-1e-5), b=experiment(layer,w+1e-5);
    assert.ok(Math.abs((b.next.loss-a.next.loss)/2e-5-b.gradient)<1e-7);
  }
});
