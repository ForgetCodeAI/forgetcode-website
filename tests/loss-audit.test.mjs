import {test} from 'node:test';
import {readFile} from "node:fs/promises";
import assert from 'node:assert/strict';
import {auditLoss,exampleLosses,rebatchExample} from '../prototypes/loss-audit.mjs';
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

test('padding example separates the ignored row, the wrong divisor and the removed class',async()=>{
  const page=await readFile(new URL('../prototypes/loss-audit.html',import.meta.url),'utf8');
  const mean=(a,b)=>(-Math.log(a)-Math.log(b))/2;
  for(const n of [mean(.2,.4),mean(.2,.4)*2/3,mean(.2/(.2+.3),.4/(.5+.4))]){
    assert.ok(page.includes(n.toFixed(4)));
  }
  assert.match(page,/<tr class="pad-row"><th scope="row">PAD<\/th>/);
  assert.match(page,/p\[keep, :2\]\.log\(\), y\[keep\]/);
  assert.match(page,/id="ignore-index"[\s\S]+<summary>Skip the PAD row<\/summary>[\s\S]+<summary>Remove PAD as a possible prediction<\/summary>/);
});

test('checkpoint worksheet exercises the same calculator with new inputs',async()=>{
  const worksheet=await readFile(new URL('../tensor_lens/static/learn/pytorch-validation-loss-auditor/exercise.md',import.meta.url),'utf8');
  const html=await readFile(new URL('../prototypes/loss-audit.html',import.meta.url),'utf8');
  const rows=worksheet.match(/```csv\n([\s\S]+?)\n```/)[1];
  const first=auditLoss(rows),split=auditLoss(rows.replace('20,0.30,0.50','10,0.30,0.50\n10,0.30,0.50'));
  assert.equal(first.targets,22);
  approx(first.summaries[0].mean,.65);
  approx(first.summaries[0].perTarget,8/22);
  approx(split.summaries[0].mean,1.6/3);
  approx(split.summaries[0].perTarget,first.summaries[0].perTarget);
  assert.match(worksheet,/0\.3636[\s\S]+0\.5333/);
  assert.match(html,/href="\.\/exercise\.md" download/);
});


test('moving the divider can reverse naive ranking without changing any loss or correct mean',()=>{
  assert.deepEqual(exampleLosses,[
    [...Array(8).fill(.2),.9,.9],
    [...Array(8).fill(.4),.3,.3],
  ]);
  const equal=rebatchExample(5),unequal=rebatchExample(8);
  assert.deepEqual(equal.rows.map(x=>x.count),[5,5]);
  assert.deepEqual(unequal.rows.map(x=>x.count),[8,2]);
  for(const r of [equal,unequal]){
    assert.equal(r.targets,10);
    approx(r.summaries[0].perTarget,.34);
    approx(r.summaries[1].perTarget,.38);
  }
  approx(equal.summaries[0].mean,.34);
  approx(equal.summaries[1].mean,.38);
  approx(unequal.summaries[0].mean,.55);
  approx(unequal.summaries[1].mean,.35);
  assert.throws(()=>rebatchExample(9),/Choose/);
});
