/* Authored presentation cues; every displayed number comes from a captured event. */
(function(root){
  const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const number=v=>typeof v==='number'?Number(v.toFixed(4)).toString():String(v);
  function table(snapshot,visual){
    const values=snapshot?.values||[];
    if(!values.length)return '<p class="scene-unavailable">This event has metadata but no readable values.</p>';
    return `<div class="teaching-matrix"><table aria-label="Executed ${esc(visual.label||'tensor')} values"><thead><tr><th></th>${values[0].map((_,j)=>`<th>${esc(visual.columnPrefix||'column')} ${j}</th>`).join('')}</tr></thead><tbody>${values.map((row,i)=>`<tr><th>${esc(visual.rowPrefix||'row')} ${i}</th>${row.map((v,j)=>`<td data-row="${i}" data-col="${j}" class="${i===j?'matched':''}">${esc(number(v))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function render(event,step){
    const v=step.visual,output=event.outputs?.[0],input=event.inputs?.[0];
    const shape=output?.shape?.length?output.shape.join(' × '):'scalar';
    const result=output?.values?.flat()?.[0];let body='';
    if(v.kind==='scalar')body=`<div class="scalar-result"><span>${esc(v.label||'Result')}</span><strong>${result===undefined?'Unavailable':esc(number(result))}</strong><small>Actual Python result</small></div>`;
    else if(v.kind==='loss')body=`<div class="scene-label">INPUT · LOG PROBABILITIES</div>${table(input,v)}<div class="loss-reduction">matched entries <span>→ −mean →</span><strong>${result===undefined?'Unavailable':esc(number(result))}</strong></div>`;
    else body=(v.kind==='projection'?`<div class="projection-shapes">${(event.inputs||[]).map(s=>`<span>${s.shape.join(' × ')}</span>`).join('<b> @ </b>')}<b> → </b><span>${shape}</span></div>`:'')+table(output,v);
    return `<div class="teaching-scene" data-highlight="${esc(v.highlight|| (v.kind==='loss'?'diagonal':'none'))}"><div class="scene-meta"><span>${esc(v.label||'Recorded tensor')}</span><span>${shape}</span></div><div class="teaching-stage">${body}</div><p class="lesson-caption">${esc(step.caption)}</p></div>`;
  }
  function update(element,progress,step){
    const cells=element.querySelectorAll('.teaching-matrix td'),rows=Math.max(1,...[...cells].map(c=>Number(c.dataset.row)+1));
    const active=Math.min(rows-1,Math.floor(progress*rows));
    cells.forEach(cell=>{const row=Number(cell.dataset.row),col=Number(cell.dataset.col),highlight=step.visual.highlight||(step.visual.kind==='loss'?'diagonal':'none');cell.classList.toggle('emphasized',highlight==='diagonal'?row===col:highlight==='row'?row===active:false);cell.classList.toggle('quiet',highlight==='row'&&row!==active);});
  }
  const api={render,update};if(typeof module!=='undefined')module.exports=api;else root.TeachingScenes=api;
})(typeof window==='undefined'?globalThis:window);
