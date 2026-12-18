import test from 'node:test';
import assert from 'node:assert/strict';
import {cases,inspectConv1d as inspect,squareExample} from '../tensor_lens/static/learn/pytorch-conv1d-shape-debugger/axes.mjs';

test('time-major input needs axis swap, preserving examples and time steps',()=>{
  const r=inspect(cases.sequence);
  assert.deepEqual(r.raw,[2,128,32]);
  assert.deepEqual(r.prepared,[2,32,128]);
  assert.equal(r.rawRead,128);
  assert.equal(r.expected,32);
  assert.equal(r.rawMatches,false);
  assert.equal(r.channelsMatch,true);
  assert.deepEqual(r.output,[2,64,65]);
});
test('groups changes expected channels, not input layout',()=>{
  const r=inspect(cases.grouped);
  assert.equal(r.expected,6);
  assert.equal(r.channelsMatch,false);
  assert.equal(r.transpose,false);
  assert.equal(r.output,null);
  assert.deepEqual(inspect({...cases.grouped,shape:'4,6,20'}).output,[4,6,18]);
});
test('a numerical match is not the same as identifying the declared channel axis',()=>{
  const r=inspect({...cases.sequence,shape:'2,32,32'});
  assert.equal(r.rawMatches,true);
  assert.equal(r.transpose,true);
  assert.equal(inspect({...cases.sequence,shape:'2,32,12'}).output,null);
});
test('equal shapes can produce different values',()=>{
  assert.deepEqual(inspect(cases.square).output,[1,1,2]);
  assert.deepEqual(inspect({...cases.square,layout:'NCL'}).output,[1,1,2]);
  assert.deepEqual(squareExample().unchanged,[21,32]);
  assert.deepEqual(squareExample().transposed,[41,74]);
});
test('reject invalid settings rather than producing a misleading correction',()=>{
  for(const override of [{shape:'2,128'},{shape:'2,1e2,32'},{groups:0},{groups:3},{padding:-1},{stride:0},{layout:'guess'}]){
    assert.throws(()=>inspect({...cases.sequence,...override}));
  }
  assert.equal(inspect({...cases.sequence,shape:'2,1,32',padding:0}).tooShort,true);
});

test('browser module renders both cases and rejects malformed input',async()=>{
  const fields=Object.fromEntries(Object.entries(cases.sequence).map(([k,v])=>[k,{value:String(v)}]));
  class Box {
    handlers={};
    replaceChildren(...children){this.children=children}
    append(...children){this.children=children}
    setAttribute(k,v){this[k]=v}
    addEventListener(k,fn){this.handlers[k]=fn}
  }
  const makeButton=id=>Object.assign(new Box(),{dataset:{case:id}});
  const buttons=[makeButton('sequence'),makeButton('grouped'),makeButton('square')];
  const nodes=Object.fromEntries(['check','before','after','step','out','view','problem','layer','square-note'].map(id=>[id,new Box()]));
  nodes.check.querySelectorAll=()=>buttons;
  nodes.check.elements={namedItem:key=>fields[key]};
  const prevD=globalThis.document,prevF=globalThis.FormData;
  globalThis.document={getElementById:id=>nodes[id],createElement:()=>new Box()};
  globalThis.FormData=class { *[Symbol.iterator]() { for (const [k,v] of Object.entries(fields)) yield [k,String(v.value)]; } };
  try {
    await import('../tensor_lens/static/learn/pytorch-conv1d-shape-debugger/ui.mjs');
    assert.match(nodes.out.textContent,/\[2, 64, 65\]/);
    assert.equal(nodes.before.children[1].className,'dim alert');
    buttons[1].handlers.click();
    assert.match(nodes.out.textContent,/has 8 but the layer expects 6/);
    buttons[2].handlers.click();
    assert.match(nodes['square-note'].textContent,/\[21, 32\].*\[41, 74\]/);
    fields.shape.value='not a shape';
    nodes.check.handlers.submit({preventDefault(){}});
    assert.equal(nodes.view.hidden,true);
    assert.match(nodes.problem.textContent,/three comma-separated/);
  } finally {globalThis.document=prevD;globalThis.FormData=prevF;}
});
