const $ = id => document.getElementById(id);
const EXAMPLES = {
  matrix: `import torch\n\n# Two matrices, one new perspective.\na = torch.tensor([[1., 2., 3.],\n                  [4., 5., 6.]])\nb = torch.tensor([[1., 0.],\n                  [0., 1.],\n                  [1., 1.]])\n\n# (2 × 3) @ (3 × 2) → (2 × 2)\nc = a @ b\n\n# Try inspecting c[0] or a[:, 1]\nscaled = c / c.max()\nprint("Result:", c)\nprint("Shape:", tuple(c.shape))\n`,
  volume: `import torch\n\n# A small volume: depth × rows × columns\nvolume = torch.arange(48).reshape(3, 4, 4)\n\n# Click volume, then choose 3D layers.\nfirst_layer = volume[0]\ncolumn = volume[:, :, 1]\n\n# Follow the shape as the axes change.\ntransposed = volume.permute(1, 0, 2)\nbatched = volume.unsqueeze(0).repeat(2, 1, 1, 1)\nprint("Batch shape:", batched.shape)\n`,
  attention: `import torch\nimport math\n\ntorch.manual_seed(7)\n# batch × tokens × embedding dimension\nx = torch.randn(2, 4, 3)\nweights = torch.randn(3, 3)\nq = x @ weights\nk = x\nv = x\n\n# (2, 4, 3) @ (2, 3, 4) → (2, 4, 4)\nscores = q @ k.transpose(-2, -1)\nscores = scores / math.sqrt(3)\nattention = torch.softmax(scores, dim=-1)\noutput = attention @ v\nprint("Output shape:", output.shape)\n`,
  autograd: `import torch\n\nx = torch.tensor([[1., 2.], [3., 4.]],\n                 requires_grad=True)\nw = torch.tensor([[0.5], [1.0]],\n                 requires_grad=True)\n\nprediction = x @ w\nloss = (prediction ** 2).mean()\nloss.backward()\n\n# Inspect x.grad or w.grad after backward.\nx_gradient = x.grad\nw_gradient = w.grad\nprint("Loss:", loss.item())\n`,
  python: `# Regular Python works too: functions, loops, dicts.\ndef square(value):\n    result = value * value\n    return result\n\nnumbers = [1, 2, 3, 4]\nsquares = []\nfor number in numbers:\n    squared = square(number)\n    squares.append(squared)\n\nsummary = {"values": squares, "total": sum(squares)}\nprint(summary)\n`,
  numpy: `import numpy as np\n\nx = np.arange(24).reshape(2, 3, 4)\nmean = x.mean(axis=0)\ncentered = x - mean\ntransposed = x.transpose(2, 0, 1)\nprint("Centered shape:", centered.shape)\n`
};
const LEGACY_EXAMPLES = {...EXAMPLES};
const SOURCE_NOTES = {
  volume: {
    'import torch': 'First, import PyTorch. We will use it to create a small volume that we can explore one layer at a time.',
    'volume =': 'Create the numbers zero through forty seven, then reshape them into three layers. Each layer has four rows and four columns. The values stay the same; only their arrangement changes.',
    'first_layer =': 'Index zero selects the first layer. A three dimensional tensor becomes a four by four matrix. The inspector follows this new variable automatically.',
    'column =': 'Keep every layer and every row, but select column one. That removes the last dimension, leaving a three by four matrix.',
    'transposed =': 'Permute swaps the order of the axes. The four row positions come first, then the three layers, then the four columns. This is a different view of the same data.',
    'batched =': 'Add a batch dimension, then repeat the volume twice. The shape is now two by three by four by four. Use the dimension controls to look inside each batch.',
    'print(': 'Print the final shape. The walkthrough is complete. You can keep inspecting any variable or restart and try a different operation.'
  },
  matrix: {
    'import torch': 'Import PyTorch to work with tensors.',
    'a =': 'Create matrix a with two rows and three columns. Each row will be combined with the columns of the next matrix.',
    'b =': 'Create matrix b with three rows and two columns. The inner dimensions match, so these matrices can be multiplied.',
    'c =': 'Multiply a by b. Each output cell is a row of a dotted with a column of b. The resulting shape is two by two.',
    'scaled =': 'Divide every value by the largest value in c. The shape stays two by two, and the largest value becomes one.',
    'print(': 'Print the result so we can compare it with the visual inspector.'
  },
  attention: {
    'import torch': 'Import PyTorch to build a small attention example.',
    'import math': 'Import the square root operation used to scale attention scores.',
    'torch.manual_seed': 'Fix the random seed so restarting produces the same tensors.',
    'x =': 'Create two batches, with four tokens per batch and three features per token.',
    'weights =': 'Create a three by three projection matrix.',
    'q =': 'Project the input into queries. Matrix multiplication preserves the batch and token axes.',
    'k =': 'Use the input as keys for this small example.',
    'v =': 'Use the input as values as well.',
    'scores = q': 'Transpose the last two key dimensions, then multiply. Each token now has a score for each of the four tokens in its batch.',
    'scores = scores': 'Divide scores by the square root of the feature dimension. This keeps the scores from growing too large.',
    'attention =': 'Apply softmax across the final dimension. Each row becomes a distribution of attention weights that adds up to one.',
    'output =': 'Use the attention weights to mix the values. The output returns to two batches, four tokens, and three features.',
    'print(': 'Print the output shape. Inspect attention to explore how tokens weighted each other.'
  },
  autograd: {
    'import torch': 'Import PyTorch to trace a small gradient computation.',
    'x =': 'Create the input tensor with gradient tracking enabled.',
    'w =': 'Create a column of weights, also with gradient tracking enabled.',
    'prediction =': 'Multiply the input by the weights to create two predictions.',
    'loss =': 'Square the predictions and average them into one scalar loss.',
    'loss.backward': 'Backpropagate from the loss. PyTorch fills the gradient fields on the input and weight tensors.',
    'x_gradient =': 'Read the input gradient. Each value tells us how the loss changes with that input element.',
    'w_gradient =': 'Read the weight gradient. These are the derivatives an optimizer would use to update the weights.',
    'print(': 'Print the scalar loss. Both gradients remain available in the inspector.'
  },
  python: {
    'def square': 'Define a function that squares a number. Step over calls to keep the walkthrough moving, or step into them to inspect their local variables.',
    'result =': 'Multiply the input by itself and store the result.',
    'return result': 'Return the squared value to the caller.',
    'numbers =': 'Create four input numbers.',
    'squares =': 'Start an empty list to collect the results.',
    'for number': 'Take the next input from the list.',
    'squared =': 'Call the square function. Playback steps over the call and shows the returned value.',
    'squares.append': 'Append the squared value to our results list.',
    'summary =': 'Combine the squared values and their total in a dictionary.',
    'print(': 'Print the summary. Plain Python values can be inspected too.'
  },
  numpy: {
    'import numpy': 'Import NumPy. Array inspection works just like tensor inspection.',
    'x =': 'Arrange twenty four values in two layers of three rows and four columns.',
    'mean =': 'Average over the first axis. The two layers become one three by four matrix.',
    'centered =': 'Subtract the mean from each layer. NumPy broadcasts the smaller matrix across both layers.',
    'transposed =': 'Move the last axis to the front. The values are unchanged, but the shape becomes four by two by three.',
    'print(': 'Print the centered shape, then explore the arrays at your own pace.'
  }
};
for (const [key, source] of Object.entries(EXAMPLES)) {
  EXAMPLES[key] = source.split('\n').flatMap(line => {
    const entry = Object.entries(SOURCE_NOTES[key]).find(([prefix]) => line.trimStart().startsWith(prefix));
    return entry ? [`${line.match(/^\s*/)[0]}# explain: ${entry[1]}`, line] : [line];
  }).join('\n');
}
const ARTICLES = {
  volume: ['Thinking in three dimensions.', 'Follow a tensor from a sequence of numbers to layers, slices, and a batch.'],
  matrix: ['When two matrices meet.', 'Watch rows and columns become something new, one operation at a time.'],
  attention: ['A closer look at attention.', 'From queries and keys to a weighted view of the world.'],
  autograd: ['Following the gradient.', 'A small computation, and the path its derivatives take back.'],
  python: ['A thought, line by line.', 'Functions, loops, and the values that connect them.'],
  numpy: ['The shape of an array.', 'A sequence becomes a volume. A volume becomes a different view.']
};
let token, state = null, busy = false, selected = '', inspection = null, options = {}, view = 'matrix';
let breakpoints = new Set(), hoverTimer, inspectionSerial = 0, follow = true, muted = false;
let fileName = localStorage.getItem('tensor-lens-filename') || 'volume.py';
let panelMode = 'explainer', autoExplain = true, animationAbort = null, animationNote = null;
let formatUndo = null;
let notes = [], lessonTimer, speechAvailable = false, replayAbort = null, editing = false;
const escapeHTML = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = value => typeof value === 'number' ? (Number.isInteger(value) ? String(value) : Number(value.toPrecision(4)).toString()) : String(value);
const shapeText = shape => shape.length ? shape.join(' × ') : 'scalar';
function message(text = '') { $('banner').textContent = text; $('banner').hidden = !text; }
function updateButtons() {
  const active = state && ['paused','finished','error'].includes(state.status);
  for (const id of ['step','stepInto','continue']) $(id).disabled = busy || state?.status !== 'paused';
  $('formatCode').disabled = busy || !!active; $('undoFormat').disabled = busy || !!active;
  $('formatCode').title = active ? 'Choose Edit to stop debugging before formatting' : 'Format Python · Shift + Alt + F';
  $('start').disabled = busy; $('stop').disabled = busy;
  $('stop').textContent = editing && !active ? 'Read' : 'Edit';
  $('inspect').disabled = busy || !active; $('expression').disabled = busy || !active;
  for (const id of ['example','fileInput','openFile']) $(id).disabled = busy || !!active;
  $('play').disabled = busy && !player.playing;
  $('voice').disabled = $('engine').value !== 'kitten';
  $('replay').disabled = busy || !animationNote?.text;
  $('runPrint').disabled=busy||!!state&&state.status!=='stopped'&&(state.status!=='paused'||!state.line||animationNote?.line<state.line);
}
async function request(path, payload, signal) {
  const response = await fetch(path,{method:'POST',headers:{'Content-Type':'application/json','X-Tensor-Lens-Token':token},body:JSON.stringify(payload),signal});
  if (!response.ok) { const data = await response.json(); throw Error(data.error || 'The local runtime is unavailable.'); }
  return response;
}
async function api(payload) { return (await request('/api/command',payload)).json(); }
async function command(action, automatic = false, extra = {}) {
  if (!automatic) pausePlayback();
  if (busy) return;
  busy = true; message(); updateButtons(); $('status').textContent = 'Running…';
  try {
    if (action === 'start') { player.lastNote = ''; selected = ''; inspection = null; options = {}; follow = true; editing = false; }
    const priorNote=state?.explanation;
    state = await api({...extra,action,code:action==='start'?$('editor').value:undefined,breakpoints:[...breakpoints]});
    if (action === 'stop') { selected='';inspection=null;options={};$('expression').value='';editing=true; }
    const names = state.variables?.map(v=>v.name) || [];
    if (action !== 'stop') {
      if (follow || !selected) {
        const focus = state.focus || state.variables?.find(v=>v.kind!=='python')?.name || names.at(-1) || '';
        if (focus !== selected) options = {};
        selected = focus;
      } else if (/^[A-Za-z_]\w*$/.test(selected) && !names.includes(selected)) {
        selected = state.focus || names.at(-1) || ''; follow = true; options = {};
      }
    }
    renderState();
    if(priorNote?.animation?.operations.some(o=>o.kind==='print')&&state.output_events?.some(e=>e.line>=priorNote.line&&e.line<=priorNote.end_line)){setAnimation(priorNote);explainer.draw(1);}
    if (selected) await inspectExpression(selected,false);
    else {inspection=null;renderInspection();}
    if (state.reason === 'Step limit reached') message(state.reason);
    return state;
  } catch (error) {
    state = {status:'stopped',variables:[],output:''};inspection=null;
    renderState();renderInspection();message(error.message);
    if (automatic) throw error;
  } finally {busy=false;updateButtons();}
}
function tokenized(line, lineNumber) {
  const pattern = /(#.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:def|return|import|from|as|for|in|if|else|elif|while|try|except|finally|raise|with|class|pass|True|False|None|and|or|not|is|lambda|yield|async|await|break|continue)\b|\b\d+(?:\.\d*)?\b|\b[A-Za-z_]\w*\b)/g;
  let result='',end=0;
  for(const match of line.matchAll(pattern)) {
    result+=escapeHTML(line.slice(end,match.index));const word=match[0];
    const cls=word.startsWith('#')?'comment':/^["']/.test(word)?'string':/^\d/.test(word)?'number':/^(def|return|import|from|as|for|in|if|else|elif|while|try|except|finally|raise|with|class|pass|True|False|None|and|or|not|is|lambda|yield|async|await|break|continue)$/.test(word)?'keyword':'name';
    const clickable=cls==='name'&&(notes.find(n=>n.line===lineNumber)?.assignments?.includes(word)||state?.variables?.some(v=>v.name===word));
    result+=`<span ${clickable?`role="button" tabindex="0" aria-label="Explore ${escapeHTML(word)} on line ${lineNumber}"`:''} class="tok-${cls}${cls==='name'&&/^\s*\(/.test(line.slice(match.index+word.length))?' tok-function':''}"${cls==='name'?` data-name="${escapeHTML(word)}"`:''}>${escapeHTML(word)}</span>`;end=match.index+word.length;
  }
  return result+escapeHTML(line.slice(end));
}
function renderCode() {
  const lines=$('editor').value.split('\n');document.body.dataset.activeLine=String(!!state?.line);
  const active=state&&state.status!=='stopped',reading=active||!editing;
  const visible=lines.map((line,i)=>({line,number:i+1})).filter(item=>!reading||!item.line.trimStart().startsWith('# explain:'));
  $('gutter').innerHTML=visible.map(({number})=>`<div class="line-number ${breakpoints.has(number)?'breakpoint':''} ${state?.line===number?'current':''}" data-line="${number}" role="button" tabindex="0" aria-label="Toggle breakpoint on line ${number}" aria-pressed="${breakpoints.has(number)}">${number}</div>`).join('');
  $('editor').hidden=!!reading;$('codeView').hidden=!reading;
  $('gutter').style.transform=reading?'':`translateY(-${$('editor').scrollTop}px)`;
  if(reading){
    $('codeView').innerHTML=visible.map(({line,number})=>`<div class="code-line ${state?.line===number?'current':''}" data-line="${number}">${tokenized(line,number)||' '}${notes.find(n=>n.line===number&&n.animation)?`<button class="line-video" data-explain="${number}" aria-label="Watch explanation for line ${number}" title="Preview this line without executing it">${notes.find(n=>n.line===number)?.animation.operations[0].kind==='flow'?'↗':'▷'}</button>`:''}</div>`).join('');
    if(state?.line){const wrap=$('editorWrap'),y=visible.findIndex(item=>item.number===state.line)*27;if(y<wrap.scrollTop||y>wrap.scrollTop+wrap.clientHeight-80)wrap.scrollTop=Math.max(0,y-100);}
  }
  $('documentState').textContent=active?'Live Python session':editing?'Editing code & notes':'Reading view';
  $('lineHint').textContent=state?.line?`Next: line ${state.line} · click an assignment to reveal its value`:'Click a variable to run to its value · gutter adds a breakpoint.';
  updateCursor();markExplainedLine();
}
function updateCursor(){const before=$('editor').value.slice(0,$('editor').selectionStart);$('cursorPosition').textContent=`Ln ${state?.line||before.split('\n').length}`;}
function setFileName(name){fileName=name;$('documentFile').textContent=name;document.title=`${name} · Forget Code`;localStorage.setItem('tensor-lens-filename',name);}
function renderArticle(key){const [title,intro]=ARTICLES[key]||['A thought, line by line.','Read your Python, listen to the notes, and explore what happens.'];$('lessonTitle').textContent=title;$('lessonIntro').textContent=intro;$('lessonCategory').textContent=key==='python'?'PYTHON / EXPLORATIONS':key==='numpy'?'NUMPY / EXPLORATIONS':'PYTORCH / EXPLORATIONS';}
function renderVariables(){
  const values=state?.variables||[];$('varCount').textContent=values.length;
  $('variables').innerHTML=values.length?values.map(v=>`<button class="variable ${selected===v.name?'selected':''}" data-variable="${escapeHTML(v.name)}"><span class="var-name">${escapeHTML(v.name)}</span><span class="var-type">${escapeHTML(v.dtype||v.type||v.kind)}</span><span class="var-value">${escapeHTML(v.shape?'['+shapeText(v.shape)+']':v.preview||v.error||'')}</span></button>`).join(''):'<div class="small-empty">Variables appear when execution pauses.</div>';
  $('follow').setAttribute('aria-pressed',String(follow));$('followLabel').textContent=follow?'Auto-follow':'Pinned selection';
  $('follow').title=follow?'Follow the latest updated variable':'This variable stays selected until you choose another';
}
function renderNarration(note=state?.explanation){
  $('explanation').textContent=note?.text||(state?.status==='finished'?'That’s the walkthrough. Stay here, explore the variables, or change the code and follow a new idea.':state?.status==='error'?'Python stopped with an error. Open the output below, then inspect the variables to understand what happened.':'Press play to hear the code explained as it runs. Pause anywhere, follow a variable, and take your time.');
  $('narrationLine').textContent=note?`Line ${note.line}`:'';
  $('explanationOrigin').textContent=note?(note.origin==='source'?'From your source notes':'Basic description · from Python syntax'):'Your pace. Every dimension.';
  const index=notes.findIndex(n=>n.id===note?.id);
  $('readingProgress').style.width=state?.status==='finished'?'100%':`${notes.length&&index>=0?index/notes.length*100:0}%`;
}
function renderState(){
  $('status').textContent=({paused:state?.line?`Paused before line ${state.line}`:'Result ready · end of scope',finished:'Complete · keep exploring',error:'Python error',stopped:'Ready'})[state?.status]||'Ready';
  $('stepCount').textContent=`${state?.step||0} steps`;
  $('stack').textContent=state?.stack?.map(x=>x.function.replace('<module>','module')).reverse().join(' → ')||'';
  const output=(state?.output||'')+(state?.error?'\n'+state.error:'');$('console').textContent=output||'No output.';$('outputCount').textContent=output?`${output.split('\n').filter(Boolean).length} lines`:'No output yet';
  if(state?.error)$('outputDetails').open=true;
  renderCode();renderVariables();renderNarration();syncExplainer();updateButtons();
}
async function inspectExpression(expression,reset=true){
  if(!state||state.status==='stopped')return;const serial=++inspectionSerial;if(reset)options={};
  try{const result=await api({action:'inspect',expression,options});if(serial!==inspectionSerial)return;if(result.error){message(result.error);inspection=null;renderInspection();return;}selected=expression;$('expression').value=expression;inspection=result.inspection;renderVariables();renderInspection();}
  catch(error){message(error.message);}
}
async function choose(expression){setPanel('visualizer');pausePlayback();if(busy||!expression.trim())return;follow=false;busy=true;updateButtons();try{await inspectExpression(expression.trim());}finally{busy=false;updateButtons();}}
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
  $('emptyInspector').hidden = !!inspection; $('inspectorContent').hidden = !inspection;
  if (!inspection) return;
  const x = inspection, isTensor = !!x.shape;
  $('tensorKind').textContent = x.kind === 'torch' ? 'PyTorch Tensor' : x.kind === 'numpy' ? 'NumPy Array' : 'Python Value';
  $('tensorName').textContent = selected;
  $('shapeBadge').textContent = isTensor ? shapeText(x.shape) : x.type;
  $('metadata').innerHTML = isTensor ? [x.dtype, x.device, `${x.numel.toLocaleString()} elements`, x.requires_grad?'requires grad':null, x.stride?`stride (${x.stride.join(', ')})`:null].filter(Boolean).map(m=>`<span>${escapeHTML(m)}</span>`).join('') : `<span>${escapeHTML(x.type)}</span>`;
  $('shapeDiagram').innerHTML = isTensor ? x.shape.map((n,i)=>`${i?'<span class="dimension-times">×</span>':''}<span class="dimension"><b>${n}</b><small>axis ${i}</small></span>`).join('') : '';
  $('shapeDiagram').hidden = !isTensor || !x.shape.length;
  $('stackView').disabled = !x.layers?.length;
  if (view === 'stack' && !x.layers?.length) view = 'matrix';
  $('matrixView').classList.toggle('active',view==='matrix'); $('stackView').classList.toggle('active',view==='stack');
  $('matrixView').setAttribute('aria-pressed', String(view==='matrix')); $('stackView').setAttribute('aria-pressed', String(view==='stack'));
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
  const allValues = view === 'stack' ? x.layers.flatMap(l=>l.values) : x.values;
  const scale = colorScale(allValues);
  if (!x.shape.length) $('visual').innerHTML = `<button class="scalar" data-row="0" data-col="0">${escapeHTML(fmt(x.values[0][0]))}</button>`;
  else if (view==='stack') {
    $('visual').innerHTML = `<div class="layer-scene"><div class="layer-stack">${x.layers.map((l,i)=>`<div class="layer" style="top:${(x.layers.length-1-i)*76}px;left:${i*15}px;z-index:${i+1}"><div class="layer-label">axis ${x.depth_axis} = ${l.index}</div>${matrixHTML(l.values,scale,l.index,true)}</div>`).join('')}</div></div>`;
  } else $('visual').innerHTML = matrixHTML(x.values,scale);
  $('legend').innerHTML = `<span>${escapeHTML(fmt(scale.min))}</span><span class="gradient"></span><span>${escapeHTML(fmt(scale.max))}</span><span>· visible values</span>`;
  if (x.rows>16 || x.cols>16) $('pager').innerHTML = `${x.rows>16?`<button data-page="row_start" data-delta="-16" ${x.row_start===0?'disabled':''}>↑</button><span>rows ${x.row_start}–${Math.min(x.rows-1,x.row_start+15)}</span><button data-page="row_start" data-delta="16" ${x.row_start+16>=x.rows?'disabled':''}>↓</button>`:''}${x.cols>16?`<button data-page="col_start" data-delta="-16" ${x.col_start===0?'disabled':''}>←</button><span>cols ${x.col_start}–${Math.min(x.cols-1,x.col_start+15)}</span><button data-page="col_start" data-delta="16" ${x.col_start+16>=x.cols?'disabled':''}>→</button>`:''}`;
  $('notice').textContent = view==='stack' ? `Showing up to 3 neighboring layers along axis ${x.depth_axis}, with up to 6 × 6 cells per layer. Hover a layer to bring it forward. Move the axis slider to explore the volume.` : x.partial ? 'Showing a bounded 2D slice. Use the axis controls and page arrows to explore every value. Colors are scaled to the visible slice.' : 'Every value in this tensor is shown. Darker cells have larger values.';
}
async function refreshSlice(){pausePlayback();if(busy)return;busy=true;updateButtons();try{await inspectExpression(selected,false);}finally{busy=false;updateButtons();}}
function wait(ms,signal){return new Promise((resolve,reject)=>{if(signal.aborted)return reject(new DOMException('Cancelled','AbortError'));const timer=setTimeout(done,ms);function done(){signal.removeEventListener('abort',cancel);resolve();}function cancel(){clearTimeout(timer);reject(new DOMException('Cancelled','AbortError'));}signal.addEventListener('abort',cancel,{once:true});});}
async function speak(text,signal){
  const speed=Number($('speed').value);
  if(muted){$('narrationState').textContent='READING · MUTED';await wait(Math.max(1800,text.split(/\s+/).length*310)/speed,signal);return;}
  $('narrationState').textContent=$('engine').value==='kitten'?'PREPARING LOCAL VOICE':'NARRATING';
  if($('engine').value==='kitten'){
    const response=await request('/api/speech',{text,voice:$('voice').value},signal);
    const blob=await response.blob();if(signal.aborted)throw new DOMException('Cancelled','AbortError');
    const url=URL.createObjectURL(blob),audio=new Audio(url);audio.playbackRate=speed;
    await new Promise((resolve,reject)=>{
      const finish=error=>{audio.pause();audio.removeAttribute('src');URL.revokeObjectURL(url);signal.removeEventListener('abort',cancel);error?reject(error):resolve();};
      const cancel=()=>finish(new DOMException('Cancelled','AbortError'));
      signal.addEventListener('abort',cancel,{once:true});audio.onended=()=>finish();audio.onerror=()=>finish(Error('Audio could not be played. Try System voice.'));
      if(signal.aborted){cancel();return;}$('narrationState').textContent='NARRATING';audio.play().catch(error=>finish(Error(`Audio playback was blocked: ${error.message}. Press play again or choose System voice.`)));
    });
  }else{
    if(!('speechSynthesis' in window))throw Error('System speech is unavailable in this browser. Choose Kitten or mute narration.');
    const voices=speechSynthesis.getVoices().filter(v=>v.localService&&v.lang.startsWith('en'));
    if(!voices.length)throw Error('No local English system voice is available. Choose Kitten or mute narration.');
    await new Promise((resolve,reject)=>{
      const utterance=new SpeechSynthesisUtterance(text);utterance.voice=voices[0];utterance.rate=speed;
      const timer=setTimeout(()=>finish(Error('System voice did not finish. Choose Kitten or mute narration.')),Math.max(30000,text.length*180));
      const finish=error=>{clearTimeout(timer);signal.removeEventListener('abort',cancel);utterance.onend=null;utterance.onerror=null;if(error)speechSynthesis.cancel();error?reject(error):resolve();};
      const cancel=()=>finish(new DOMException('Cancelled','AbortError'));
      signal.addEventListener('abort',cancel,{once:true});utterance.onend=()=>finish();utterance.onerror=e=>finish(Error(`System voice: ${e.error}`));
      if(signal.aborted){cancel();return;}speechSynthesis.speak(utterance);
    });
  }
}
const player=new PlaybackController({
  ensureStarted:async()=>{if(!state||state.status!=='paused')await command('start',true);},
  snapshot:()=>state, step:()=>command('next',true), speak:narrateWithAnimation, wait,
  onState:playing=>{if(playing){animationAbort?.abort();animationAbort=null;}document.body.dataset.playing=String(playing);$('playLabel').textContent=playing?'Pause':'Play walkthrough';$('playIcon').textContent=playing?'Ⅱ':'▶';$('play').setAttribute('aria-label',playing?'Pause walkthrough':'Play narrated walkthrough');$('narrationState').textContent=playing?'THE WALKTHROUGH':'PAUSED · EXPLORE FREELY';updateButtons();},
  onInfo:text=>{$('narrationState').textContent=text;},onError:message
});
function pausePlayback(){animationAbort?.abort();animationAbort=null;player.pause();replayAbort?.abort();replayAbort=null;}
async function loadLesson(){
  if(!token)return;const source=$('editor').value;
  try{const response=await request('/api/lesson',{code:source});const data=await response.json();if(source!==$('editor').value)return;notes=data.notes;renderCode();if(!state||state.status==='stopped')setAnimation(notes[0]||null);$('noteCount').textContent=`${notes.length} narrated operations`;$('transcript').innerHTML=notes.map(n=>`<div class="transcript-note"><span>Line ${n.line}</span><div><p>${escapeHTML(n.text)}</p><small>${n.origin==='source'?'SOURCE NOTE':'BASIC DESCRIPTION'}</small></div></div>`).join('');}
  catch(error){notes=[];$('noteCount').textContent='Notes available after syntax is valid';$('transcript').textContent=error.message;}
}
function clearFormatUndo(){formatUndo=null;$('undoFormat').hidden=true;}
function saveEditedSource(){clearFormatUndo();localStorage.setItem('tensor-lens-source',$('editor').value);clearTimeout(lessonTimer);lessonTimer=setTimeout(loadLesson,450);}

async function formatSource(){
  if(busy)return;
  if(state&&state.status!=='stopped'){message('Choose Edit to stop the debug session before formatting.');return;}
  pausePlayback();busy=true;message();updateButtons();$('formatCode').textContent='Formatting…';
  const source=$('editor').value, points=[...breakpoints], cursor=$('editor').selectionStart;
  $('editor').readOnly=true;
  try{
    const data=await(await request('/api/format',{code:source,breakpoints:points})).json();
    if(data.changed){
      $('editor').value=data.code;breakpoints=new Set(data.breakpoints);saveEditedSource();
      formatUndo={source,points,cursor};$('undoFormat').hidden=false;
      $('editor').setSelectionRange(Math.min(cursor,data.code.length),Math.min(cursor,data.code.length));
      await loadLesson();renderCode();
    }
    $('documentState').textContent=data.changed?'Formatted with Black':'Already formatted';
    $('status').textContent=data.dropped?`Formatted · ${data.dropped} breakpoint(s) on non-statement lines removed`:'Python formatted · 88-column line width';
  }catch(error){message(error.message);}
  finally{busy=false;$('editor').readOnly=false;$('formatCode').textContent='Format';updateButtons();}
}
$('formatCode').onclick=formatSource;
$('undoFormat').onclick=()=>{
  if(busy||!formatUndo||state&&state.status!=='stopped')return;
  const previous=formatUndo;$('editor').value=previous.source;breakpoints=new Set(previous.points);
  $('editor').setSelectionRange(previous.cursor,previous.cursor);saveEditedSource();renderCode();loadLesson();$('status').textContent='Formatting undone';
};

$('play').onclick=()=>{replayAbort?.abort();replayAbort=null;if(!busy||player.playing){if(!player.playing)autoExplain=true;player.play();}};
$('replay').onclick=async()=>{pausePlayback();if(!animationNote)return;replayAbort=new AbortController();try{await speak(animationNote.text,replayAbort.signal);}catch(e){if(e.name!=='AbortError')message(e.message);}finally{$('narrationState').textContent='PAUSED · EXPLORE FREELY';}};
$('start').onclick=()=>command('start');$('stop').onclick=()=>{if(state&&state.status!=='stopped')command('stop');else{pausePlayback();editing=!editing;renderCode();updateButtons();}};$('step').onclick=()=>command('next');$('stepInto').onclick=()=>command('step');$('continue').onclick=()=>command('continue');
$('speed').onchange=pausePlayback;$('engine').onchange=()=>{pausePlayback();updateButtons();};$('voice').onchange=pausePlayback;
$('mute').onclick=()=>{pausePlayback();muted=!muted;$('mute').setAttribute('aria-pressed',String(muted));$('mute').setAttribute('aria-label',muted?'Unmute narration':'Mute narration');};
$('follow').onclick=async()=>{pausePlayback();follow=true;renderVariables();if(state?.focus&&!busy){busy=true;updateButtons();try{await inspectExpression(state.focus);}finally{busy=false;updateButtons();}}};
$('allVariables').onclick=()=>{$('variableDrawer').hidden=!$('variableDrawer').hidden;$('allVariables').setAttribute('aria-expanded',String(!$('variableDrawer').hidden));};
$('expandInspector').onclick=()=>{pausePlayback();const expanded=$('workspace').classList.toggle('expanded');$('expandInspector').setAttribute('aria-pressed',String(expanded));$('expandInspector').setAttribute('aria-label',expanded?'Reduce visualizer':'Expand visualizer');};
$('variables').onclick=e=>{const b=e.target.closest('[data-variable]');if(b)choose(b.dataset.variable);};
$('inspectForm').onsubmit=e=>{e.preventDefault();choose($('expression').value);};
$('gutter').onclick=e=>{const line=Number(e.target.dataset.line);if(!line)return;breakpoints.has(line)?breakpoints.delete(line):breakpoints.add(line);renderCode();};
$('gutter').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();e.target.click();}};
$('editor').oninput=()=>{saveEditedSource();renderCode();};$('editor').onscroll=()=>{$('gutter').style.transform=`translateY(-${$('editor').scrollTop}px)`;};
$('editor').onkeydown=e=>{if(e.key==='Tab'){e.preventDefault();e.target.setRangeText('    ',e.target.selectionStart,e.target.selectionEnd,'end');e.target.dispatchEvent(new Event('input'));}};
for(const event of ['click','keyup','select'])$('editor').addEventListener(event,updateCursor);

