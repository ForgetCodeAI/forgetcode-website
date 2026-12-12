'use strict';
const $ = id => document.getElementById(id);
const playerParams=new URLSearchParams(location.search),embedded=playerParams.get('embed')==='1';
if(embedded)document.body.classList.add('embedded');
// Embedded blocks never overwrite the standalone editor's saved draft.
const localDraft=new Map();
const storage=embedded?{getItem:key=>localDraft.get(key)??null,setItem:(key,value)=>localDraft.set(key,String(value)),removeItem:key=>localDraft.delete(key)}:localStorage;
let sessionId='',playerReady=false,lastProgressNotice=0;
const announce=(type,detail={})=>{if(embedded)parent.postMessage({channel:'tensor-player',type,...detail},location.origin);};
function closePlayerSession(){if(!token||!sessionId)return;fetch('/api/session/close',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json','X-Tensor-Lens-Token':token,'X-Tensor-Lens-Session':sessionId},body:'{}'}).catch(()=>{});sessionId='';}

const escapeHTML = text => String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = v => typeof v==='number'?(Number.isInteger(v)?String(v):Number(v.toPrecision(5)).toString()):String(v);
const shapeText = s => s.length?s.join(' × '):'scalar';
const EXAMPLES={
volume:`import torch\n\nvolume = torch.arange(48).reshape(3, 4, 4)\nfirst_layer = volume[0]\ncolumn = volume[:, :, 1]\ntransposed = volume.permute(1, 0, 2)\nbatched = volume.unsqueeze(0).repeat(2, 1, 1, 1)\nprint("Batch shape:", batched.shape)\n`,
network:`import torch\nimport torch.nn.functional as F\n\nimage = torch.arange(25.).reshape(1, 1, 5, 5)\nkernel = torch.tensor([[[[1., 0.], [0., -1.]]]])\nfeatures = F.conv2d(image, kernel, padding=1)\nactivated = F.relu(features)\npooled = F.max_pool2d(activated, 2)\nsummary = pooled.mean(dim=(2, 3))\nprint("Features:", features.shape)\nprint("Pooled:", pooled)\n`,
gradients:`import torch\n\nx = torch.tensor([1., 2., 3.], requires_grad=True)\ny = (x.sin() * x).sum()\ny.backward()\ngradient = x.grad\ncopy = x.detach().clone()\ncopy.add_(10)\nprint("Gradient:", gradient)\n`,
broadcast:`import torch\n\nx = torch.arange(12.).reshape(3, 4)\nbias = torch.tensor([1., 2., 3., 4.])\ny = x + bias\nnormalized = torch.softmax(y, dim=1)\nvalues, indices = torch.topk(normalized, 2, dim=1)\nprint("Top values:", values)\nprint("Indices:", indices)\n`};
let motionPlayer=null,lessonPlayer=null,manimPlayer=null;
let tutorials={},activeTutorial=null,mainMode='visualizer',visualMode='trace',lessonPlaying=false;
let timeline=[],cursor=0,cursorProgress=0,playMode='visualizer',voiceEngine='system',voiceName='Jasper',muted=false,voiceStatus='',focusedVariable='',historicalView='layers';
let token,state=null,busy=false,editing=false,selected='',inspection=null,options={},view='stack',follow=true,notes=[],breakpoints=new Set(),selectedEventId=null,traceFollow=true,generation=0,formatUndo=null,lessonTimer;
let lineNavigationPending=false,lastSavedSource=null,editContext=null,inspectionRequest=0;
let fileName=storage.getItem('tensor-lens-filename')||'program.py';
function message(s=''){$('banner').textContent=s;$('banner').hidden=!s;if(s)announce('error',{message:s});}
async function request(path,payload){const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json','X-Tensor-Lens-Token':token,'X-Tensor-Lens-Session':sessionId},body:JSON.stringify(payload)});const d=await r.json();if(!r.ok)throw Error(d.error||'Runtime unavailable');return d;}
const api=p=>request('/api/command',p);
function updateButtons(){
  $('editor').readOnly=busy;
  for(const id of ['restart','edit','example','openFile','newSource'])$(id).disabled=busy;
  for(const id of ['step','stepInto'])$(id).disabled=busy||!!state&&state.status!=='paused';
  $('continue').disabled=busy||state?.status!=='paused';$('stop').hidden=!busy;
  $('formatCode').disabled=busy;$('undoFormat').disabled=busy;
  const changed=editing&&$('editor').value!==(editContext?.source||'');
  $('edit').textContent=editing?(changed?'Update & run':'Done'):'Edit';$('edit').title=editing?(changed?'Execute the updated code and refresh values':'Return to code'):'Edit source';$('edit').setAttribute('aria-pressed',String(editing));
  $('inspect').disabled=busy||!state||state.status==='stopped';$('expression').disabled=$('inspect').disabled;
  $('exportTrace').disabled=!state?.trace?.events?.length;renderFooter();
}
function setPanel(mode,user=true){
  pauseLesson();
  if(mode==='explainer'){if(!activeTutorial)return;mainMode='explainer';if(user)playMode='explainer';}
  else{mainMode='visualizer';if(mode==='trace'||mode==='live')visualMode=mode;if(user)playMode='visualizer';}
  panelVisibility();renderCurrent();
}
function panelVisibility(){
  $('visualizerPanel').hidden=mainMode!=='visualizer';$('explainerPanel').hidden=mainMode!=='explainer';
  $('visualizerTab').setAttribute('aria-selected',String(mainMode==='visualizer'));$('explainerTab').setAttribute('aria-selected',String(mainMode==='explainer'));
  $('tracePanel').hidden=visualMode!=='trace';$('livePanel').hidden=visualMode!=='live';
  $('traceTab').setAttribute('aria-pressed',String(visualMode==='trace'));$('liveTab').setAttribute('aria-pressed',String(visualMode==='live'));
  $('scopeHint').textContent=visualMode==='trace'?'Recorded at this step':state?.status==='paused'?`Paused before line ${state.line}`:'End of execution';
}
async function command(action,extra={}){if(busy)return;pauseLesson();if(action==='start')editing=false;traceFollow=true;busy=true;const serial=generation;message();updateButtons();$('status').textContent='Running Python…';try{if(action==='start'){selected='';inspection=null;options={};traceFollow=true;selectedEventId=null;editing=false;}const result=await api({action,...extra,code:action==='start'?$('editor').value:undefined,breakpoints:[...breakpoints]});if(serial!==generation)return;if(result.error&&!result.status)throw Error(result.error);state=result;if(follow||!selected){const focus=state.focus||state.variables?.find(v=>v.kind!=='python')?.name||'';if(focus!==selected)options={};selected=focus;}renderState();if(selected)await inspectExpression(selected,false);else{inspection=null;renderInspection();}if(state.reason==='Step limit reached')message('Paused at the Python step limit. Continue to record more.');return state;}catch(e){if(serial===generation){message(e.message);state={...state,status:'stopped'};renderState();}}finally{if(serial===generation){busy=false;updateButtons();}}}
async function run(){if(busy)return;if(state?.status!=='paused')await command('start');if(state?.status==='paused')await command('continue');}
async function stop(edit=false){pauseLesson();generation++;inspectionRequest++;busy=false;await api({action:'stop'}).catch(e=>message(e.message));state=edit?null:{...state,status:'stopped',variables:[]};inspection=null;selected='';options={};focusedVariable='';editing=edit;renderState();renderInspection();updateButtons();}
function saveSource(){
  pauseLesson();syncTutorialUI();
  const source=$('editor').value,changed=source!==lastSavedSource;
  if(changed){
    generation++;inspectionRequest++;lastSavedSource=source;
    state=null;inspection=null;selected='';options={};focusedVariable='';notes=[];
    timeline=[];selectedEventId=null;cursor=0;cursorProgress=0;traceFollow=true;
    renderState();renderInspection();
    if(editing)$('status').textContent='Code changed · Update & run to refresh values';
  }
  if(!activeTutorial)storage.setItem('tensor-lens-custom-source',source);
  storage.setItem('tensor-lens-source',source);formatUndo=null;$('undoFormat').hidden=true;
  clearTimeout(lessonTimer);lessonTimer=setTimeout(loadNotes,350);updateButtons();
}
async function toggleEditing(){
  if(busy)return;
  if(!editing){
    editContext={source:$('editor').value,line:timeline[cursor]?.event.line,selected,visualMode};
    await stop(true);return;
  }
  if($('editor').value===(editContext?.source||'')){editing=false;editContext=null;renderCurrent();updateButtons();return;}
  await applySourceEdits();
}
async function applySourceEdits(){
  if(busy)return;
  const previous=editContext||{},source=$('editor').value,serial=generation;
  editing=false;mainMode=playMode='visualizer';visualMode=previous.visualMode||'trace';
  await run();
  if(serial!==generation||source!==$('editor').value||state?.status==='stopped')return;
  editContext=null;
  if(visualMode==='live'&&previous.selected&&state?.variables?.some(v=>v.name===previous.selected)){
    busy=true;updateButtons();
    try{await inspectExpression(previous.selected,true);}finally{if(serial===generation){busy=false;updateButtons();}}
  }
  if(serial!==generation)return;
  let index=ExecutionNavigation.lineIndex(timeline,previous.line,cursor);
  if(index<0)index=timeline.findLastIndex(entry=>entry.event.outputs?.some(output=>output.shape));
  if(index>=0){cursor=index;cursorProgress=0;traceFollow=false;}
  renderCurrent();renderInspection();updateButtons();
}
async function loadNotes(){const code=$('editor').value,serial=generation;try{const d=await request('/api/lesson',{code});if(serial===generation&&code===$('editor').value){notes=d.notes;renderCode();}}catch{if(serial===generation&&code===$('editor').value)notes=[];}}
function tokenized(line,n){const pattern=/(#.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b[A-Za-z_]\w*\b|\b\d+(?:\.\d*)?\b)/g;let out='',end=0;for(const m of line.matchAll(pattern)){out+=escapeHTML(line.slice(end,m.index));const w=m[0],cls=w.startsWith('#')?'comment':/^["']/.test(w)?'string':/^\d/.test(w)?'number':/^(def|return|import|from|as|for|in|if|else|elif|while|try|except|finally|raise|with|class|pass|True|False|None|and|or|not|is|lambda|yield|async|await|break|continue)$/.test(w)?'keyword':'name';const clickable=cls==='name'&&(notes.find(x=>x.line===n)?.assignments?.includes(w)||state?.variables?.some(v=>v.name===w));out+=`<span class="tok-${cls}" ${clickable?`data-name="${escapeHTML(w)}" role="button" tabindex="0" title="Inspect ${escapeHTML(w)}"`:''}>${escapeHTML(w)}</span>`;end=m.index+w.length;}return out+escapeHTML(line.slice(end));}
function renderCode(){const lines=$('editor').value.split('\n'),event=state?.trace?.events.find(e=>e.id===selectedEventId);$('editor').hidden=!editing;$('codeView').hidden=editing;$('gutter').style.transform=editing?`translateY(-${$('editor').scrollTop}px)`:'';$('gutter').innerHTML=lines.map((_,i)=>`<div class="line-number ${breakpoints.has(i+1)?'breakpoint':''} ${!timeline.length&&state?.line===i+1?'current':''}" data-line="${i+1}" role="button" tabindex="0" aria-label="Go to line ${i+1}" title="Click to inspect this line; Alt-click for a breakpoint" aria-pressed="${breakpoints.has(i+1)}">${i+1}</div>`).join('');if(!editing)$('codeView').innerHTML=lines.map((l,i)=>`<div role="button" tabindex="0" aria-label="Inspect line ${i+1}" class="code-line ${!timeline.length&&state?.line===i+1?'current':''} ${event?.line===i+1?'recorded':''}" data-line="${i+1}">${tokenized(l,i+1)||' '}${motionButton(i+1)}</div>`).join('');$('lineHint').textContent=state?.line?`Next: line ${state.line} · click a variable to inspect`:'Click a line to pause & explore · Play resumes here';$('cursorPosition').textContent=`Ln ${event?.line||state?.line||$('editor').value.slice(0,$('editor').selectionStart).split('\n').length}`;}
function renderVariables(){const vars=state?.variables||[];$('varCount').textContent=`${vars.length} variables`;$('variables').innerHTML=vars.map(v=>`<button class="variable ${selected===v.name?'selected':''}" data-variable="${escapeHTML(v.name)}"><span class="var-name">${escapeHTML(v.name)}</span><span class="var-type">${escapeHTML(v.dtype||v.type||v.kind)}</span><span class="var-value">${escapeHTML(v.shape?shapeText(v.shape):v.preview||'')}</span></button>`).join('');$('follow').setAttribute('aria-pressed',String(follow));}
function renderState(){
  $('status').textContent=({paused:state?.line?`Python paused before line ${state.line}`:'End of scope',finished:'Execution captured',error:'Python error',stopped:'Stopped'})[state?.status]||'Ready to execute';
  $('stepCount').textContent=state?`${state.step||0} Python steps`:'';$('stack').textContent=state?.stack?.map(s=>s.function).reverse().join(' → ')||'';
  const out=(state?.output||'')+(state?.error?'\n'+state.error:'');$('console').textContent=out||'No output.';
  $('outputCount').textContent=out?`${out.split('\n').filter(Boolean).length} lines`:'No output yet';if(state?.error)$('outputDetails').open=true;
  syncTutorialUI();
  timeline=ExecutionNavigation.build(state?.trace?.events||[],activeTutorial,$('editor').value);
  const previous=timeline.findIndex(e=>e.event.id===selectedEventId);
  cursor=traceFollow?Math.max(0,timeline.length-1):previous>=0?previous:Math.min(cursor,Math.max(0,timeline.length-1));
  cursorProgress=0;renderVariables();renderCurrent();updateButtons();
}
function eventLabel(e){return `Line ${e.line} · ${e.op?.split('.')[1]|| (e.kind==='output'?'printed output':'Python')}`;}
function jump(id){
  const index=timeline.findIndex(e=>e.event.id===id);
  if(index<0){message('That event is outside the retained timeline.');return;}
  selectPosition(index,0,true);
}
function previewCoverage(tensor,{layered=false,live=false}={}){
  if(!Array.isArray(tensor.shape)||!Array.isArray(tensor.values))return null;
  const shape=tensor.shape,rank=shape.length,cap=live&&layered?6:Infinity;
  const planes=layered&&tensor.layers?.length?tensor.layers.map(layer=>layer.values):[tensor.values];
  const plane=planes[0]||[],rowsShown=Math.min(plane.length,cap),colsShown=Math.min(plane[0]?.length||0,cap);
  const rowAxis=live?tensor.row_axis:(rank>1?rank-2:null),colAxis=live?tensor.col_axis:(rank?rank-1:null);
  const rows=rowAxis==null?1:shape[rowAxis],cols=colAxis==null?1:shape[colAxis];
  const total=shape.reduce((a,b)=>a*b,1),shown=planes.reduce((sum,p)=>sum+p.slice(0,cap).reduce((n,row)=>n+Math.min(row.length,cap),0),0);
  if(!total)return {partial:false,summary:'Empty tensor',shown:0,total:0,hint:''};
  const parts=[];
  if(rank>1)parts.push(`${rowsShown} of ${rows} rows`);
  if(rank)parts.push(`${colsShown} of ${cols} ${rank===1?'values':'columns'}`);
  if(layered)parts.push(`${planes.length} of ${shape[tensor.depth_axis]} layers (axis ${tensor.depth_axis})`);
  const fixed=shape.map((size,axis)=>({size,axis})).filter(({size,axis})=>size>1&&axis!==rowAxis&&axis!==colAxis&&(!layered||axis!==tensor.depth_axis));
  parts.push(...fixed.map(({axis})=>`axis ${axis} = ${tensor.fixed?.[axis]||0}`));
  const partial=shown<total;
  const cropped=rowsShown<rows||colsShown<cols;
  const hint=!partial?'':!live?'Only these values were saved at this step. Use Live scope → Matrix to browse current values.':layered&&cropped?'Switch to Matrix for more rows and columns. Use the axis controls to explore other layers.':cropped?'Use the page arrows to browse more values.': 'Use the axis controls to explore the remaining slices.';
  return {partial,summary:partial?'Showing '+parts.join(' · '):'All values shown',shown,total,hint};
}
function previewNotice(coverage){
  return coverage?.partial?`<div class="tensor-preview-notice"><strong>Partial preview</strong><span>${escapeHTML(coverage.summary)}</span><small>${escapeHTML(coverage.hint)}</small></div>`:'';
}
function snapshotCard(s){
  const names=state.trace.names[s.tensor_id]||[],layered=historicalView==='layers'&&s.layers?.length;
  const scale=colorScale(layered?s.layers.flatMap(l=>l.values):s.values||[]),coverage=previewCoverage(s,{layered:!!layered});
  const matrix=(values,layer)=>`<table aria-label="Recorded tensor values"><tbody>${values.map((row,i)=>`<tr>${row.map((v,j)=>{
    const coord=[...(s.fixed||[])];if(s.shape.length>1)coord[s.shape.length-2]=i;if(s.shape.length)coord[s.shape.length-1]=j;if(layer!==undefined)coord[s.depth_axis]=layer;
    return `<td style="background:${scale.color(v)}"><button data-history-cell="${escapeHTML((names[0]||s.path)+'['+coord.join(', ')+'] = '+String(v))}" title="${escapeHTML(String(v))}">${escapeHTML(fmt(v))}</button></td>`;
  }).join('')}</tr>`).join('')}</tbody></table>`;
  const values=layered?`<div class="historical-layers layer-scene"><div class="layer-stack">${s.layers.map((l,i)=>`<div class="layer" style="top:${(s.layers.length-1-i)*64}px;left:${i*14}px;z-index:${i+1}"><div class="layer-label">axis ${s.depth_axis} = ${l.index}</div>${matrix(l.values,l.index)}</div>`).join('')}</div></div>`:s.values?`<div class="snapshot-grid">${matrix(s.values)}</div>`:'';
  return `<article class="snapshot-card"><div class="snapshot-top"><strong>${escapeHTML(names.join(', ')||s.path)}</strong><small>${escapeHTML(s.tensor_id)} · v${s.revision}</small></div><div class="snapshot-shape">${s.shape.map(n=>`<span>${n}</span>`).join('<i>×</i>')||'<span>scalar</span>'}</div><div class="snapshot-meta">${escapeHTML(s.dtype||'')} · ${escapeHTML(s.device||'')}</div>${previewNotice(coverage)}${values}${s.notice||!coverage?.partial?`<small class="sample-note">${escapeHTML(s.notice||coverage?.summary||'Values unavailable')}</small>`:''}${s.aliases?.length?`<div class="alias-note">↔ Shares storage with ${escapeHTML(s.aliases.join(', '))}</div>`:''}${s.producer?`<button class="producer-link" data-event="${s.producer}">← From event #${s.producer}</button>`:''}</article>`;
}
function motionButton(line) {
  const index=activeTutorial?.steps.findIndex(s=>s.line===line);
  return index>=0?`<button class="line-motion" data-scene="${index}" aria-label="Watch tutorial for line ${line}" title="Watch this tutorial scene">${LensIcons.svg('play')}</button>`:'';
}
function operationHTML(event,allowAnimation=false) {
  const animated=allowAnimation&&!!event.motion?.cells?.length;
  const title=animated?({reshape:'Reshape',slice:'Slicing',transpose:'Transpose'}[event.motion.kind]):event.op.split('.').slice(1).join('.');
  const tables=`<div class="flow-label">INPUTS ${event.mutates?'· BEFORE':''}</div><div class="snapshot-group">${event.inputs.map(snapshotCard).join('')||'<div class="flow-empty">Created from the recorded arguments below.</div>'}</div><div class="operation-arrow">↓ <span>${escapeHTML(event.op)}${event.mutates?' · writes in place':''}</span></div><div class="flow-label">${event.error?'ERROR':'OUTPUTS'} ${event.mutates?'· AFTER':''}</div>${event.error?`<pre class="operation-error">${escapeHTML(event.error)}</pre>`:`<div class="snapshot-group">${event.outputs.map(snapshotCard).join('')||`<pre class="recorded-output">${escapeHTML(JSON.stringify(event.returned,null,2))}</pre>`}</div>`}`;
  const siblings=(state.trace?.events||[]).filter(e=>e.line===event.line&&e.kind==='operation');
  const steps=animated&&siblings.length>1?`<div class="line-operation-steps" aria-label="Operations on this source line">${siblings.map((e,i)=>`<button data-event="${e.id}" aria-current="${e.id===event.id?'step':'false'}">${i+1}. ${escapeHTML(e.op.split('.')[1])}${e.motion?.cells?.length?' ▷':''}</button>`).join('')}</div>`:'';
  return `<h2 class="operation-name">${escapeHTML(title)}</h2>${steps}${animated?'<section class="tensor-motion" aria-label="Value transformation"></section>':`<p class="operation-description">${escapeHTML(event.explanation||event.error||'Captured PyTorch operation.')}</p>`}${animated?`<details class="motion-evidence"><summary>Before & after tables</summary>${tables}</details>`:tables}${event.motion?.notice&&!animated?`<p class="notice">${escapeHTML(event.motion.notice)}</p>`:''}<details class="arguments"><summary>Recorded arguments</summary><pre>${escapeHTML(JSON.stringify(event.parameters,null,2))}</pre></details>`;
}
function valueText(v){if(!v)return '—';return v.kind==='torch'?`${v.tensor_id} v${v.revision} · (${shapeText(v.shape)})`:JSON.stringify(v.value);}
function operationTitle(event){const name=event.op.split('.')[1];return ({view:'Reshape',reshape:'Reshape',slice:'Slicing',select:'Index selection',transpose:'Transpose',permute:'Reorder axes',convolution:'Convolution',relu:'ReLU',arange:'A sequence of values'})[name]||name;}
function renderTrace(){
  const trace=state?.trace,event=timeline[cursor]?.event;
  $('traceEmpty').hidden=!!event;$('eventDetail').hidden=!event;
  $('eventCount').textContent=`${timeline.length} steps`;
  $('historyList').innerHTML=timeline.map(({event:e})=>`<button data-event="${e.id}" class="${e.id===selectedEventId?'selected':''}">${escapeHTML(eventLabel(e))}</button>`).join('');
  $('traceNotice').textContent=[trace?.dropped?`${trace.dropped} older events omitted. The timeline shows the retained history.`:'',trace?.warning||''].filter(Boolean).join(' ');
  if(!event)return;
  const siblings=timeline.filter(e=>e.event.line===event.line);
  const chips=siblings.length>1?`<div class="line-operation-steps">${siblings.slice(0,12).map(({event:e},i)=>`<button data-event="${e.id}" aria-current="${e.id===event.id?'step':'false'}">${i+1}. ${escapeHTML(e.op?.split('.')[1]||e.kind)}</button>`).join('')}</div>`:'';
  let body='';
  if(event.kind==='operation'){
    const outputs=event.outputs||[],inputs=event.inputs||[];
    body=`<h2 class="operation-name">${escapeHTML(operationTitle(event))}</h2><p class="operation-description">${escapeHTML(event.motion?.explanation||'Actual inputs and results from this operation.')}</p>${chips}
      <div class="flow-label">${event.error?'ERROR':'RESULT'}</div>${event.error?`<pre class="operation-error">${escapeHTML(event.error)}</pre>`:`<div class="snapshot-group">${outputs.map(snapshotCard).join('')||'<p class="flow-empty">No tensor result.</p>'}</div>`}
      <details class="input-details" ${focusedVariable&&inputs.some(x=>(trace.names[x.tensor_id]||[]).includes(focusedVariable))?'open':''}><summary>Inputs <span>${inputs.length} tensors</span></summary><div class="snapshot-group">${inputs.map(snapshotCard).join('')||'<p class="flow-empty">Created from the arguments below.</p>'}</div></details>
      <details class="arguments"><summary>Operation details</summary><p>${escapeHTML(event.explanation||event.op)}</p><pre>${escapeHTML(JSON.stringify(event.parameters,null,2))}</pre></details>`;
  }else if(event.kind==='output')body=`<h2 class="operation-name">Printed output</h2><pre class="recorded-output">${escapeHTML(event.text)}</pre>`;
  else body=`<h2 class="operation-name">${/^\s*(import|from)\b/.test($('editor').value.split('\n')[event.line-1]||'')?'Import':'Python state'}</h2><div class="operation-arrow">Line ${event.line} <span>→ next execution point</span></div>${event.changes?.length?event.changes.map(c=>`<div class="state-change"><strong>${escapeHTML(c.name)}</strong><div>${escapeHTML(valueText(c.before))} → ${escapeHTML(valueText(c.after))}</div></div>`).join(''):'<p class="flow-empty">Control passed through this line. No tensor value changed.</p>'}`;
  const hasLayers=[...(event.outputs||[]),...(event.inputs||[])].some(s=>s.layers?.length);
  const views=hasLayers?`<div class="history-view-switch segmented"><button data-snapshot-view="matrix" aria-pressed="${historicalView==='matrix'}">Matrix</button><button data-snapshot-view="layers" aria-pressed="${historicalView==='layers'}">Layers</button><span>Frozen at this step</span></div>`:'';
  $('eventDetail').innerHTML=`<div class="event-context">Line ${event.line}<span>Recorded values</span></div>${views}${body}<p id="historyCellDetail" class="cell-detail">Select a cell to inspect its coordinates.</p><p class="snapshot-footnote">Frozen at this step. Live scope shows the current Python state.</p>`;
}
async function inspectExpression(expr,reset=true){
  if(!state||state.status==='stopped')return;
  if(reset)options={};
  const serial=generation,requestId=++inspectionRequest,source=$('editor').value;
  const current=()=>serial===generation&&requestId===inspectionRequest&&source===$('editor').value;
  try{
    const r=await api({action:'inspect',expression:expr,options});
    if(!current())return;
    if(r.error)throw Error(r.error);
    selected=expr;inspection=r.inspection;$('expression').value=expr;renderVariables();renderInspection();
  }catch(e){if(current()){inspection=null;renderInspection();message(e.message);}}
}
async function choose(expr){if(busy||!expr.trim())return;pauseLesson();follow=false;setPanel('live');busy=true;updateButtons();try{await inspectExpression(expr.trim());}finally{busy=false;updateButtons();}}
async function exploreVariable(name,line){
  if(await navigateLine(line)){focusedVariable=name;renderTrace();}
}
function numericValues(data) { return (data?.flat() || []).filter(x=>typeof x === 'number' && Number.isFinite(x)); }
function colorScale(data) {
  const values = numericValues(data), min = values.length ? Math.min(...values) : 0, max = values.length ? Math.max(...values) : 0;
  return {min,max,color:value => {
    if (typeof value !== 'number' || !Number.isFinite(value)) return '#e9e9f1';
    const t = max===min ? .45 : (value-min)/(max-min);
    return `hsl(201 62% ${97-t*25}%)`;
  }};
}
function matrixHTML(data, scale, layer = null, compact = false) {
  if (!data.length || !data[0]?.length) return '<div class="small-empty">This tensor has no elements.</div>';
  const rows = compact ? data.slice(0,6) : data;
  return `<table class="matrix" aria-label="Tensor values"><thead><tr><th></th>${rows[0].slice(0,compact?6:Infinity).map((_,j)=>`<th>${inspection.col_start+j}</th>`).join('')}</tr></thead><tbody>${rows.map((row,i)=>`<tr><th>${inspection.row_start+i}</th>${row.slice(0,compact?6:Infinity).map((v,j)=>`<td><button class="cell" style="background:${scale.color(v)};--cell-color:${scale.color(v)}" data-row="${i}" data-col="${j}" ${layer!==null?`data-layer="${layer}"`:''} title="${escapeHTML(String(v))}">${escapeHTML(fmt(v))}</button></td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
function renderInspection() {
  $('livePreviewNotice').innerHTML='';
  $('emptyInspector').hidden = !!inspection; $('inspectorContent').hidden = !inspection;
  if (!inspection){$('visual').replaceChildren();$('sliceControls').replaceChildren();$('shapeDiagram').replaceChildren();$('shapeBadge').textContent='';$('metadata').replaceChildren();$('cellDetail').textContent='';$('pager').replaceChildren();$('legend').replaceChildren();$('notice').textContent='';return;}
  const x = inspection, isTensor = !!x.shape;
  $('tensorKind').textContent = x.kind === 'torch' ? 'PyTorch Tensor' : x.kind === 'numpy' ? 'NumPy Array' : 'Python Value';
  $('tensorName').textContent = selected;
  $('shapeBadge').textContent = isTensor ? shapeText(x.shape) : x.type;
  $('metadata').innerHTML = isTensor ? [x.dtype, x.device, `${x.numel.toLocaleString()} elements`, x.requires_grad?'requires grad':null, x.stride?`stride (${x.stride.join(', ')})`:null].filter(Boolean).map(m=>`<span>${escapeHTML(m)}</span>`).join('') : `<span>${escapeHTML(x.type)}</span>`;
  $('shapeDiagram').innerHTML = isTensor ? x.shape.map((n,i)=>`${i?'<span class="dimension-times">×</span>':''}<span class="dimension"><b>${n}</b><small>axis ${i}</small></span>`).join('') : '';
  $('shapeDiagram').hidden = !isTensor || !x.shape.length;
  $('stackView').disabled = !x.layers?.length;
  const displayView=view==='stack'&&x.layers?.length?'stack':'matrix';
  $('matrixView').classList.toggle('active',displayView==='matrix'); $('stackView').classList.toggle('active',displayView==='stack');
  $('matrixView').setAttribute('aria-pressed', String(displayView==='matrix')); $('stackView').setAttribute('aria-pressed', String(displayView==='stack'));
  $('sliceControls').innerHTML = '';
  if (isTensor && x.values && x.shape.length>1) {
    const axisSelect = (name,label,current) => `<label class="axis-control">${label}<select data-axis="${name}" aria-label="${label} axis">${x.shape.map((n,i)=>`<option value="${i}" ${i===current?'selected':''}>axis ${i} · ${n}</option>`).join('')}</select></label>`;
    $('sliceControls').innerHTML = axisSelect('row_axis','Rows',x.row_axis)+axisSelect('col_axis','Columns',x.col_axis)+x.shape.map((n,i)=>i!==x.row_axis&&i!==x.col_axis?`<label class="axis-control">axis ${i}<input type="range" min="0" max="${Math.max(0,n-1)}" value="${x.fixed[i]}" data-fixed="${i}" aria-label="Axis ${i} slice"><input type="number" min="0" max="${Math.max(0,n-1)}" value="${x.fixed[i]}" data-fixed="${i}" aria-label="Axis ${i} exact index"></label>`:'').join('');
  }
  $('cellDetail').textContent = 'Select a cell to see its exact index and value.';
  $('legend').innerHTML = ''; $('pager').innerHTML = '';
  $('notice').textContent = x.notice || x.error || '';
  if (!isTensor) { $('visual').innerHTML = `<pre class="object-value">${escapeHTML(x.value||x.preview||'')}</pre>`; return; }
  if (!x.values) { $('visual').innerHTML = '<div class="small-empty">Shape available · values unavailable</div>'; return; }
  const coverage=previewCoverage(x,{layered:displayView==='stack',live:true});
  $('livePreviewNotice').innerHTML=previewNotice(coverage);
  const allValues = displayView === 'stack' ? x.layers.flatMap(l=>l.values) : x.values;
  const scale = colorScale(allValues);
  if (!x.shape.length) $('visual').innerHTML = `<button class="scalar" data-row="0" data-col="0">${escapeHTML(fmt(x.values[0][0]))}</button>`;
  else if (displayView==='stack') {
    $('visual').innerHTML = `<div class="layer-scene"><div class="layer-stack">${x.layers.map((l,i)=>`<div class="layer" style="top:${(x.layers.length-1-i)*76}px;left:${i*15}px;z-index:${i+1}"><div class="layer-label">axis ${x.depth_axis} = ${l.index}</div>${matrixHTML(l.values,scale,l.index,true)}</div>`).join('')}</div></div>`;
  } else $('visual').innerHTML = matrixHTML(x.values,scale);
  $('legend').innerHTML = `<span>${escapeHTML(fmt(scale.min))}</span><span class="gradient"></span><span>${escapeHTML(fmt(scale.max))}</span><span>· visible values</span>`;
  if (x.rows>16 || x.cols>16) $('pager').innerHTML = `${x.rows>16?`<button data-page="row_start" data-delta="-16" ${x.row_start===0?'disabled':''}>↑</button><span>rows ${x.row_start}–${Math.min(x.rows-1,x.row_start+15)}</span><button data-page="row_start" data-delta="16" ${x.row_start+16>=x.rows?'disabled':''}>↓</button>`:''}${x.cols>16?`<button data-page="col_start" data-delta="-16" ${x.col_start===0?'disabled':''}>←</button><span>cols ${x.col_start}–${Math.min(x.cols-1,x.col_start+15)}</span><button data-page="col_start" data-delta="16" ${x.col_start+16>=x.cols?'disabled':''}>→</button>`:''}`;
  $('notice').textContent = coverage?.partial?'Colors are scaled to the visible values.':coverage?.total===0?'This tensor has no values.':'Every value in this tensor is shown. Darker cells have larger values.';
}
async function refreshSlice(){if(busy)return;busy=true;updateButtons();try{await inspectExpression(selected,false);}finally{busy=false;updateButtons();}}
function download(data,name,type){const u=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
async function loadSource(code,name,tutorial=null){if(busy)return;editContext=null;pauseLesson();if(!activeTutorial)storage.setItem('tensor-lens-custom-source',$('editor').value);if(state)await stop(true);state=null;editing=!code.trim();inspection=null;selectedEventId=null;breakpoints.clear();$('editor').value=code;activeTutorial=tutorial;cursor=0;cursorProgress=0;timeline=[];playMode=tutorial?'explainer':'visualizer';mainMode=playMode;visualMode='trace';storage.setItem('tensor-lens-tutorial',tutorial?.id||'');fileName=name;$('documentFile').textContent=name;storage.setItem('tensor-lens-filename',name);saveSource();renderState();renderInspection();await loadNotes();}
async function formatSource(){if(busy)return;const wasEditing=editing;if(state)await stop(true);editing=wasEditing;busy=true;updateButtons();$('editor').readOnly=true;const source=$('editor').value,points=[...breakpoints];try{const d=await request('/api/format',{code:source,breakpoints:points});if(d.changed){$('editor').value=d.code;breakpoints=new Set(d.breakpoints);saveSource();formatUndo={source,points};$('undoFormat').hidden=false;await loadNotes();renderCode();}$('status').textContent=d.changed?'Formatted with Black':'Already formatted';}catch(e){message(e.message);}finally{busy=false;$('editor').readOnly=false;updateButtons();}}
$('restart').onclick=()=>command('start');$('step').onclick=()=>command(state?'next':'start');$('stepInto').onclick=()=>command(state?'step':'start');$('continue').onclick=()=>command('continue');$('stop').onclick=()=>stop();$('edit').onclick=toggleEditing;
$('visualizerTab').onclick=()=>setPanel('visualizer');$('explainerTab').onclick=()=>setPanel('explainer');$('traceTab').onclick=()=>setPanel('trace');$('liveTab').onclick=()=>setPanel('live');$('expandInspector').onclick=()=>{const expanded=$('workspace').classList.toggle('expanded');$('expandInspector').setAttribute('aria-pressed',String(expanded));};
for(const id of ['eventDetail','historyList'])$(id).onclick=e=>{const view=e.target.closest('[data-snapshot-view]');if(view){pauseLesson();historicalView=view.dataset.snapshotView;renderTrace();return;}const cell=e.target.closest('[data-history-cell]');if(cell){pauseLesson();$('historyCellDetail').textContent=cell.dataset.historyCell;return;}const b=e.target.closest('[data-event]');if(b)jump(Number(b.dataset.event));};
$('exportTrace').onclick=()=>download(JSON.stringify({source:$('editor').value,filename:fileName,status:state.status,...state.trace},null,2),'forget-code-trace.json','application/json');
$('gutter').onclick=e=>{const n=Number(e.target.closest('[data-line]')?.dataset.line);if(!n||busy)return;if(e.altKey){breakpoints.has(n)?breakpoints.delete(n):breakpoints.add(n);renderCode();}else navigateLine(n);};
$('gutter').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.target.click();}};
$('codeView').onclick=async e=>{
  if(busy||window.getSelection().toString().trim())return;
  const animation=e.target.closest('[data-scene]');
  const line=Number(e.target.closest('[data-line]')?.dataset.line),name=e.target.closest('[data-name]')?.dataset.name;
  if(animation){if(!await navigateLine(line))return;const index=timeline.findIndex(e=>e.step?.id===activeTutorial?.steps[Number(animation.dataset.scene)]?.id);if(index>=0){playMode='explainer';mainMode='explainer';selectPosition(index,0);}return;}
  if(name)exploreVariable(name,line);else navigateLine(line);
};
$('codeView').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.target.click();}};
$('editor').oninput=()=>{saveSource();renderCode();};$('editor').onscroll=()=>{$('gutter').style.transform=`translateY(-${$('editor').scrollTop}px)`;};$('editor').onkeyup=()=>{$('cursorPosition').textContent=`Ln ${$('editor').value.slice(0,$('editor').selectionStart).split('\n').length}`;};$('editor').onkeydown=e=>{if(e.key==='Tab'){e.preventDefault();const t=e.target,start=t.selectionStart,end=t.selectionEnd;t.setRangeText('    ',start,end,'end');saveSource();renderCode();}};
$('formatCode').onclick=formatSource;$('undoFormat').onclick=async()=>{if(!formatUndo||busy)return;const u=formatUndo,wasEditing=editing;if(state)await stop(true);editing=wasEditing;$('editor').value=u.source;breakpoints=new Set(u.points);saveSource();renderCode();updateButtons();loadNotes();};
$('example').onchange=()=>{const key=$('example').value;if(tutorials[key])loadSource(tutorials[key].code,key+'.py',tutorials[key]);else if(EXAMPLES[key])loadSource(EXAMPLES[key],key+'.py');else loadSource(storage.getItem('tensor-lens-custom-source')||'','program.py');};$('newSource').onclick=()=>{storage.setItem('tensor-lens-previous-source',$('editor').value);$('example').value='custom';loadSource('','program.py');};$('openFile').onclick=()=>$('fileInput').click();$('fileInput').onchange=async e=>{const f=e.target.files[0];if(f){if(f.size>100000)message('Choose a Python file smaller than 100 KB.');else{$('example').value='custom';await loadSource(await f.text(),f.name);}}e.target.value='';};$('saveSource').onclick=()=>download($('editor').value,fileName,'text/x-python');
$('variables').onclick=e=>{const b=e.target.closest('[data-variable]');if(b)choose(b.dataset.variable);};$('follow').onclick=()=>{follow=!follow;renderVariables();if(follow&&state?.focus)inspectExpression(state.focus);};$('inspectForm').onsubmit=e=>{e.preventDefault();choose($('expression').value);};
$('matrixView').onclick=()=>{view='matrix';renderInspection();};$('stackView').onclick=()=>{view='stack';renderInspection();};
$('sliceControls').onchange=e=>{if(busy||!inspection)return;const el=e.target;options={row_axis:inspection.row_axis,col_axis:inspection.col_axis,fixed:[...inspection.fixed],row_start:inspection.row_start,col_start:inspection.col_start};if(el.dataset.axis){const key=el.dataset.axis,other=key==='row_axis'?'col_axis':'row_axis',v=Number(el.value);if(v===options[other])options[other]=options[key];options[key]=v;options.row_start=options.col_start=0;}else if(el.dataset.fixed!==undefined)options.fixed[Number(el.dataset.fixed)]=Number(el.value);refreshSlice();};
$('pager').onclick=e=>{const b=e.target.closest('[data-page]');if(b){options={...options,[b.dataset.page]:inspection[b.dataset.page]+Number(b.dataset.delta)};refreshSlice();}};
$('visual').onclick=e=>{const c=e.target.closest('[data-row]');if(!c||!inspection)return;const r=Number(c.dataset.row),col=Number(c.dataset.col),x=inspection,idx=[...x.fixed];if(x.row_axis!==null)idx[x.row_axis]=x.row_start+r;if(x.col_axis!==null)idx[x.col_axis]=x.col_start+col;let data=x.values;if(c.dataset.layer!==undefined){idx[x.depth_axis]=Number(c.dataset.layer);data=x.layers.find(l=>l.index===Number(c.dataset.layer)).values;}$('cellDetail').textContent=`${selected}[${idx.join(', ')}] = ${data[r][col]}`;};
document.addEventListener('click',e=>{document.querySelectorAll('.debug-menu[open]').forEach(menu=>{if(!menu.contains(e.target)||e.target.closest('button'))menu.open=false;});});
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.debug-menu[open]').forEach(menu=>{menu.open=false;menu.querySelector('summary').focus();});});
$('helpButton').onclick=()=>$('help').showModal();$('closeHelp').onclick=()=>$('help').close();
document.addEventListener('keydown',e=>{if(e.code==='Space'&&!e.target.closest('input,textarea,select,button,summary,[role=button]')){e.preventDefault();togglePlayback();}else if(e.shiftKey&&e.altKey&&e.code==='KeyF'){e.preventDefault();formatSource();}else if(['F10','F11','F8'].includes(e.key)){e.preventDefault();if(!busy){if(!state)command('start');else if(state.status==='paused')command(e.key==='F10'?'next':e.key==='F11'?'step':'continue');}}else if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();const selection=window.getSelection(),inCode=selection?.anchorNode&&$('codeView').contains(selection.anchorNode);if(inCode&&selection.toString().trim())choose(selection.toString());else togglePlayback();}});
(async()=>{try{
  const r=await fetch('/api/config');const c=await r.json();if(!r.ok)throw Error(c.error||'Cannot connect to local Python.');
  token=c.token;sessionId=c.session_id;configureVoice(c.speech);
  const manifest=await(await fetch('/tutorials.json')).json();tutorials=Object.fromEntries(TutorialScript.validateManifest(manifest).map(t=>[t.id,t]));
  for(const tutorial of Object.values(tutorials))if(!$('example').querySelector(`option[value="${tutorial.id}"]`)){const option=document.createElement('option');option.value=tutorial.id;option.textContent=tutorial.title+' · tutorial';$('example').append(option);}
  const requested=tutorials[playerParams.get('lesson')],sampleId=playerParams.get('sample'),sampleCode=Object.hasOwn(EXAMPLES,sampleId)?EXAMPLES[sampleId]:null;
  if(playerParams.has('sample')&&!sampleCode)throw Error('This code sample is not available.');
  if(playerParams.has('lesson')&&!requested)throw Error('This lesson is not available.');
  $('editor').value=requested?.code??sampleCode??storage.getItem('tensor-lens-source')??EXAMPLES.volume;
  lastSavedSource=$('editor').value;editing=!$('editor').value.trim();
  fileName=requested?requested.id+'.py':sampleId?sampleId+'.py':fileName;$('documentFile').textContent=fileName;
  const savedTutorial=requested||(!sampleId&&tutorials[storage.getItem('tensor-lens-tutorial')]);
  if(sampleId)$('example').value=sampleId;
  activeTutorial=TutorialScript.matchesSource(savedTutorial,$('editor').value)?savedTutorial:null;
  if(activeTutorial){$('example').value=activeTutorial.id;playMode=mainMode='explainer';}
  renderState();panelVisibility();await loadNotes();playerReady=true;announce('ready');
  if(embedded){let lastHeight=0;new ResizeObserver(()=>{const height=Math.ceil(document.querySelector('main').getBoundingClientRect().height);if(Math.abs(height-lastHeight)>2){lastHeight=height;announce('resize',{height});}}).observe(document.querySelector('main'));}
}catch(e){message(e.message);}})();
window.addEventListener('message',async event=>{
  if(!embedded||event.origin!==location.origin||event.source!==parent||event.data?.channel!=='tensor-player-control')return;
  const d=event.data;if(d.action==='dispose'){pauseLesson();manimPlayer?.destroy();manimPlayer=null;closePlayerSession();return;}if(!playerReady)return;
  if(d.action==='pause')pauseLesson();
  else if(d.action==='play'){if(d.explain===true)playExplanation();else if(!lessonPlaying)togglePlayback();}
  else if(d.action==='seek'&&Number.isInteger(d.index)&&Number.isFinite(d.progress)&&timeline.length&&!busy)selectPosition(d.index,Math.max(0,Math.min(1,d.progress)));
  else if(d.action==='load'&&!busy){
    if(typeof d.code==='string'&&d.code.length<=100000)await loadSource(d.code,'program.py');
    else if(typeof d.lesson==='string'&&tutorials[d.lesson])await loadSource(tutorials[d.lesson].code,d.lesson+'.py',tutorials[d.lesson]);
    else if(typeof d.sample==='string'&&Object.hasOwn(EXAMPLES,d.sample))await loadSource(EXAMPLES[d.sample],d.sample+'.py');
  }
});

document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseLesson();});
window.addEventListener('pagehide',()=>{lessonPlayer?.destroy();motionPlayer?.destroy();manimPlayer?.destroy();closePlayerSession();});

function syncTutorialUI(){
  if(activeTutorial&&!TutorialScript.matchesSource(activeTutorial,$('editor').value)){
    activeTutorial=null;storage.removeItem('tensor-lens-tutorial');$('example').value='custom';pauseLesson();
  }
  $('explainerTab').disabled=!activeTutorial;
  $('explainerTab').title=activeTutorial?'An authored explanation of this tutorial':'Choose a tutorial for an authored explanation';
  if(!activeTutorial){if(mainMode==='explainer')mainMode='visualizer';playMode='visualizer';}
  $('documentTitle').textContent=activeTutorial?.title||'Your code, made visible.';
  $('documentIntro').textContent=activeTutorial?.description||'Paste your Python. Press play, then pause to explore the values.';
}
function pauseLesson(){
  lessonPlayer?.pause();lessonPlaying=false;motionPlayer?.pause(true);voiceStatus='';renderFooter();
}
function selectPosition(index,progress=0,inspect=false){
  pauseLesson();cursor=Math.max(0,Math.min(timeline.length-1,index));cursorProgress=progress;traceFollow=false;
  if(inspect){mainMode='visualizer';visualMode='trace';}
  renderCurrent();
}
async function navigateLine(line){
  if(busy||lineNavigationPending||!Number.isInteger(line)||line<1)return false;
  lineNavigationPending=true;
  const serial=generation,source=$('editor').value;
  const stale=()=>serial!==generation||source!==$('editor').value;
  try{
    pauseLesson();message();
    let index=ExecutionNavigation.lineIndex(timeline,line,cursor);
    if(index<0){
      if(!notes.length)await loadNotes();
      if(stale())return false;
      // Multiline statements share one executable start line.
      const note=notes.find(n=>n.line===line)||notes.filter(n=>n.line<=line&&n.end_line>=line).sort((a,b)=>b.line-a.line)[0];
      if(!note){message('Choose a Python statement to inspect.');return false;}
      line=note.line;
      index=ExecutionNavigation.lineIndex(timeline,line,cursor);
      if(index<0){
        if(!state||state.status==='stopped')await command('start');
        if(stale())return false;
        if(state?.status==='paused')await command('run_to',{target_line:line});
        if(stale())return false;
        index=ExecutionNavigation.lineIndex(timeline,line,cursor);
      }
    }
    if(index<0){if(!$('banner').textContent)message(state?.status==='paused'?'Python paused before reaching this line. Continue when ready.':'This line was not reached in this execution.');return false;}
    editing=false;focusedVariable='';selectPosition(index,0,true);updateButtons();return true;
  }finally{lineNavigationPending=false;}
}
function renderCurrent(){
  lessonPlayer?.destroy();lessonPlayer=null;motionPlayer?.destroy();motionPlayer=null;manimPlayer?.destroy();manimPlayer=null;
  selectedEventId=timeline[cursor]?.event.id??null;
  panelVisibility();renderCode();renderTrace();
  if(mainMode==='explainer')renderLesson();
  const entry=timeline[cursor];if(entry){attachPlayback(entry);lessonPlayer.seek(cursorProgress);}
  renderFooter();
  const line=$('codeView').querySelector('.recorded'),wrap=$('editorWrap');
  if(line&&(line.offsetTop<wrap.scrollTop||line.offsetTop>wrap.scrollTop+wrap.clientHeight-50))wrap.scrollTop=Math.max(0,line.offsetTop-80);
}
function renderLesson(){
  const entry=timeline[cursor],step=entry?.step,event=entry?.event;
  $('explainerPanel').classList.toggle('manim-explainer',!!step?.media);
  $('explainerPanel').querySelector('.tutorial-heading').hidden=!event;
  $('sceneEyebrow').textContent=event?`LINE ${event.line} / ${step?'GUIDED EXPLANATION':'EXECUTION'}`:'A GUIDED EXPLANATION';
  $('tutorialTitle').textContent=step?.title||(!event?'Watch the idea take shape.':event.kind==='output'?'What Python prints':'Follow the execution');
  $('tutorialDescription').textContent=step?.insight||(!event?'Play the tutorial, or choose a line after execution.':'');
  $('tutorialDescription').hidden=!$('tutorialDescription').textContent;
  if(!event){$('lessonStage').innerHTML=`<div class="lesson-welcome lesson-ready"><span aria-hidden="true">${activeTutorial?.id.startsWith('clip-')?'image ↔ text':'0  1  2  3  …'}</span><h2>See the code unfold.</h2><p>Play for a guided explanation.<br>Or click any code line to inspect its values.</p></div>`;return;}
  if(step?.media&&ManimMedia.validMedia(step.media)){
    $('lessonStage').innerHTML='<figure class="manim-scene"><div class="manim-canvas" role="img" aria-label="Animated tutorial transformation"></div><figcaption class="lesson-caption"></figcaption></figure>';
    manimPlayer=new ManimMedia.AuthoredScene($('lessonStage').querySelector('.manim-canvas'),step,event,error=>{pauseLesson();message(error.message);});
  }else if(step?.visual){
    $('lessonStage').innerHTML=TeachingScenes.render(event,step);
  }else if(event.motion?.cells?.length){
    $('lessonStage').innerHTML='<section class="tensor-motion" aria-label="Tutorial transformation"></section>';
    motionPlayer=new TensorMotion.MotionPlayer($('lessonStage').firstElementChild,event.motion,{autoplay:false,captionAt:p=>step?TutorialScript.captionAt(step,p):event.explanation,onManualPause:pauseLesson});
    motionPlayer.element.querySelector('.motion-controls').hidden=true;
  }else if(event.kind==='output'){
    $('lessonStage').innerHTML=`<div class="output-scene"><span class="scene-label">PYTHON → OUTPUT</span><pre class="recorded-output">${escapeHTML(event.text)}</pre><p class="lesson-caption"></p></div>`;
  }else if(event.kind==='operation'){
    const output=event.outputs?.[0],nextMotion=timeline.slice(cursor+1).find(e=>e.event.motion?.cells?.length&&e.event.inputs?.[0]?.tensor_id===output?.tensor_id&&e.event.inputs?.[0]?.revision===output?.revision)?.event.motion;
    const values=nextMotion&&!nextMotion.partial_input?nextMotion.cells.map(c=>c.value):output?.values?.flat()||[];
    $('lessonStage').innerHTML=`<div class="sequence-scene"><span class="scene-label">${escapeHTML(event.op.split('.')[1])}</span><div class="sequence-values">${values.map((v,i)=>`<span style="--order:${i}">${escapeHTML(fmt(v))}</span>`).join('')}</div><p class="sequence-shape">${escapeHTML(shapeText(event.outputs?.[0]?.shape||[]))} elements${!nextMotion&&event.outputs?.[0]?.partial?' · sampled':''}</p><p class="lesson-caption"></p></div>`;
  }else{
    const source=$('editor').value.split('\n')[event.line-1]?.trim()||'';
    $('lessonStage').innerHTML=`<div class="import-scene"><span class="scene-label">PYTHON</span><div class="import-flow"><span>${/^import |^from /.test(source)?'Module':'Line '+event.line}</span><b>→</b><span>Current scope</span></div><code>${escapeHTML(source)}</code><p class="lesson-caption"></p></div>`;
  }
}
function attachPlayback(entry){
  const narrated=mainMode==='explainer'&&!!entry.step&&!muted;
  const step=entry.step||{caption:entry.event.explanation||'Python moves to the next execution point.',duration_ms:1600};
  lessonPlayer=new TutorialAudio.TutorialPlayback(step,{
    load:async(text,signal,index)=>{
      if(manimPlayer)await manimPlayer.ready(signal);
      if(!narrated){const cues=TutorialAudio.cuesFor(step);return TutorialVoice.silent(Math.max(.2,(mainMode==='explainer'?step.duration_ms:1800)/1000*((cues[index+1]?.at??1)-cues[index].at)));}
      if(voiceEngine==='system')return TutorialVoice.system(text,signal);
      return TutorialVoice.kitten(text,signal,{token,voice:voiceName,host:$('explainerPanel')});
    },
    frame:(progress,text)=>{
      cursorProgress=progress;
      manimPlayer?.seek(progress);
      if(motionPlayer){motionPlayer.progress=progress;motionPlayer.draw();motionPlayer.phaseEl.textContent=text;applySceneFocus(step,progress);}
      else{
        const caption=$('lessonStage').querySelector('.lesson-caption');if(caption)caption.textContent=text;if(entry.step?.visual)TeachingScenes.update($('lessonStage'),progress,entry.step);
        $('lessonStage').querySelectorAll('.sequence-values span').forEach((cell,i,all)=>cell.classList.toggle('revealed',i/Math.max(1,all.length-1)<=progress*2));
      }
      renderFooter();
    },
    state:playing=>{lessonPlaying=playing;if(!playing)voiceStatus='';renderFooter();},
    loading:()=>{voiceStatus=narrated?'Preparing audio…':'';renderFooter();},
    ready:()=>{voiceStatus='';renderFooter();},
    error:error=>{message('Narration could not play. Press Play to retry, or mute narration to continue silently. '+error.message);},
    complete:()=>{
      const next=timeline.findIndex((item,i)=>i>cursor&&(mainMode!=='explainer'||!activeTutorial||item.step));
      if(next>=0){selectPosition(next);lessonPlayer?.play();}
      else {pauseLesson();cursorProgress=1;renderFooter();announce('ended',{lesson:activeTutorial?.id||null});}
    }
  });
  lessonPlayer.setRate(Number($('playbackSpeed').value));
}
function applySceneFocus(step,progress){
  if(!motionPlayer||motionPlayer.selected)return;
  const cue=[...(step.cues||[])].reverse().find(c=>c.at<=progress),focus=cue?.focus;
  motionPlayer.tiles.forEach(({tile,cell,rect})=>{
    const matched=!focus||(focus.source?JSON.stringify(cell.source)===JSON.stringify(focus.source):cell.source[focus.axis]===focus.index);
    const base=cell.target===null?1-.94*Math.min(1,Math.max(0,(progress-.14)/.3)):1;
    tile.setAttribute('opacity',String(base*(matched?1:.18)));rect.setAttribute('stroke-width',focus&&matched?'2.3':'1.2');
  });
  motionPlayer.detail.textContent=cue?.label||'Select any value to follow its coordinates.';
  if(focus?.source){
    const cell=motionPlayer.motion.cells.find(c=>JSON.stringify(c.source)===JSON.stringify(focus.source));
    if(cell?.target){const a=motionPlayer.scene.source.points[cell.source.join(',')],b=motionPlayer.scene.target.points[cell.target.join(',')];motionPlayer.path.setAttribute('d',`M ${a.x+a.w/2} ${a.y+a.w/2} Q 260 20 ${b.x+b.w/2} ${b.y+b.w/2}`);}
  }
}
function playExplanation(){
  if(!activeTutorial){message('This code has no authored explanation. Use Visualizer to inspect its execution.');return;}
  if(lessonPlaying&&mainMode==='explainer'&&!muted)return;
  pauseLesson();muted=false;mainMode=playMode='explainer';visualMode='trace';renderCurrent();
  return togglePlayback();
}
async function togglePlayback(){
  if(busy)return;
  if(lessonPlaying){pauseLesson();return;}
  message();
  const runGeneration=generation,source=$('editor').value;
  if(!timeline.length){await run();if(generation!==runGeneration||source!==$('editor').value||!timeline.length||state?.status==='stopped')return;cursor=0;cursorProgress=0;}
  else if(state?.status==='paused'&&state.reason==='target complete'){
    // A first-run line click captures only through that statement. Complete the
    // trace on Play, then restore the same narration/seek position.
    const eventId=timeline[cursor]?.event.id,progress=cursorProgress;
    await command('continue');
    if(generation!==runGeneration||source!==$('editor').value||state?.status==='stopped')return;
    const retained=timeline.findIndex(entry=>entry.event.id===eventId);
    cursor=retained>=0?retained:0;cursorProgress=retained>=0?progress:0;traceFollow=false;
    renderCurrent();
  }
  else if(cursor===timeline.length-1&&cursorProgress>=1){
    if(state?.status==='paused'){
      const previousId=timeline.at(-1)?.event.id;await command('continue');if(generation!==runGeneration||state?.status==='stopped')return;
      const next=timeline.findIndex(e=>e.event.id>previousId);if(next<0){renderFooter();return;}cursor=next;cursorProgress=0;
    }else{cursor=0;cursorProgress=0;}
  }
  if(mainMode!==playMode||mainMode==='visualizer'&&visualMode!=='trace'){mainMode=playMode;visualMode='trace';renderCurrent();}
  else if(!lessonPlayer||lessonPlayer.finished||selectedEventId!==timeline[cursor]?.event.id)renderCurrent();
  if(!lessonPlayer)renderCurrent();
  lessonPlayer?.play();
}
function renderFooter(){
  const entry=timeline[cursor],atEnd=timeline.length&&cursor===timeline.length-1&&cursorProgress>=1;
  $('globalPlay').disabled=busy;LensIcons.set($('globalPlay'),lessonPlaying?'pause':'play');LensIcons.set($('previousStep'),'previous');LensIcons.set($('nextStep'),'next');$('globalPlay').setAttribute('aria-label',lessonPlaying?'Pause':'Play');
  $('previousStep').disabled=busy||!timeline.length||cursor===0&&cursorProgress===0;
  $('nextStep').disabled=busy||!timeline.length||cursor>=timeline.length-1;
  $('globalSeek').disabled=busy||!timeline.length;$('globalSeek').max=String(Math.max(1,timeline.length)*1000);
  $('globalSeek').value=String(ExecutionNavigation.encode(cursor,cursorProgress));
  $('globalSeek').setAttribute('aria-valuetext',entry?`Line ${entry.event.line}, step ${cursor+1} of ${timeline.length}, ${Math.round(cursorProgress*100)} percent`:'Not yet executed');
  $('playbackContext').textContent=entry?`Line ${entry.event.line} · ${entry.step?.title||entry.event.op?.split('.')[1]|| (entry.event.kind==='output'?'Printed output':'Python')}`:'Ready when you are';
  $('playbackPosition').textContent=timeline.length?`${cursor+1} / ${timeline.length}`:'0 / 0';
  $('playbackStatus').textContent=busy?'Executing Python…':voiceStatus|| (atEnd?(state?.status==='paused'?'Breakpoint · Play to continue':'Complete · Play to replay'):lessonPlaying?(mainMode==='visualizer'?'Playing · visualizer':muted?'Playing · muted':'Playing · narration'):timeline.length?'Paused · Play from here':'Play to begin');
  const soundOff=muted||mainMode!=='explainer';$('narrationToggle').disabled=!activeTutorial;LensIcons.set($('narrationToggle'),soundOff?'muted':'volume');$('narrationToggle').setAttribute('aria-pressed',String(soundOff));$('narrationToggle').setAttribute('aria-label',soundOff?'Enable narration':'Mute narration');$('narrationToggle').title=soundOff?'Enable narrated explanation':'Mute narration';
  const now=performance.now();if(now-lastProgressNotice>150||!lessonPlaying){lastProgressNotice=now;announce('progress',{index:cursor,progress:cursorProgress,count:timeline.length,line:entry?.event.line||null,playing:lessonPlaying});}
  const signature=timeline.map(x=>x.event.id).join(',');
  if($('timelineMarks').dataset.signature!==signature){$('timelineMarks').dataset.signature=signature;$('timelineMarks').innerHTML=timeline.map((_,i)=>`<i style="left:${i/timeline.length*100}%"></i>`).join('');}
}
function configureVoice(speech){voiceEngine=speech?.available?'kitten':'system';voiceName=speech?.voices?.includes('Jasper')?'Jasper':speech?.voices?.[0]||'Jasper';}
$('globalPlay').onclick=togglePlayback;
$('previousStep').onclick=()=>selectPosition(cursorProgress>.05?cursor:cursor-1);
$('nextStep').onclick=()=>selectPosition(cursor+1);
$('globalSeek').oninput=e=>{const target=ExecutionNavigation.decode(e.target.value,timeline.length);selectPosition(target.index,target.progress);};
$('narrationToggle').onclick=()=>{const resume=lessonPlaying;pauseLesson();if(mainMode!=='explainer'&&activeTutorial){mainMode=playMode='explainer';muted=false;}else muted=!muted;renderCurrent();if(resume)lessonPlayer?.play();};
$('playbackSpeed').onchange=()=>{if(voiceEngine==='system'&&mainMode==='explainer'){pauseLesson();renderCurrent();}lessonPlayer?.setRate(Number($('playbackSpeed').value));};
