import test from 'node:test';
import assert from 'node:assert/strict';
import {auditSplit,parseRows,presets} from '../tensor_lens/static/learn/time-series-label-leakage/audit.mjs';
const run=(p,gap=p.gap)=>auditSplit(p.text,p.fit,gap);
test('five removed rows do not remove two days with three stores per day',()=>{
  const r=run(presets.panel);
  assert.deepEqual(r.leaks.map(x=>x.id),['07-A']);
  assert.equal(r.allowed.length,6);
  assert.equal(r.future.length,3);
  assert.equal(run(presets.panel,6).leaks.length,0);
});
test('two rows are sufficient in the equally spaced single-series example',()=>{
  assert.equal(run(presets.single).leaks.length,0);
  assert.equal(run(presets.single,1).leaks.length,1);
});
test('same-instant label is conservative and shuffled input sorts by prediction',()=>{
  const fit='2026-01-09T09:00:00Z';
  const a=auditSplit('row,prediction_at,label_ready_at\nb,2026-01-08T09:00:00Z,'+fit+
     '\na,2026-01-07T09:00:00Z,2026-01-08T01:00:00Z',fit,0);
  assert.deepEqual(a.candidates.map(x=>x.id),['a','b']);
  assert.deepEqual(a.leaks.map(x=>x.id),['b']);
});
test('bad timestamps fail closed',()=>{
  assert.throws(()=>parseRows('row,prediction_at,label_ready_at\na,2026-02-30T09:00:00Z,2026-03-01T01:00:00Z'),/real UTC/);
  assert.throws(()=>run(presets.panel,1.5),/whole number/);
});
