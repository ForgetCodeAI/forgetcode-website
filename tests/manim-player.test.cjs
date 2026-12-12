const test=require('node:test'),assert=require('node:assert/strict');
const {ManimVideo,AuthoredScene,validMedia,timeFor}=require('../tensor_lens/static/manim-player.js');
const {TutorialPlayback}=require('../tensor_lens/static/tutorial-playback.js');
const {build,lineIndex,encode,decode}=require('../tensor_lens/static/navigation.js');
const manifest=require('../tensor_lens/static/tutorials.json');
const media=manifest.tutorials[0].steps.find(s=>s.id==='reshape').media;
class Video extends EventTarget{
 constructor(){super();this.readyState=2;this.duration=10;this._time=0;this.seeking=false;this.seeks=[];this.plays=0;this.pauses=0;}
 get currentTime(){return this._time;}
 set currentTime(v){this._time=v;this.seeking=true;this.seeks.push(v);}
 settle(){this.seeking=false;this.dispatchEvent(new Event('seeked'));}
 pause(){this.pauses++;}load(){}removeAttribute(){}play(){this.plays++;}
}
test('all Manim clips have valid local paths and timing',()=>{
 const t=manifest.tutorials[0];assert.equal(t.steps.length,8);assert.ok(t.steps.every(s=>validMedia(s.media)));
 assert.equal(validMedia({...media,src:'https://example.com/a.mp4'}),false);
 assert.equal(validMedia({...media,src:'/tutorial-media/../secret.mp4'}),false);
 assert.equal(validMedia({...media,duration:Infinity}),false);
 assert.equal(timeFor(1,10),10-1/30);
});
test('video follows the latest frame while seeking and supports reverse scrubbing',()=>{
 const v=new Video(),p=new ManimVideo(v,media);p.seek(.2);p.seek(.5);p.seek(.7);
 assert.deepEqual(v.seeks,[2]);v.settle();assert.equal(v.currentTime,7);v.settle();p.seek(.1);assert.equal(v.currentTime,1);
 assert.equal(v.plays,0);p.destroy();v.settle();p.seek(.9);assert.equal(v.currentTime,1);
});
test('loading a video can be cancelled before narration starts',async()=>{
 const v=new Video();v.readyState=0;const p=new ManimVideo(v,media),abort=new AbortController();const ready=p.ready(abort.signal);abort.abort();await assert.rejects(ready,{name:'AbortError'});p.destroy();
});
test('one audio clock drives video, pause and seek without an independent video clock',async()=>{
 const v=new Video(),video=new ManimVideo(v,media),frames=[];
 const clip={duration:10,currentTime:0,ended:false,playbackRate:1,play:async()=>{},pause(){},destroy(){}};
 let tick;
 const p=new TutorialPlayback({caption:'Start',cues:[{at:0,text:'Start'},{at:.5,text:'Regroup'}]}, {
  load:async()=>clip,frame:(progress,text)=>{video.seek(progress);v.settle();frames.push([progress,text]);},state(){},complete(){},error(e){throw e;},schedule:f=>{tick=f;return 1;},cancel(){tick=null;}
 });
 await p.play();clip.currentTime=4;tick();assert.equal(v.currentTime,2);p.pause();assert.equal(p.progress,.2);assert.equal(tick,null);
 p.seek(.75);assert.equal(v.currentTime,7.5);assert.equal(frames.at(-1)[1],'Regroup');await p.play();assert.equal(clip.currentTime,5);
 p.setRate(1.5);assert.equal(clip.playbackRate,1.5);assert.equal(v.plays,0);p.destroy();video.destroy();
});
function host(){return {dataset:{},replaceChildren(){}};}
function renderer(){return {position:0,disposed:false,seek(p){this.position=p;},destroy(){this.disposed=true;},ready:async()=>{}};}
test('late browser initialization respects scrubbing and disposal',async()=>{
 let resolve;const r=renderer(),h=host(),p=new AuthoredScene(h,{media},{},()=>{},{loadRenderer:()=>new Promise(done=>resolve=done)});
 p.seek(.63);resolve({createVolumeScene:()=>r});await p.ready(new AbortController().signal);assert.equal(r.position,.63);assert.equal(h.dataset.renderer,'manim-web');p.destroy();assert.equal(r.disposed,true);
 let resolveLate,created=false;const abandoned=new AuthoredScene(host(),{media},{},()=>{},{loadRenderer:()=>new Promise(done=>resolveLate=done)});abandoned.destroy();resolveLate({createVolumeScene:()=>{created=true;return renderer();}});await abandoned.initializing;assert.equal(created,false);
});
test('unsupported WebGL and lost contexts preserve the cursor in the video fallback',async()=>{
 const fallback=renderer(),h=host(),p=new AuthoredScene(h,{media},{},()=>{},{loadRenderer:async()=>({createVolumeScene(){throw Error('WebGL unavailable');}}),createVideo:()=>fallback});p.seek(.42);await p.ready(new AbortController().signal);assert.equal(fallback.position,.42);assert.equal(h.dataset.renderer,'manim-video');p.destroy();
 let lost,notice='';const web=renderer(),video=renderer(),q=new AuthoredScene(host(),{media},{},e=>notice=e.message,{loadRenderer:async()=>({createVolumeScene(_h,_s,_e,options){lost=options.onContextLost;return web;}}),createVideo:()=>video});await q.ready(new AbortController().signal);q.seek(.7);lost();assert.equal(video.position,.7);assert.equal(web.disposed,true);assert.match(notice,/Press Play/);q.destroy();
});
test('authored frame mapping preserves selected values and transpose coordinates',async()=>{
 const {frameAt}=await import('../tutorials/manim-web/timeline.js');
 const reshape=frameAt('reshape',1).tiles;assert.deepEqual(reshape[12].target,[1,0,0]);assert.deepEqual(reshape.map(t=>t.value),Array.from({length:24},(_,i)=>i));
 assert.deepEqual(frameAt('row',1).tiles.filter(t=>t.opacity>0).map(t=>t.value),[16,17,18,19]);
 const slice=frameAt('slice',1).tiles.filter(t=>t.opacity>0);assert.deepEqual(slice.map(t=>t.value),[0,2,4,6,8,10,12,14,16,18,20,22]);assert.deepEqual(slice.at(-1).target,[1,2,1]);
 assert.deepEqual(frameAt('transpose',1).tiles[6].target,[0,2,1]);
 const middle=frameAt('reshape',.7);frameAt('reshape',1);assert.deepEqual(frameAt('reshape',.7),middle);
});
test('code-line selection, authored step and global seek retain one execution cursor',()=>{
 const t=manifest.tutorials[0],events=t.steps.map((s,i)=>({id:i+1,line:s.line,kind:s.kind||'operation',op:s.op}));
 const timeline=build(events,t,t.code),index=lineIndex(timeline,5,0);assert.equal(timeline[index].step.id,'row');
 assert.equal(timeline[index].step.media.src.endsWith('/row.mp4'),true);const sought=decode(encode(index,.4),timeline.length);assert.equal(sought.index,index);assert.ok(Math.abs(sought.progress-.4)<1e-9);
 assert.ok(build(events,t,t.code+'\n').every(e=>!e.step));
});
