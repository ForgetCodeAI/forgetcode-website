const test=require('node:test');
const assert=require('node:assert/strict');
const {TutorialPlayback}=require('../tensor_lens/static/tutorial-playback.js');
const step={caption:'Whole scene',cues:[{at:0,text:'First'},{at:.4,text:'Second'}]};
const settle=async()=>{for(let i=0;i<6;i++)await Promise.resolve();};
function clip(){return {duration:10,currentTime:0,ended:false,error:null,plays:0,pauses:0,destroyed:false,play(){this.plays++;return Promise.resolve();},pause(){this.pauses++;},destroy(){this.destroyed=true;}};}
function setup(overrides={}){
 const clips=[],frames=[],errors=[],states=[],scheduled=new Map();let finished=0,id=0;
 const player=new TutorialPlayback(step,{load:async()=>{const c=clip();clips.push(c);return c;},frame:(p,t)=>frames.push([p,t]),state:p=>states.push(p),error:e=>errors.push(e.message),complete:()=>finished++,schedule:cb=>{scheduled.set(++id,cb);return id;},cancel:id=>scheduled.delete(id),...overrides});
 return {player,clips,frames,errors,states,get finished(){return finished;},tick(){const pending=[...scheduled.values()];scheduled.clear();pending.forEach(cb=>cb());}};
}
test('speech time drives motion and scene waits for the final clip to end',async()=>{
 const s=setup();await s.player.play();s.clips[0].currentTime=5;s.tick();assert.deepEqual(s.frames.at(-1),[.2,'First']);
 s.clips[0].currentTime=12;s.tick();assert.equal(s.finished,0);assert.equal(s.clips.length,1);
 s.clips[0].ended=true;s.tick();await settle();assert.equal(s.clips.length,2);assert.equal(s.finished,0);
 s.clips[1].currentTime=5;s.tick();assert.deepEqual(s.frames.at(-1),[.7,'Second']);
 s.clips[1].ended=true;s.tick();assert.equal(s.finished,1);assert.equal(s.player.progress,1);assert.equal(s.player.playing,false);
});
test('pause and resume retain the same audio and motion position',async()=>{
 const s=setup();await s.player.play();s.clips[0].currentTime=3;s.tick();s.player.pause();const p=s.player.progress;
 s.tick();assert.equal(s.player.progress,p);assert.equal(s.finished,0);assert.ok(s.clips[0].pauses);
 await s.player.play();assert.equal(s.clips.length,1);assert.equal(s.clips[0].currentTime,3);assert.equal(s.clips[0].plays,2);
});
test('pause during synthesis aborts the request and disposes a late result',async()=>{
 let resolve,signal;const c=clip();const s=setup({load:(_,a)=>{signal=a;return new Promise(r=>resolve=r);}});
 const pending=s.player.play();s.player.pause();assert.equal(signal.aborted,true);resolve(c);await pending;
 assert.equal(c.plays,0);assert.equal(c.destroyed,true);assert.equal(s.finished,0);
});
test('old synthesis cannot replace a newer resumed request',async()=>{
 const resolves=[],s=setup({load:()=>new Promise(r=>resolves.push(r))});
 const first=s.player.play();s.player.pause();const second=s.player.play();const a=clip(),b=clip();
 resolves[1](b);await second;resolves[0](a);await first;
 assert.equal(s.player.clip,b);assert.equal(a.destroyed,true);assert.equal(b.plays,1);
});
test('scrubbing selects the matching spoken cue and audio offset',async()=>{
 const s=setup();await s.player.play();s.player.seek(.7);assert.equal(s.player.playing,false);assert.equal(s.clips[0].destroyed,true);
 assert.equal(s.frames.at(-1)[1],'Second');await s.player.play();assert.ok(Math.abs(s.clips[1].currentTime-5)<1e-8);
 s.player.setRate(1.5);assert.equal(s.clips[1].playbackRate,1.5);
});
test('switching scenes destroys audio and prevents any late advancement',async()=>{
 const s=setup();await s.player.play();s.player.destroy();s.clips[0].ended=true;s.tick();await s.player.play();
 assert.equal(s.finished,0);assert.equal(s.clips[0].destroyed,true);assert.equal(s.clips[0].plays,1);
});
test('voice failures pause the scene and can be retried',async()=>{
 let fail=true;const c=clip(),s=setup({load:async()=>{if(fail)throw Error('offline voice failed');return c;}});
 await s.player.play();assert.deepEqual(s.errors,['offline voice failed']);assert.equal(s.finished,0);assert.equal(s.player.playing,false);
 fail=false;await s.player.play();assert.equal(c.plays,1);
});
test('a browser playback error pauses without advancing the scene',async()=>{
 const s=setup();await s.player.play();s.clips[0].error={message:'decode failed'};s.tick();
 assert.deepEqual(s.errors,['decode failed']);assert.equal(s.finished,0);assert.equal(s.clips[0].destroyed,true);
});
test('caption covers the lead-in before a first cue, and endpoint cues hold the final frame',async()=>{
 const {cuesFor}=require('../tensor_lens/static/tutorial-playback.js');
 const cues=cuesFor({caption:'Lead-in',cues:[{at:.5,text:'Old'},{at:.5,text:'New'},{at:1,text:'Final'}]});
 assert.deepEqual(cues,[{at:0,text:'Lead-in'},{at:.5,text:'New'},{at:1,text:'Final'}]);
 const s=setup();s.player.cues=cues;s.player.seek(1);assert.equal(s.player.progress,1);assert.equal(s.frames.at(-1)[1],'Final');
});
test('a final cue at 100 percent is spoken before completion, without restarting the scene',async()=>{
 const s=setup();s.player.cues=[{at:0,text:'Move'},{at:1,text:'Explain result'}];
 await s.player.play();s.clips[0].ended=true;s.tick();await settle();
 assert.equal(s.player.index,1);assert.equal(s.player.progress,1);assert.equal(s.player.finished,false);
 s.player.pause();await s.player.play();assert.equal(s.clips.length,2);
 s.clips[1].ended=true;s.tick();assert.equal(s.finished,1);assert.equal(s.player.finished,true);
});
