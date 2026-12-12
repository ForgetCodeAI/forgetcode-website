/* Runtime evidence → coordinate layouts → reversible, deterministic animation.
   No generated code, model calls, Python execution, or value-based matching. */
(function (root) {
  'use strict';
  const WIDTH = 520, HEIGHT = 330;
  const key = coord => coord.join(',');
  const clamp = x => Math.max(0, Math.min(1, x));
  const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  const esc = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const shapeLabel = s => s.length ? s.join(' × ') : 'scalar';
  const coordinateLabel = c => '[' + c.join(', ') + ']';
  const displayValue = v => typeof v === 'number' && !Number.isInteger(v) ? String(Number(v.toPrecision(4))) : String(v);
  const palette = ['#337ab7', '#48978c', '#ab7d3a', '#8663a7', '#b66278', '#638b47'];

  function layout(shape, coords) {
    // Preserve axes within each plane. Long axes are split into labeled blocks;
    // sampled gaps are compressed, with the exact coordinates always retained.
    const groups = new Map();
    coords.forEach((coord, ordinal) => {
      const rank = shape.length, prefix = rank > 2 ? coord.slice(0, -2) : [];
      const row = rank > 1 ? coord.at(-2) : Math.floor(ordinal / 8);
      const col = rank ? coord.at(-1) : 0;
      const groupKey = rank > 1 ? key([...prefix, Math.floor(row / 6), Math.floor(col / 8)]) : '';
      if (!groups.has(groupKey)) groups.set(groupKey, {prefix, entries: [], rows: new Set(), cols: new Set()});
      const group = groups.get(groupKey);
      const localCol = rank === 1 ? ordinal % 8 : col;
      group.entries.push({coord, row, col: localCol}); group.rows.add(row); group.cols.add(localCol);
    });
    const blocks = [...groups.values()];
    if (!blocks.length) return {points: {}, panels: [], labels: [], size: 40};
    blocks.forEach(b => { b.rows = [...b.rows].sort((a,b)=>a-b); b.cols = [...b.cols].sort((a,b)=>a-b); });
    const across = blocks.length <= 3 ? blocks.length : Math.ceil(Math.sqrt(blocks.length));
    const maxCols = Math.max(...blocks.map(b=>b.cols.length)), maxRows = Math.max(...blocks.map(b=>b.rows.length));
    const blockW = maxCols + 1.4, blockH = maxRows + 1.9;
    const rawW = across * blockW, rawH = Math.ceil(blocks.length/across) * blockH;
    const size = Math.min(46, (WIDTH - 54) / rawW, (HEIGHT - 42) / rawH);
    const left = (WIDTH - rawW * size)/2 + size*.65;
    const top = (HEIGHT - rawH * size)/2 + size*1.15;
    const points = {}, panels = [], labels = [];
    blocks.forEach((block, i) => {
      const x = left + (i % across) * blockW * size, y = top + Math.floor(i/across) * blockH * size;
      panels.push({x:x-5, y:y-5, width:block.cols.length*size+6, height:block.rows.length*size+6,
        label:block.prefix.length===1?`layer ${block.prefix[0]}`:block.prefix.length?`slice ${coordinateLabel(block.prefix)}`:''});
      block.entries.forEach(({coord,row,col})=>{points[key(coord)]={x:x+block.cols.indexOf(col)*size,y:y+block.rows.indexOf(row)*size,w:size-4};});
      if (shape.length > 1) {
        block.cols.forEach((n,j)=>labels.push({x:x+j*size+(size-4)/2,y:y-11,text:String(n),anchor:'middle'}));
        block.rows.forEach((n,j)=>labels.push({x:x-10,y:y+j*size+(size-4)/2+3,text:String(n),anchor:'end'}));
      }
    });
    return {points, panels, labels, size};
  }

  function prepare(motion) {
    const source = layout(motion.input_shape, motion.cells.map(c=>c.source));
    const target = layout(motion.output_shape, motion.cells.filter(c=>c.target!==null).map(c=>c.target));
    const strip = layout([motion.cells.length], motion.cells.map((_,i)=>[i]));
    return {source, target, strip};
  }

  function interpolate(a,b,t,bend=0) {
    t=smooth(t); return {x:a.x+(b.x-a.x)*t+Math.sin(Math.PI*t)*bend,
      y:a.y+(b.y-a.y)*t-Math.sin(Math.PI*t)*Math.abs(bend)*.65,w:a.w+(b.w-a.w)*t};
  }

  function frame(motion, scene, progress) {
    const p=clamp(progress);
    return motion.cells.map((cell,i)=>{
      const start=scene.source.points[key(cell.source)];
      if(cell.target===null) return {...start, id:cell.id, opacity:1-.94*smooth((p-.14)/.3), selected:false};
      const end=scene.target.points[key(cell.target)];
      let point;
      if(motion.kind==='reshape') {
        const middle=scene.strip.points[String(i)];
        point=p<.5?interpolate(start,middle,(p-.12)/.32,(i%3-1)*9):interpolate(middle,end,(p-.55)/.37,(i%3-1)*12);
      } else point=interpolate(start,end,(p-(motion.kind==='slice'?.32:.15))/(motion.kind==='slice'?.6:.77),(i%3-1)*16);
      return {...point,id:cell.id,opacity:1,selected:true};
    });
  }

  function phase(motion,p) {
    if(p===0) return 'Start with the recorded input.';
    if(motion.kind==='reshape') return p<.48?'Unfold in logical element order.':p<.93?'Regroup the same elements into the new shape.':'Same values, new coordinates.';
    if(motion.kind==='slice') return p<.32?'Highlight the selected indices.':p<.93?'Selected cells move into the result; other cells remain in the original tensor.':'The result contains exactly the selected cells.';
    return p<.3?'Follow each cell and its original row color.':p<.93?'Exchange the axes; each cell keeps its value.':'Each value is now at its transposed coordinate.';
  }

  class MotionPlayer {
    constructor(element, motion, {autoplay=true, duration=5200, captionAt=null, onFinish=null, onManualPause=null}={}) {
      this.duration=duration;this.captionAt=captionAt;this.onFinish=onFinish;this.onManualPause=onManualPause;
      this.element=element;this.motion=motion;this.scene=prepare(motion);this.progress=0;this.playing=false;this.raf=null;this.disposed=false;this.selected=null;
      const title={reshape:'Reshape',slice:'Slicing',transpose:'Transpose'}[motion.kind];
      element.innerHTML=`<div class="motion-title"><span>${esc(title)} · follow the values</span><span class="motion-shapes">${esc(shapeLabel(motion.input_shape))} <b>→</b> ${esc(shapeLabel(motion.output_shape))}</span></div>
        <div class="motion-stage"><svg viewBox="0 0 ${WIDTH} ${HEIGHT}" role="group" aria-label="Animated ${esc(title.toLowerCase())} of recorded tensor values"></svg><div class="motion-phase" aria-live="polite"></div></div>
        <div class="motion-controls"><button type="button" data-control="play" aria-label="Play transformation">▶ Play</button><button type="button" data-control="replay" aria-label="Replay transformation">↺</button><input type="range" min="0" max="1000" value="0" step="1" aria-label="Transformation progress"><select aria-label="Animation speed"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option></select><span class="motion-percent">0%</span></div>
        <div class="motion-cell-detail">Select a tile to follow its exact coordinates.</div>
        <p class="motion-explanation">${esc(motion.explanation)}</p>
        <p class="motion-evidence-note">${motion.shared_storage?'Shared storage: this animates logical coordinates, not a physical memory copy.':'Recorded values and coordinates; the animation does not execute Python.'} ${motion.partial_input||motion.partial_output?`Bounded sample: ${motion.cells.length} / ${motion.input_count} input cells; ${motion.cells.filter(c=>c.target!==null).length} / ${motion.output_count} output cells. Gaps are omitted.`:'All elements shown.'} ${esc(motion.notice||'')}</p>`;
      this.svg=element.querySelector('svg');this.slider=element.querySelector('input');this.button=element.querySelector('[data-control=play]');this.phaseEl=element.querySelector('.motion-phase');this.detail=element.querySelector('.motion-cell-detail');
      this.drawScaffold();
      this.slider.oninput=()=>{this.pause();this.progress=Number(this.slider.value)/1000;this.draw();};
      this.button.onclick=()=>this.playing?this.pause():this.play();
      element.querySelector('[data-control=replay]').onclick=()=>{this.pause();this.progress=0;this.draw();this.play();};
      this.svg.addEventListener('click',e=>{const tile=e.target.closest('[data-cell]');if(tile)this.select(tile.dataset.cell);});
      this.svg.addEventListener('keydown',e=>{const tile=e.target.closest('[data-cell]');if(tile&&['Enter',' '].includes(e.key)){e.preventDefault();this.select(tile.dataset.cell);}});
      this.draw();
      if(autoplay&&!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches&&!root.document.hidden)this.play();
    }
    svgNode(tag,attrs={},text) {const el=document.createElementNS('http://www.w3.org/2000/svg',tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));if(text!==undefined)el.textContent=text;return el;}
    drawScaffold() {
      const group=(scene,cls)=>{const g=this.svgNode('g',{class:cls});scene.panels.forEach(p=>{g.append(this.svgNode('rect',{x:p.x,y:p.y,width:p.width,height:p.height,rx:5,class:'motion-plane'}));if(p.label)g.append(this.svgNode('text',{x:p.x,y:p.y-22,class:'motion-axis-label'},p.label));});scene.labels.forEach(l=>g.append(this.svgNode('text',{x:l.x,y:l.y,'text-anchor':l.anchor,class:'motion-axis-label'},l.text)));return g;};
      this.sourceGrid=group(this.scene.source,'motion-source-grid');this.targetGrid=group(this.scene.target,'motion-target-grid');this.svg.append(this.sourceGrid,this.targetGrid);
      this.path=this.svgNode('path',{class:'motion-selected-path',fill:'none'});this.svg.append(this.path);
      this.tiles=this.motion.cells.map((cell,i)=>{
        const row=cell.source.length>1?cell.source.at(-2):Math.floor(i/4),color=palette[((row+(cell.source[0]||0)* (cell.source.length>2?2:0))%palette.length+palette.length)%palette.length];
        const tile=this.svgNode('g',{'data-cell':cell.id,role:'button',tabindex:0,'aria-label':`${String(cell.value)}: ${coordinateLabel(cell.source)} ${cell.target!==null?'to '+coordinateLabel(cell.target):'not selected'}`,class:'motion-tile'});
        const rect=this.svgNode('rect',{rx:5,fill:color,'fill-opacity':.12,stroke:color,'stroke-width':1.3});
        const text=this.svgNode('text',{'text-anchor':'middle','dominant-baseline':'central',fill:color},displayValue(cell.value));
        const title=this.svgNode('title',{},`${String(cell.value)} · ${coordinateLabel(cell.source)} → ${cell.target!==null?coordinateLabel(cell.target):'not selected'}`);
        tile.append(rect,text,title);this.svg.append(tile);return {tile,rect,text,cell,color};
      });
    }
    select(id) {this.pause();this.selected=id;const c=this.motion.cells.find(c=>c.id===id);this.detail.textContent=`${coordinateLabel(c.source)} → ${c.target!==null?coordinateLabel(c.target):'not selected (still in input)'} = ${String(c.value)}`;this.draw();}
    draw() {
      if(this.disposed)return;
      const p=this.progress,positions=frame(this.motion,this.scene,p);
      this.sourceGrid.setAttribute('opacity',String(1-smooth(p/.45)));
      this.targetGrid.setAttribute('opacity',String(smooth((p-.65)/.3)));
      this.tiles.forEach(({tile,rect,text,cell},i)=>{const at=positions[i],focused=this.selected===cell.id;
        tile.setAttribute('transform',`translate(${at.x.toFixed(3)} ${at.y.toFixed(3)})`);
        tile.setAttribute('opacity',String(at.opacity*(this.selected&&!focused?0.4:1)));
        rect.setAttribute('width',String(at.w));rect.setAttribute('height',String(at.w));rect.setAttribute('stroke-width',focused?'3':'1.3');
        rect.setAttribute('fill-opacity',focused?'.28':this.motion.kind==='slice'&&at.selected&&p>.08?'.23':'.12');
        text.setAttribute('x',String(at.w/2));text.setAttribute('y',String(at.w/2));
        text.setAttribute('font-size',String(Math.max(6,Math.min(13,at.w*.35,at.w/(Math.max(2,displayValue(cell.value).length)*.62)))));
      });
      const chosen=this.motion.cells.find(c=>c.id===this.selected);
      if(chosen?.target!==null&&chosen){const a=this.scene.source.points[key(chosen.source)],b=this.scene.target.points[key(chosen.target)];this.path.setAttribute('d',`M ${a.x+a.w/2} ${a.y+a.w/2} Q ${WIDTH/2} 20 ${b.x+b.w/2} ${b.y+b.w/2}`);}else this.path.setAttribute('d','');
      const caption=this.captionAt?this.captionAt(p):phase(this.motion,p);if(this.phaseEl.textContent!==caption)this.phaseEl.textContent=caption;
      this.slider.value=String(Math.round(p*1000));this.element.querySelector('.motion-percent').textContent=`${Math.round(p*100)}%`;
    }
    play() {
      if(this.disposed||this.playing)return;if(this.progress>=1)this.progress=0;
      this.playing=true;this.button.textContent='Ⅱ Pause';this.button.setAttribute('aria-label','Pause transformation');let last=null;
      const tick=now=>{if(!this.playing||this.disposed)return;if(last!==null)this.progress=clamp(this.progress+(now-last)/this.duration*Number(this.element.querySelector('select').value));last=now;this.draw();if(this.progress>=1){this.pause(true);this.onFinish?.();}else this.raf=root.requestAnimationFrame(tick);};
      this.raf=root.requestAnimationFrame(tick);
    }
    pause(internal=false){if(!internal)this.onManualPause?.();this.playing=false;if(this.raf!==null)root.cancelAnimationFrame(this.raf);this.raf=null;if(this.button){this.button.textContent=this.progress>=1?'▶ Replay':'▶ Play';this.button.setAttribute('aria-label','Play transformation');}}
    destroy(){this.pause(true);this.disposed=true;}
  }
  const api={layout,prepare,frame,phase,MotionPlayer};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TensorMotion=api;
})(typeof window!=='undefined'?window:globalThis);
