const test = require('node:test');
const assert = require('node:assert/strict');
const {PlaybackController} = require('../tensor_lens/static/playback.js');
const paused = (id=1) => ({status:'paused', explanation:{id,text:'Explain this line.'}, stack:[{function:'module'}]});
function setup(overrides={}) {
  let state=paused(), steps=0;
  const events=[];
  const hooks={ensureStarted:async()=>{},snapshot:()=>state,step:async()=>{steps++;state={status:'finished'};},speak:async()=>{},wait:async()=>{},onState:p=>events.push(p),onInfo:()=>{},onError:e=>{throw Error(e);},...overrides};
  return {player:new PlaybackController(hooks),get steps(){return steps;},events,setState:s=>state=s};
}
test('speech completes before stepping', async()=>{
  const order=[];let state=paused();
  const s=setup({snapshot:()=>state,speak:async()=>order.push('speak'),step:async()=>{order.push('step');state={status:'finished'};}});
  await s.player.play();assert.deepEqual(order,['speak','step']);assert.equal(s.player.playing,false);
});
test('pause during generation prevents a late response from advancing',async()=>{
  let complete;const pending=new Promise(resolve=>complete=resolve);
  const s=setup({speak:()=>pending});const run=s.player.play();await Promise.resolve();s.player.pause();complete();await run;
  assert.equal(s.steps,0);assert.equal(s.player.playing,false);
});
test('pause during initial start prevents narration and stepping',async()=>{
  let complete;const pending=new Promise(resolve=>complete=resolve);let speech=0;
  const s=setup({ensureStarted:()=>pending,speak:async()=>speech++});const run=s.player.play();s.player.pause();complete();await run;
  assert.equal(s.steps,0);assert.equal(speech,0);
});
test('breakpoint stops playback after one operation',async()=>{
  let state=paused(),steps=0,notice='';const s=setup({snapshot:()=>state,step:async()=>{steps++;state={...paused(2),reason:'breakpoint'};},onInfo:t=>notice=t});
  await s.player.play();assert.equal(steps,1);assert.match(notice,/breakpoint/);
});
test('same multiline statement is not narrated repeatedly',async()=>{
  let steps=0,speech=0,state=paused();const s=setup({snapshot:()=>state,speak:async()=>speech++,step:async()=>{steps++;if(steps===3)state={status:'finished'};}});
  await s.player.play();assert.equal(speech,1);assert.equal(steps,3);
});
test('speech failure pauses without executing the statement',async()=>{
  let error='';const s=setup({speak:async()=>{throw Error('audio failed');},onError:e=>error=e});
  await s.player.play();assert.equal(s.steps,0);assert.equal(error,'audio failed');assert.equal(s.player.playing,false);
});
test('pause while a Python step is in flight allows only that step to finish',async()=>{
  let complete,steps=0;const pending=new Promise(resolve=>complete=resolve);
  const s=setup({step:async()=>{steps++;await pending;}});
  const run=s.player.play();
  for(let i=0;i<4;i++)await Promise.resolve();
  s.player.pause();complete();await run;
  assert.equal(steps,1);assert.equal(s.player.playing,false);
});