async function exploreVariable(name,line){
  if(busy)return;pausePlayback();
  const note=notes.find(n=>n.line<=line&&n.end_line>=line),assignment=note?.assignments?.includes(name);
  const exists=()=>state?.variables?.some(v=>v.name===name);
  // An assignment at/after the current location produces a fresh value. Older values inspect directly.
  const produce=assignment&&(!state||state.status==='stopped'||state.status==='paused'&&(state.line===null||line>=state.line)||!exists());
  if(!produce){if(exists())await choose(name);return;}
  if(state&&['finished','error'].includes(state.status)){message('This session has ended. Restart to execute this assignment again.');return;}
  if(!state||state.status==='stopped')await command('start');
  if(state?.status!=='paused')return;
  setPanel('explainer');setAnimation(note);
  $('status').textContent=`Running through line ${note.line} to reveal ${name}…`;
  const result=await command('run_to',true,{target_line:note.line});
  if(result?.reason==='target complete'){
    if(exists()){await choose(name);$('status').textContent=`${name} ready · executed through line ${note.line}`;}
    else message(`Line ${note.line} completed, but ${name} is not available in this scope.`);
  }else if(result?.reason==='breakpoint')message(`Stopped at your breakpoint before line ${result.line}. Click the variable again to continue.`);
  else if(result?.status==='finished')message(`Execution finished without reaching line ${note.line}. Its branch or function may not have run.`);
  else if(result?.status!=='error')message(result?.reason||'Execution stopped before the requested value was ready.');
}

