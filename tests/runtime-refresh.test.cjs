const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../tensor_lens/static/runtime-app.js'),'utf8');
function definition(name){const start=source.search(new RegExp('(?:async )?function '+name+'\\('));assert.ok(start>=0);const rest=source.slice(start),end=rest.slice(1).search(/\n(?:async )?function /);return end<0?rest:rest.slice(0,end+1);}
function tensor(value,shape=[2,2,2]){const values=[[value,value+1],[value+2,value+3]];return {kind:'torch',shape,dtype:'int64',device:'cpu',numel:shape.reduce((a,b)=>a*b,1),values,rows:2,cols:2,row_start:0,col_start:0,row_axis:shape.length-2,col_axis:shape.length-1,fixed:shape.map(()=>0),depth_axis:0,...(shape.length>2?{layers:[{index:0,values},{index:1,values:values.map(row=>row.map(v=>v+4))}]}:{})};}
function setup(){
 const nodes={};const $=id=>nodes[id]??(nodes[id]={style:{},dataset:{},textContent:'',innerHTML:'',value:'',attributes:{},classList:{toggle(){}},setAttribute(k,v){this.attributes[k]=v;},replaceChildren(){this.innerHTML='';}});
 const c={$,...require('../tensor_lens/static/navigation.js'),ExecutionNavigation:require('../tensor_lens/static/navigation.js'),generation:0,inspectionRequest:0,editing:false,busy:false,editContext:null,inspection:tensor(0),state:{status:'finished',variables:[{name:'volume'}]},selected:'volume',options:{fixed:[1,0,0]},focusedVariable:'',timeline:[{event:{id:1,line:2,outputs:[tensor(0)]}}],cursor:0,cursorProgress:0,view:'stack',historicalView:'layers',visualMode:'live',mainMode:'visualizer',playMode:'visualizer',activeTutorial:null,lastSavedSource:'old code',notes:[{line:2}],formatUndo:null,lessonTimer:null,storage:new Map(),pauseLesson(){},renderVariables(){},renderFooter(){},updateButtons(){},renderCurrent(){},syncTutorialUI(){},message(s=''){$('banner').textContent=s;},setTimeout(){return 1;},clearTimeout(){},api:async()=>({}),run:async()=>{},escapeHTML:String,fmt:String,shapeText:shape=>shape.join(' × ')};
 c.storage.setItem=(k,v)=>c.storage.set(k,v);$('editor').value='old code';
 c.renderState=()=>{if(!c.state)c.timeline=[];c.renderCurrent();};
 vm.createContext(c);
 for(const name of ['numericValues','colorScale','matrixHTML','renderInspection','inspectExpression','stop','saveSource','loadNotes','toggleEditing','applySourceEdits','previewCoverage','previewNotice','snapshotCard'])vm.runInContext(definition(name),c);
 return {c,nodes,$};
}
test('edit → update runs changed code, clears stale slices and replaces layer values and shape',async()=>{
 const {c,$}=setup();c.renderInspection();assert.match($('visual').innerHTML,/data-layer="1"/);
 const fresh=tensor(100,[3,2,2]);let runs=0;
 c.api=async request=>request.action==='inspect'?{inspection:fresh}:{};
 c.run=async()=>{runs++;assert.equal($('editor').value,'new code');assert.equal(Object.keys(c.options).length,0);c.state={status:'finished',variables:[{name:'volume'}]};c.timeline=[{event:{id:1,line:2,outputs:[fresh]}}];};
 await c.toggleEditing();assert.equal(c.editing,true);assert.equal(c.inspection,null);assert.equal($('visual').innerHTML,'');
 $('editor').value='new code';c.saveSource();assert.equal(c.timeline.length,0);assert.equal(c.notes.length,0);
 await c.toggleEditing();assert.equal(runs,1);assert.equal(c.editing,false);assert.equal(c.visualMode,'live');assert.equal(c.selected,'volume');assert.equal($('shapeBadge').textContent,'3 × 2 × 2');assert.match($('visual').innerHTML,/>100<\/button>/);assert.equal(c.view,'stack');
 c.view='matrix';c.renderInspection();assert.match($('visual').innerHTML,/>100<\/button>/);assert.doesNotMatch($('visual').innerHTML,/data-layer=/);
});
test('recorded views use new run snapshots even when event and tensor ids are reused',()=>{
 const {c}=setup();const fresh={...tensor(100,[3,2,2]),tensor_id:'t1',revision:0,path:'volume'};c.state={trace:{names:{t1:['volume']}}};
 let html=c.snapshotCard(fresh);assert.match(html,/layer-stack/);assert.match(html,/>100<\/button>/);assert.match(html,/<span>3<\/span>/);
 c.historicalView='matrix';html=c.snapshotCard(fresh);assert.doesNotMatch(html,/layer-stack/);assert.match(html,/>100<\/button>/);
});
test('2D fallback does not forget the Layers preference for the next 3D tensor',()=>{
 const {c,$}=setup();c.inspection=tensor(5,[2,2]);c.renderInspection();assert.equal(c.view,'stack');assert.equal($('matrixView').attributes['aria-pressed'],'true');assert.doesNotMatch($('visual').innerHTML,/layer-stack/);
 c.inspection=tensor(10);c.renderInspection();assert.equal($('stackView').attributes['aria-pressed'],'true');assert.match($('visual').innerHTML,/layer-stack/);
});
test('late inspection from a previous source cannot overwrite a newer tensor',async()=>{
 const {c,$}=setup();let resolve;c.api=()=>new Promise(done=>resolve=done);const pending=c.inspectExpression('volume');
 $('editor').value='new code';c.saveSource();const fresh=tensor(100);c.inspection=fresh;resolve({inspection:tensor(0)});await pending;assert.equal(c.inspection,fresh);
});
test('failed inspection clears previous values instead of leaving a stale matrix',async()=>{
 const {c,$}=setup();c.api=async()=>({error:'NameError: volume is not defined'});await c.inspectExpression('volume');assert.equal(c.inspection,null);assert.equal($('visual').innerHTML,'');assert.match($('banner').textContent,/NameError/);
});
test('update stays paused and does not select unavailable events after a breakpoint',async()=>{
 const {c}=setup();c.editContext={source:'old',line:9,visualMode:'trace'};
 c.run=async()=>{c.state={status:'paused',line:2,reason:'breakpoint'};c.timeline=[{event:{id:1,line:1,kind:'line'}}];};
 await c.applySourceEdits();assert.equal(c.state.reason,'breakpoint');assert.equal(c.cursor,0);assert.equal(c.timeline.length,1);
});
