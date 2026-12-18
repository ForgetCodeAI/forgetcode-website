import assert from 'node:assert/strict';
import {test} from 'node:test';
import {compare} from '../tensor_lens/static/learn/grayscale-convolution/compare.mjs';

test('summed weights preserve repeated pixel outputs; an average scales them', () => {
  for (const gray of [0,.1,.6,1]) {
    const result = compare(gray);
    assert.ok(Math.abs(result.sum-result.reference) < 1e-12);
    assert.ok(Math.abs(result.mean * 3-result.reference) < 1e-12);
  }
});
test('RGB normalization happens before multiplication and breaks raw sum equivalence', () => {
  const result = compare(.6,true);
  assert.equal(result.reference.toFixed(4),'5.2368');
  assert.equal(result.sum.toFixed(2),'4.20');
  assert.equal(result.mean.toFixed(2),'1.40');
  assert.equal(new Set(result.inputs).size,3);
  for (const gray of [-.1,1.1,NaN,Infinity,'0.6']) assert.throws(()=>compare(gray),RangeError);
});
