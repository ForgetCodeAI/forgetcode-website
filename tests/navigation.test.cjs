const test=require('node:test'),assert=require('node:assert/strict');
const {build,lineIndex,encode,decode}=require('../tensor_lens/static/navigation.js');
const events=[{id:1,line:1,kind:'line'},{id:2,line:3,kind:'operation',op:'aten.arange.default'},{id:3,line:3,kind:'line'},{id:4,line:5,kind:'operation',op:'aten.select.int'},{id:5,line:5,kind:'operation',op:'aten.select.int'},{id:6,line:5,kind:'line'},{id:7,line:6,kind:'line'},{id:8,line:5,kind:'operation',op:'aten.select.int'},{id:9,line:5,kind:'line'}];
test('execution order drives navigation and compound lines retain distinct operations',()=>{
 const entries=build(events,null,'');assert.deepEqual(entries.map(e=>e.event.id),[1,2,4,5,7,8]);
 assert.equal(lineIndex(entries,5,0),3);assert.equal(lineIndex(entries,5,2),3);assert.equal(lineIndex(entries,5,4),5);assert.equal(lineIndex(entries,99,0),-1);
});
test('narration is attached to runtime events by operation occurrence, not tutorial ordering',()=>{
 const t={code:'source',steps:[{id:'second',line:5,op:'aten.select.int',occurrence:1},{id:'first',line:5,op:'aten.select.int',occurrence:0}]};
 const entries=build(events,t,'source');assert.equal(entries[2].step.id,'first');assert.equal(entries[3].step.id,'second');assert.equal(entries[5].step,null);
 assert.ok(build(events,t,'edited').every(e=>e.step===null));
});
test('footer seek and line clicks encode the same cursor, including reverse seek and end',()=>{
 const entries=build(events,null,'');const index=lineIndex(entries,5,0);
 assert.deepEqual(decode(encode(index,.375),entries.length),{index,progress:.375});
 assert.deepEqual(decode(0,entries.length),{index:0,progress:0});
 assert.deepEqual(decode(entries.length*1000,entries.length),{index:entries.length-1,progress:1});
 assert.deepEqual(decode(-500,0),{index:0,progress:0});
});
test('breakpoint or truncated traces never invent unavailable tutorial events',()=>{
 const t={code:'source',steps:[{id:'not-yet-run',line:10,op:'aten.view.default',occurrence:0}]};
 const entries=build(events.slice(0,1),t,'source');assert.equal(entries.length,1);assert.equal(entries[0].step,null);
 assert.equal(lineIndex(entries,10),-1);
});
