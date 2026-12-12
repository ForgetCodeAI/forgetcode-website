const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../tensor_lens/static/runtime-app.js'),'utf8');
const navigation=require('../tensor_lens/static/navigation.js');
function definition(name){
 const start=source.search(new RegExp('(?:async )?function '+name+'\\('));
 assert.ok(start>=0);
 const rest=source.slice(start),end=rest.slice(1).search(/\n(?:async )?function /);
 return end<0?rest:rest.slice(0,end+1);
}
function fixture(overrides={}){
 const nodes={editor:{value:'import torch\nx = torch.arange(3)',selectionStart:0,scrollTop:0},banner:{textContent:''}};
 const calls=[],selected=[];
 const c={busy:false,lineNavigationPending:false,generation:0,timeline:[],cursor:0,notes:[{line:1,end_line:1},{line:2,end_line:2}],state:null,editing:false,focusedVariable:'',ExecutionNavigation:navigation,
  $:id=>nodes[id]??(nodes[id]={style:{}}),pauseLesson(){calls.push('pause');},message(s=''){nodes.banner.textContent=s;},loadNotes:async()=>{},updateButtons(){},
  selectPosition(index,progress,inspect){selected.push({index,progress,inspect});},
  command:async(action,options)=>{calls.push([action,options]);if(action==='start')c.state={status:'paused',line:1};else {c.timeline=[{event:{id:1,line:options.target_line}}];c.state={status:'paused',line:options.target_line+1};}},...overrides};
 vm.createContext(c);vm.runInContext(definition('navigateLine'),c);
 return {c,nodes,calls,selected};
}
test('first line click executes through its statement and selects values without a tab change',async()=>{
 const {c,calls,selected}=fixture({mainMode:'explainer',playMode:'explainer'});
 assert.equal(await c.navigateLine(2),true);
 assert.deepEqual(calls.filter(Array.isArray).map(c=>c[0]),['start','run_to']);
 assert.equal(calls.find(c=>Array.isArray(c)&&c[0]==='run_to')[1].target_line,2);
 assert.deepEqual(selected,[{index:0,progress:0,inspect:true}]);assert.equal(c.playMode,'explainer');
});
test('recorded line clicks seek without re-executing Python',async()=>{
 const {c,calls,selected}=fixture({timeline:[{event:{id:1,line:2}}],state:{status:'finished'}});
 assert.equal(await c.navigateLine(2),true);assert.equal(calls.filter(Array.isArray).length,0);assert.equal(selected.length,1);
});
test('a breakpoint before the selected line does not fabricate results or continue automatically',async()=>{
 const f=fixture();f.c.state={status:'paused',line:1};f.c.command=async action=>{f.calls.push(action);f.c.state={status:'paused',line:1,reason:'breakpoint'};};
 assert.equal(await f.c.navigateLine(2),false);assert.deepEqual(f.calls,['pause','run_to']);assert.equal(f.selected.length,0);assert.match(f.nodes.banner.textContent,/paused before/);
});
test('blank lines never run code; multiline clicks use their executable start',async()=>{
 const f=fixture({notes:[{line:1,end_line:3}]});assert.equal(await f.c.navigateLine(3),true);
 assert.equal(f.calls.find(x=>Array.isArray(x)&&x[0]==='run_to')[1].target_line,1);
 const blank=fixture();assert.equal(await blank.c.navigateLine(4),false);assert.equal(blank.calls.filter(Array.isArray).length,0);
});
test('stop during execution cancels pending selection, and concurrent clicks are ignored',async()=>{
 const f=fixture();let release;f.c.command=()=>new Promise(resolve=>{release=resolve;});
 const pending=f.c.navigateLine(2);assert.equal(await f.c.navigateLine(1),false);f.c.generation++;release();
 assert.equal(await pending,false);assert.equal(f.selected.length,0);assert.equal(f.c.lineNavigationPending,false);
});
test('initial code preview has syntax colors and clickable lines before any execution',()=>{
 const f=fixture({notes:[],state:null,breakpoints:new Set(),selectedEventId:null,motionButton:()=>'',escapeHTML:text=>String(text).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')});
 vm.runInContext(definition('tokenized')+'\n'+definition('renderCode'),f.c);f.c.renderCode();
 assert.equal(f.nodes.editor.hidden,true);assert.equal(f.nodes.codeView.hidden,false);
 assert.match(f.nodes.codeView.innerHTML,/tok-keyword[^>]*>import/);assert.match(f.nodes.codeView.innerHTML,/tok-number[^>]*>3/);
 assert.match(f.nodes.codeView.innerHTML,/data-line="2"/);assert.match(f.nodes.gutter.innerHTML,/Go to line 1/);
});
test('Play extends a click-to-line capture and resumes the same narrated position',async()=>{
 const f=fixture({timeline:[{event:{id:7,line:2}}],state:{status:'paused',reason:'target complete'},cursorProgress:.4,lessonPlaying:false,mainMode:'visualizer',playMode:'explainer',visualMode:'trace',selectedEventId:7});
 let played=0,rendered=[];f.c.lessonPlayer={play(){played++;}};
 f.c.renderCurrent=()=>{rendered.push([f.c.cursor,f.c.cursorProgress]);};
 f.c.command=async action=>{assert.equal(action,'continue');f.c.timeline=[{event:{id:7,line:2}},{event:{id:8,line:3}}];f.c.cursor=1;f.c.cursorProgress=0;f.c.state={status:'finished'};};
 vm.runInContext(definition('togglePlayback'),f.c);await f.c.togglePlayback();
 assert.equal(f.c.cursor,0);assert.equal(f.c.cursorProgress,.4);assert.equal(f.c.mainMode,'explainer');assert.equal(played,1);assert.ok(rendered.every(p=>p[0]===0&&p[1]===.4));
});