$('codeView').onclick=e=>{const video=e.target.closest('[data-explain]');if(video){previewAnimation(notes.find(n=>n.line===Number(video.dataset.explain)));return;}if(window.getSelection().toString().trim())return;const name=e.target.dataset.name,line=Number(e.target.closest('[data-line]')?.dataset.line);if(name)exploreVariable(name,line);};
$('codeView').onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.dataset.name){e.preventDefault();e.stopPropagation();e.target.click();}};
$('codeView').onpointerover=e=>{clearTimeout(hoverTimer);const name=e.target.dataset.name;if(!name)return;const line=Number(e.target.closest('[data-line]')?.dataset.line),note=notes.find(n=>n.line===line),v=state?.variables?.find(v=>v.name===name),produce=note?.assignments?.includes(name)&&(!v||!state||state.status==='stopped'||state.status==='paused'&&line>=state.line);if(!v&&!produce)return;hoverTimer=setTimeout(()=>{$('tooltip').textContent=`${name}\n${v?.shape?`${shapeText(v.shape)} · ${v.dtype}`:v?.preview||'Not created yet'}\n${produce?`Click to run through line ${line} and reveal this value`:'Click to inspect this value'}`;$('tooltip').style.left=`${Math.max(8,Math.min(e.clientX+12,innerWidth-350))}px`;$('tooltip').style.top=`${Math.min(e.clientY+15,innerHeight-110)}px`;$('tooltip').hidden=false;},200);};
$('codeView').onpointerout=()=>{clearTimeout(hoverTimer);$('tooltip').hidden=true;};
$('example').onchange=()=>{pausePlayback();$('editor').value=EXAMPLES[$('example').value];$('editor').setSelectionRange(0,0);setFileName(`${$('example').value}.py`);renderArticle($('example').value);breakpoints.clear();saveEditedSource();renderCode();loadLesson();};
$('openFile').onclick=()=>$('fileInput').click();$('fileInput').onchange=async e=>{const file=e.target.files[0];if(file){if(file.size>100000){message('Choose a Python file smaller than 100 KB.');return;}pausePlayback();$('editor').value=await file.text();$('editor').setSelectionRange(0,0);setFileName(file.name);renderArticle('custom');breakpoints.clear();saveEditedSource();renderCode();loadLesson();}e.target.value='';};
function download(data,name,type){const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('saveSource').onclick=()=>download($('editor').value,fileName,'text/x-python');
$('download').onclick=()=>{if(inspection)download(JSON.stringify({expression:selected,...inspection},null,2),'forget-code-inspection.json','application/json');};
$('toggleTranscript').onclick=()=>{$('transcriptPanel').hidden=!$('transcriptPanel').hidden;$('toggleTranscript').setAttribute('aria-expanded',String(!$('transcriptPanel').hidden));};
$('matrixView').onclick=()=>{pausePlayback();view='matrix';renderInspection();};$('stackView').onclick=()=>{pausePlayback();view='stack';renderInspection();};
$('sliceControls').onchange=e=>{if(busy||!inspection)return;const el=e.target;options={row_axis:inspection.row_axis,col_axis:inspection.col_axis,fixed:[...inspection.fixed],row_start:inspection.row_start,col_start:inspection.col_start};if(el.dataset.axis){const key=el.dataset.axis,other=key==='row_axis'?'col_axis':'row_axis',v=Number(el.value);if(v===options[other])options[other]=options[key];options[key]=v;options.row_start=options.col_start=0;}else if(el.dataset.fixed!==undefined)options.fixed[Number(el.dataset.fixed)]=Number(el.value);refreshSlice();};
$('pager').onclick=e=>{const b=e.target.closest('[data-page]');if(b){options={...options,[b.dataset.page]:inspection[b.dataset.page]+Number(b.dataset.delta)};refreshSlice();}};
$('visual').onclick=e=>{const cell=e.target.closest('[data-row]');if(!cell||!inspection)return;pausePlayback();document.querySelectorAll('.cell.chosen').forEach(c=>c.classList.remove('chosen'));cell.classList.add('chosen');const r=Number(cell.dataset.row),c=Number(cell.dataset.col),x=inspection,idx=[...x.fixed];if(x.row_axis!==null)idx[x.row_axis]=x.row_start+r;if(x.col_axis!==null)idx[x.col_axis]=x.col_start+c;let data=x.values;if(cell.dataset.layer!==undefined){idx[x.depth_axis]=Number(cell.dataset.layer);data=x.layers.find(l=>l.index===Number(cell.dataset.layer)).values;}$('cellDetail').innerHTML=`<strong>${escapeHTML(selected)}[${idx.join(', ')}]</strong> = ${escapeHTML(String(data[r][c]))}`;};
$('helpButton').onclick=()=>{pausePlayback();$('help').showModal();};$('closeHelp').onclick=()=>$('help').close();
document.addEventListener('keydown',e=>{
  if(e.shiftKey&&e.altKey&&e.code==='KeyF'){e.preventDefault();formatSource();return;}
  if(e.key==='F10'||e.key==='F11'||e.key==='F8'){e.preventDefault();if(state?.status==='paused'&&!busy)command(e.key==='F10'?'next':e.key==='F11'?'step':'continue');}
  if(e.code==='Space'&&!e.target.closest('input,textarea,select,button,[role=button]')&&!$('help').open){e.preventDefault();if(!busy||player.playing){if(!player.playing)autoExplain=true;player.play();}}
  if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();const selection=window.getSelection(),inCode=selection?.anchorNode&&$('codeView').contains(selection.anchorNode);const text=inCode?selection.toString():$('expression').value;if(text.trim())choose(text.trim());}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pausePlayback();});
