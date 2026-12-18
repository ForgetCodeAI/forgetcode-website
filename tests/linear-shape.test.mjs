import {test} from 'node:test';
import assert from 'node:assert/strict';
import {diagnose,compareShape} from '../prototypes/linear-shape.mjs';
const image='mat1 and mat2 shapes cannot be multiplied (56x28 and 784x10)';
test('identify mismatched plain and unicode dimensions',()=>{
  assert.deepEqual(diagnose(image),{rows:56,actual:28,expected:784,outputs:10});
  assert.equal(diagnose(image.replaceAll('x','×')).expected,784);
});
test('flattened image fits while keeping positions gives a different output',()=>{
  const result=compareShape(image,'[2, 28, 28]');
  assert.deepEqual(result.flattensTo,[2,784]);
  assert.deepEqual(result.flattenOutput,[2,10]);
  assert.deepEqual(result.keepsAxes,[2,28,10]);
  assert.equal(result.flattenFits,true);
});
test('flattening token input still fails',()=>{
  const result=compareShape('mat1 and mat2 shapes cannot be multiplied (48x64 and 128x3)','2,24,64');
  assert.equal(result.flattenFits,false);
  assert.deepEqual(result.keepsAxes,[2,24,3]);
  assert.deepEqual(result.flattensTo,[2,1536]);
});
test('reject stale input shape, matching matrices, and invalid dimensions',()=>{
  assert.throws(()=>compareShape(image,'1,28,28'),/does not reproduce/);
  assert.throws(()=>compareShape(image,'2,0,28'),/positive/);
  assert.throws(()=>diagnose('mat1 and mat2 shapes cannot be multiplied (56x28 and 28x10)'),/already match/);
  assert.throws(()=>diagnose('unrelated traceback'),/Paste/);
});

test('shared case round-trips dimensions only; no raw traceback',async()=>{
  const {caseFragment,readCase}=await import('../prototypes/linear-shape.mjs');
  const payload=caseFragment('File /private/model.py\n'+image,'[2,28,28]');
  assert.equal(payload,'#case=56,28,784,10;2,28,28');
  const decoded=readCase(payload);
  assert.deepEqual(compareShape(decoded.error,decoded.shape).flattensTo,[2,784]);
  assert.equal(readCase(caseFragment(image)).shape,'');
});
test('shared cases reject unrelated markup and inconsistent dimensions',async()=>{
  const {caseFragment,readCase}=await import('../prototypes/linear-shape.mjs');
  assert.throws(()=>readCase('#case=<script>'));
  assert.throws(()=>readCase('#case=56,28,784,10;1,28,28'),/does not reproduce/);
  assert.throws(()=>readCase('#case=56,28,28,10'),/already match/);
  assert.throws(()=>caseFragment(image,'1,28,28'),/does not reproduce/);
});

test('single image uses all pixels without pretending its first axis is batch',async()=>{
  const {caseFragment,readCase}=await import('../prototypes/linear-shape.mjs');
  const raw='mat1 and mat2 shapes cannot be multiplied (28x28 and 784x128)';
  const {error,shape}=readCase(caseFragment(raw,'28,28'));
  const single=compareShape(error,shape);
  assert.equal(single.singleItemFits,true);
  assert.equal(single.flattenFits,false);
  assert.deepEqual(single.flattensTo,[28,28]);
  assert.equal(compareShape(image,'2,28,28').singleItemFits,false);
  assert.equal(compareShape(raw,'1,28,28').singleItemFits,true);
  assert.throws(()=>compareShape(raw,'27,28'),/does not reproduce/);
});

test('real inference example distinguishes feature count from the upstream batch axis',async()=>{
  const {readFile}=await import('node:fs/promises');
  const {readCase}=await import('../prototypes/linear-shape.mjs');
  const html=await readFile(new URL('../prototypes/linear-shape.html',import.meta.url),'utf8');
  const link=html.match(/href="(#case=[^"]+)">Load the original error/)[1];
  const {error,shape}=readCase(link);
  const spatial=(485-5+1)**2;
  assert.deepEqual(diagnose(error),{rows:16,actual:spatial,expected:16*spatial,outputs:256});
  const outcome=compareShape(error,shape);
  assert.equal(outcome.singleItemFits,true);
  assert.equal(outcome.flattenFits,false);
  assert.match(html,/model\(image\.unsqueeze\(0\)\)/);
  assert.match(html,/If the missing axis is a channel instead/);
});

test('worked example teaches without a reveal and its shared sample matches the debugger',async()=>{
  const {readFile}=await import('node:fs/promises');
  const {readCase}=await import('../prototypes/linear-shape.mjs');
  const html=await readFile(new URL('../prototypes/linear-shape.html',import.meta.url),'utf8');
  const section=html.match(/<section class="card" id="study-challenge"[\s\S]*?<\/section>/)[0];
  const message=section.match(/<textarea id="challenge-message"[^>]*>([\s\S]*?)<\/textarea>/)[1];
  assert.match(message,/nn.Linear\(128, 3\)\(x.flatten\(1\)\) gives/);
  assert.match(message,/\(4, 3\)[\s\S]*\(4, 8, 3\)/);
  assert.match(message,/https:\/\/forgetcode\.com\/learn\/pytorch-linear-shape-debugger\/#study-challenge/);
  assert.match(section, /\(4, 128\).*\(4, 3\)[\s\S]*\(4, 8, 3\)[\s\S]*<details>/);
  const {error,shape}=readCase(section.match(/id="challenge-case" href="([^"]+)"/)[1]);
  const result=compareShape(error,shape);
  assert.deepEqual(result.dims,[4,8,16]);
  assert.deepEqual(result.flattensTo,[4,128]);
  assert.deepEqual(result.flattenOutput,[4,3]);
  assert.deepEqual(result.keepsAxes,[4,8,3]);
  assert.equal(result.flattenFits,true);
  assert.match(html,/navigator\.clipboard\.writeText\(message\.value\)/);
});


test('recognized dtype mismatch gets dtype guidance without pretending to infer shapes',()=>{
  const line='mat1 and mat2 must have the same dtype, but got Double and Float';
  for(const input of [line,'Traceback (most recent call last):\n  RuntimeError: '+line]){
    assert.throws(()=>diagnose(input),/dtype mismatch, not a shape mismatch.*x\.dtype.*weight\.dtype.*flattening won’t change either/);
  }
  assert.throws(()=>diagnose('RuntimeError: mat1 and mat2 must have the same device'),/Paste the PyTorch line with both shapes/);
  assert.throws(()=>diagnose('RuntimeError: mat1 and mat2 shapes cannot be multiplied (bogus)'),/Paste the PyTorch line with both shapes/);
  assert.deepEqual(diagnose(image),{rows:56,actual:28,expected:784,outputs:10});
});
