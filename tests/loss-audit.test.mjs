import {test} from 'node:test';
import assert from 'node:assert/strict';
import {auditLoss} from '../prototypes/loss-audit.mjs';
const approx=(a,b)=>assert(Math.abs(a-b)<1e-12);
test('an equal vote per batch can pick the wrong checkpoint',()=>{
  const {targets,summaries:[a,b]}=auditLoss('64,.4,.55\n4,1.4,.55');
  assert.equal(targets,68);
  assert(a.mean>b.mean&&a.perTarget<b.perTarget);
  approx(a.mean,.9);approx(a.perTarget,31.2/68);
});
test('equal batch sizes agree; weighted mean survives splitting a batch',()=>{
  const equal=auditLoss('64,.4,.55\n64,1.4,.55');
  for(const s of equal.summaries)approx(s.mean,s.perTarget);
  const split=auditLoss('32,.4,.55\n32,.4,.55\n4,1.4,.55');
  approx(split.summaries[0].perTarget,31.2/68);
});
test('fully ignored batches do not enter either denominator',()=>{
  const r=auditLoss('4,.2,.3\n0,-,-');
  assert.equal(r.ignored,1);assert.equal(r.targets,4);
  approx(r.summaries[0].perTarget,.2);
  assert.throws(()=>auditLoss('0,-,-'),/No valid targets/);
});
test('reject incomplete, unsafe, or nonnumeric values',()=>{
  for(const input of ['','count,A,B','4,.2','4,NaN,.2','4,.2,1e400','4,,.2','4,0x2,.1','0,.2,.3','1.5,.2,.3','9007199254740991,.2,.3\n2,.2,.3'])
    assert.throws(()=>auditLoss(input));
});
