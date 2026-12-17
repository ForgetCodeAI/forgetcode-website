import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fibonacciTrace} from '../prototypes/fibonacci-trace.mjs';

test('calls count total work while peak frames measure live space',()=>{
  const trace=fibonacciTrace(5);
  assert.equal(trace.value,5);
  assert.equal(trace.calls,15);
  assert.equal(trace.maxDepth,5);
  assert.deepEqual(trace.steps.find(s=>s.stack.length===5).stack,[5,4,3,2,1]);
  assert.deepEqual(trace.steps.at(-1).stack,[]);
});
test('memoization hits do not descend, while the result and depth are unchanged',()=>{
  const trace=fibonacciTrace(5,true);
  assert.deepEqual([trace.value,trace.calls,trace.maxDepth,trace.hits],[5,9,5,3]);
  assert.equal(trace.steps.filter(e=>e.type==='hit').length,3);
  assert.ok(trace.steps.every((e,i)=>e.type!=='hit'||trace.steps[i+1].type==='return'));
});
test('all supported inputs agree across both modes, including zero',()=>{
  for(const [n,value] of [0,1,1,2,3,5,8,13,21,34].entries()){
    assert.equal(fibonacciTrace(n).value,value);
    assert.equal(fibonacciTrace(n,true).value,value);
  }
  assert.throws(()=>fibonacciTrace(-1),RangeError);
  assert.throws(()=>fibonacciTrace(10),RangeError);
});
