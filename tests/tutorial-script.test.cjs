const test=require('node:test');const assert=require('node:assert/strict');
const {validateManifest,matchesSource,bind,captionAt}=require('../tensor_lens/static/tutorial-script.js');
const manifest=require('../tensor_lens/static/tutorials.json');
test('saved tutorial validates and a source edit invalidates the lesson binding',()=>{
 const [t]=validateManifest(manifest);assert.equal(matchesSource(t,t.code),true);assert.equal(matchesSource(t,t.code+'\nx=1'),false);assert.deepEqual(bind(t,'different code',[]),[]);
});
test('two operations on one line bind independently by occurrence and never substitute missing events',()=>{
 const t=manifest.tutorials[0];const events=[{id:4,line:5,op:'aten.select.int'},{id:5,line:5,op:'aten.select.int'}];
 const b=bind(t,t.code,events);assert.equal(b.find(x=>x.step.id==='layer').event.id,4);assert.equal(b.find(x=>x.step.id==='row').event.id,5);assert.equal(b.find(x=>x.step.id==='reshape').event,null);
});
test('caption cues follow scrub position, including reverse scrubbing',()=>{
 const s=manifest.tutorials[0].steps.find(s=>s.id==='reshape');assert.match(captionAt(s,.6),/Regroup/);assert.match(captionAt(s,.2),/logical element order/);assert.match(captionAt(s,0),/24 integers/);
});
test('invalid timing and cue order are rejected before playback',()=>{
 const bad=structuredClone(manifest);bad.tutorials[0].steps[0].duration_ms=-2;assert.throws(()=>validateManifest(bad));
 const badCue=structuredClone(manifest);badCue.tutorials[0].steps[1].cues=[{at:.8,text:'later'},{at:.2,text:'earlier'}];assert.throws(()=>validateManifest(badCue));
});