window.addEventListener('pagehide',pausePlayback);

const explainer=new TensorExplainer({title:$('animationTitle'),empty:$('animationEmpty'),stage:$('animationStage'),controls:$('animationControls'),svg:$('animationSvg'),phase:$('animationPhase'),caption:$('animationCaption'),formula:$('animationFormula'),scrub:$('animationScrub'),counter:$('animationCounter')});
function markExplainedLine(){document.querySelectorAll('#codeView .code-line').forEach(el=>el.classList.toggle('explaining',panelMode==='explainer'&&Number(el.dataset.line)===animationNote?.line));}
function setPanel(mode){panelMode=mode;$('livePanel').hidden=mode!=='visualizer';$('explainerPanel').hidden=mode!=='explainer';for(const name of ['visualizer','explainer'])$(name+'Tab').setAttribute('aria-selected',String(name===mode));markExplainedLine();}
function setAnimation(note){
  animationNote=note;markExplainedLine();const recipe=note?.animation?structuredClone(note.animation):null;
  if(recipe)for(const op of recipe.operations){op.shape=state?.variables?.find(v=>v.name===op.source)?.shape;}
  explainer.set(recipe);renderNarration(note);updateButtons();
  $('animationContext').textContent=note?`${state?.line&&state.line!==note.line?'Preview · ':''}Line ${note.line} · ${$('editor').value.split('\n')[note.line-1]?.trim()||''}`:'Choose a ▷ beside the code, or press Play walkthrough.';
  const print=recipe?.operations.find(o=>o.kind==='print');$('printOutput').hidden=!print;
  $('animationStage').classList.toggle('printing',!!print);
  if(print){
    const events=state?.output_events?.filter(e=>e.line>=note.line&&e.line<=note.end_line)||[];
    $('printText').textContent=events.length?events.map(e=>e.text).join('')||'(empty output)':(state&&state.status!=='stopped'&&(!state.line||state.line>note.line)?'No stdout captured for this line. It may not have run, or may write elsewhere.':'Run this line to see the actual printed text.');
    $('printOutputLabel').textContent=events.length?'CAPTURED OUTPUT':'NO CAPTURED OUTPUT';
    $('printArguments').textContent=`Arguments: ${print.arguments.join(', ')}`;
    $('runPrint').hidden=events.length>0;
  }
  const kinds=recipe?.operations.map(o=>o.kind)||[];
  $('animationProvenance').textContent=print?'Captured text comes from execution. Previewing does not evaluate arguments.':kinds.includes('import')?'Import model · shows names made available in your scope.':kinds.every(k=>k==='flow')?'Generic flow · no specialized explainer for this operation yet.':kinds.some(k=>k==='unsqueeze'||k==='repeat')?(recipe.operations[0]?.shape?'Runtime input shape · transformations derived from the literal arguments.':'Illustrative input shape · run preceding code for the actual dimensions.'):'Teaching diagram · may use simplified values. Visualizer shows the actual tensor.';
}
async function runPrintLine(){
  if(busy||!animationNote)return;const note=animationNote;pausePlayback();
  if(!state||state.status==='stopped')await command('start');
  if(state?.status!=='paused'||!state.line||note.line<state.line){message('Restart to execute an earlier print statement again.');return;}
  const result=await command('run_to',true,{target_line:note.line});setPanel('explainer');setAnimation(note);explainer.draw(1);
  if(result?.reason==='breakpoint')message('Stopped at your breakpoint. Continue to reach this print statement.');
}
$('runPrint').onclick=runPrintLine;

