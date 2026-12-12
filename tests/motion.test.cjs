const test=require('node:test');const assert=require('node:assert/strict');
const {layout,prepare,frame,phase}=require('../tensor_lens/static/motion.js');
const motion={kind:'transpose',input_shape:[2,3],output_shape:[3,2],cells:Array.from({length:6},(_,i)=>({id:'c'+i,source:[Math.floor(i/3),i%3],target:[i%3,Math.floor(i/3)],value:7}))};
test('duplicate values retain six separate identities and land at the correct transposed coordinates',()=>{
 const scene=prepare(motion),start=frame(motion,scene,0),end=frame(motion,scene,1);
 motion.cells.forEach((c,i)=>{assert.equal(start[i].x,scene.source.points[c.source.join(',')].x);assert.equal(end[i].x,scene.target.points[c.target.join(',')].x);assert.equal(end[i].y,scene.target.points[c.target.join(',')].y);});
 assert.notEqual(end[1].y,end[0].y);assert.equal(end[1].x,end[0].x);
});
test('scrubbing is deterministic and reversible with real movement in between',()=>{
 const s=prepare(motion),middle=frame(motion,s,.5);
 assert.notDeepEqual(middle,frame(motion,s,0));assert.notDeepEqual(middle,frame(motion,s,1));
 frame(motion,s,.8);assert.deepEqual(frame(motion,s,.5),middle);
});
test('slicing fades excluded values without assigning them false destinations',()=>{
 const m={...motion,kind:'slice',output_shape:[2],cells:[{id:'keep',source:[0,1],target:[0],value:7},{id:'drop',source:[1,0],target:null,value:7}]};
 const end=frame(m,prepare(m),1);assert.equal(end[0].opacity,1);assert.ok(end[1].opacity<.1);assert.equal(end[1].selected,false);
});
test('reshape passes through an ordered strip and lands exactly in the output grid',()=>{
 const m={...motion,kind:'reshape',output_shape:[3,2],cells:motion.cells.map((c,i)=>({...c,target:[Math.floor(i/2),i%2]}))},s=prepare(m);
 frame(m,s,.5).forEach((c,i)=>{assert.equal(c.x,s.strip.points[String(i)].x);assert.equal(c.y,s.strip.points[String(i)].y);});
 assert.match(phase(m,.6),/Regroup/);
});
test('scalar, empty, higher-dimensional and sampled distant coordinates have finite bounded layouts',()=>{
 for(const [shape,coords] of [[[],[[]]],[[0],[]],[[2,3,4],Array.from({length:24},(_,i)=>[Math.floor(i/12),Math.floor(i/4)%3,i%4])],[[10000,10000],[[0,0],[9999,9999]]]]){
  const result=layout(shape,coords);assert.equal(Object.keys(result.points).length,coords.length);
  Object.values(result.points).forEach(p=>{for(const v of Object.values(p))assert.ok(Number.isFinite(v));assert.ok(p.x>=0&&p.x+p.w<=520);assert.ok(p.y>=0&&p.y+p.w<=330);});
 }
});
