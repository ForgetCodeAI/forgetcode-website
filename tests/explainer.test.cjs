const test=require('node:test');
const assert=require('node:assert/strict');
const {buildFrames}=require('../tensor_lens/static/explainer.js');
const recipe=(...operations)=>({operations});
test('literal sequence keeps its values and identities across a 3D reshape',()=>{
 const frames=buildFrames(recipe({kind:'arange',args:[48]},{kind:'reshape',args:[3,4,4]}));
 assert.equal(frames.at(-1).cells.length,48);
 assert.deepEqual(frames[1].cells.map(c=>[c.id,c.v]),frames.at(-1).cells.map(c=>[c.id,c.v]));
 assert.equal(new Set(frames.at(-1).cells.map(c=>c.color)).size,3);
 assert.match(frames.at(-1).formula,/3, 4, 4/);
});
test('large and dynamic arguments use a bounded labeled teaching example',()=>{
 for(const args of [[1000000],[null],[-5]]){
 const frames=buildFrames(recipe({kind:'arange',args},{kind:'reshape',args:[null]}));
 assert.ok(frames.every(f=>f.cells.length<=48));assert.match(frames.at(-1).formula,/illustrative/);
 }
});
test('negative-step sequences and excluded endpoint are preserved',()=>{
 const f=buildFrames(recipe({kind:'arange',args:[9,0,-2]}));
 assert.deepEqual(f.at(-1).cells.map(c=>c.v),[9,7,5,3,1]);
});
test('transpose moves each value to its swapped row and column',()=>{
 const f=buildFrames(recipe({kind:'transpose',args:[0,1]}));
 for(const c of f.at(-1).cells){assert.equal(c.x,35+Math.floor(c.id/4)*34);assert.equal(c.y,72+(c.id%4)*34);}
});
test('matrix multiplication explains a valid product',()=>{
 const f=buildFrames(recipe({kind:'matmul',args:[]}));assert.deepEqual(f.at(-1).cells.map(c=>c.v),[22,28,49,64]);
});
const {sliceIndices}=require('../tensor_lens/static/explainer.js');
test('Python-style index and slice boundaries include reverse and negative indexes',()=>{
 assert.deepEqual(sliceIndices(4,{type:'index',index:-1}),[3]);
 assert.deepEqual(sliceIndices(4,{type:'slice',bounds:[null,null,-1]}),[3,2,1,0]);
 assert.deepEqual(sliceIndices(4,{type:'slice',bounds:[1,99,2]}),[1,3]);
 assert.deepEqual(sliceIndices(4,{type:'slice',bounds:[null,-1,-1]}),[]);
});
test('layer indexing keeps 16 positions and removes the depth dimension',()=>{
 const frames=buildFrames(recipe({kind:'slice',shape:[3,4,4],selectors:[{type:'index',index:0}],label:'0'}));
 const shown=frames.at(-1).cells.filter(c=>c.opacity!==0);assert.deepEqual(shown.map(c=>c.v),Array.from({length:16},(_,i)=>i));
 assert.match(frames.at(-1).formula,/→ \(4, 4\)/);
});
test('column subscript selects one column in every row of every layer',()=>{
 const frames=buildFrames(recipe({kind:'slice',shape:[3,4,4],selectors:[{type:'slice',bounds:[null,null,null]},{type:'slice',bounds:[null,null,null]},{type:'index',index:1}],label:':, :, 1'}));
 assert.deepEqual(frames.at(-1).cells.filter(c=>c.opacity!==0).map(c=>c.v),Array.from({length:12},(_,i)=>i*4+1));assert.match(frames.at(-1).formula,/→ \(3, 4\)/);
});
test('ordinary statements still produce a visual flow',()=>{
 const f=buildFrames(recipe({kind:'flow',inputs:['x'],outputs:['y'],label:'Update y.'}));assert.equal(f.length,2);assert.equal(f.at(-1).formula,'x → y');
});
test('unsqueeze and repeat use the runtime shape through the complete chain',()=>{
 const f=buildFrames(recipe({kind:'unsqueeze',args:[0],shape:[3,4,4],source:'volume'},{kind:'repeat',args:[2,1,1,1],source:'volume'}));
 assert.match(f[1].formula,/\(1, 3, 4, 4\)/);
 assert.match(f.at(-1).formula,/= \(2, 3, 4, 4\)/);
 assert.ok(f.at(-1).labels.some(l=>l.text==='48 → 96 elements'));
 assert.equal(f.at(-1).cells.filter(c=>c.id>=200).length,2);
});
test('unsqueeze handles negative axes and repeat pads leading dimensions',()=>{
 const f=buildFrames(recipe({kind:'unsqueeze',args:[-1],shape:[2,3]}));assert.match(f.at(-1).formula,/\(2, 3, 1\)/);
 const r=buildFrames(recipe({kind:'repeat',args:[2,1,1],shape:[2,3]}));assert.match(r.at(-1).formula,/= \(2, 2, 3\)/);
});
test('import scene reflects aliases without suggesting tensors were created',()=>{
 const f=buildFrames(recipe({kind:'import',bindings:[{name:'torch',local:'th'}]}));assert.equal(f.at(-1).cells[1].v,'th');assert.match(f.at(-1).caption,/does not create a tensor/);
});