function syncExplainer(){if(state?.status==='paused')setAnimation(state.explanation);}
async function narrateWithAnimation(text,signal){
  const note=state?.explanation;
  if(note?.animation&&autoExplain)setPanel('explainer');
  setAnimation(note);
  await Promise.all([speak(text,signal),panelMode==='explainer'&&note?.animation?explainer.play(signal,Number($('speed').value)):Promise.resolve()]);
}
async function previewAnimation(note){
  pausePlayback();setPanel('explainer');setAnimation(note);if(!note?.animation)return;
  const controller=new AbortController();animationAbort=controller;
  try{await explainer.play(controller.signal,Number($('speed').value));}catch(e){if(e.name!=='AbortError')message(e.message);}finally{if(animationAbort===controller)animationAbort=null;}
}
$('visualizerTab').onclick=()=>{autoExplain=false;setPanel('visualizer');};
$('explainerTab').onclick=()=>setPanel('explainer');
for(const id of ['visualizerTab','explainerTab'])$(id).onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const next=$(id==='visualizerTab'?'explainerTab':'visualizerTab');next.click();next.focus();}};
$('animationPlay').onclick=()=>previewAnimation(animationNote);
$('animationScrub').oninput=e=>{pausePlayback();explainer.draw(Number(e.target.value)/100);};
$('readoutMode').onclick=()=>{const enabled=document.body.classList.toggle('readout');$('readoutMode').setAttribute('aria-pressed',String(enabled));$('readoutMode').textContent=enabled?'◉ Exit readout':'◉ Readout mode';if(enabled){if(editing&&!state){editing=false;renderCode();}autoExplain=true;setPanel('explainer');}};

async function init(){
  const saved=localStorage.getItem('tensor-lens-source');const legacy=Object.entries(LEGACY_EXAMPLES).find(([,source])=>source===saved);
  $('editor').value=legacy?EXAMPLES[legacy[0]]:saved||EXAMPLES.volume;$('editor').setSelectionRange(0,0);
  const match=Object.entries(EXAMPLES).find(([,source])=>source===$('editor').value);if(match){$('example').value=match[0];fileName=`${match[0]}.py`;}
  setFileName(fileName);renderArticle(match?.[0]||'custom');renderCode();updateButtons();
  try{const config=await(await fetch('/api/config')).json();token=config.token;$('pythonVersion').textContent=config.python;speechAvailable=!!config.speech?.available;if(!speechAvailable){$('engine').value='system';message(config.speech?.message||'Local voice is unavailable. Choose System voice or muted playback.');}updateButtons();await loadLesson();}
  catch(error){message('Could not connect to the local runtime. Restart the server and reload.');$('play').disabled=true;$('start').disabled=true;}
}
init();
