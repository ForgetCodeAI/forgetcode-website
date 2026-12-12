/* Small, bounded teaching scenes. These are diagrams, never evaluated Python. */
(function(root) {
  const names = {arange:'Build a sequence',reshape:'Give values a shape',view:'Give values a shape',transpose:'Exchange two axes',permute:'Reorder the axes',unsqueeze:'Add a dimension',matmul:'Rows meet columns',slice:'Select what stays',flow:'Follow the execution',repeat:'Repeat across dimensions',import:'Bring a module into scope',print:'See the printed output'};
  const sample = Array.from({length:12},(_,i)=>i);
  const grid = (values, cols, layers=1) => {
    const perLayer=Math.ceil(values.length/layers), rows=Math.ceil(perLayer/cols);
    const size=Math.min(34,(250/layers-12)/cols,190/rows);
    return values.map((v,i)=>{const layer=Math.floor(i/perLayer),k=i%perLayer;return {id:i,v,x:25+(k%cols)*size+layer*(250/layers),y:72+Math.floor(k/cols)*size+layer*28,size:size-4,color:layer%3};});
  };
  function sliceIndices(length,spec){
    if(!spec)return Array.from({length},(_,i)=>i);
    if(spec.type==='index'){if(!Number.isInteger(spec.index))return null;const i=spec.index<0?length+spec.index:spec.index;return i>=0&&i<length?[i]:[];}
    const [lo,hi,stride]=spec.bounds||[null,null,null];if([lo,hi,stride].some(n=>n!==null&&!Number.isInteger(n))||stride===0)return null;
    const step=stride??1,clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
    const bound=(v,fallback)=>v===null?fallback:clamp(v<0?v+length:v,step<0?-1:0,step<0?length-1:length);
    const start=bound(lo,step<0?length-1:0),end=bound(hi,step<0?-1:length),result=[];
    for(let i=start;step>0?i<end:i>end;i+=step)result.push(i);return result;
  }
  function buildFrames(recipe) {
    const ops=recipe?.operations||[];let values=sample,frames=[],shape=ops[0]?.shape||[3,4];
    let shapeIsRuntime=Array.isArray(ops[0]?.shape);
    const add=(title,caption,cells,formula)=>{const frame={title,caption,cells,formula};frames.push(frame);return frame;};
    const chips=(dims,highlight=-1)=>dims.map((n,i)=>({id:100+i,v:n,x:160-dims.length*23+i*46,y:62,size:36,height:36,color:i===highlight?1:0}));
    const elementCount=dims=>dims.reduce((n,d)=>n*d,1);
    for(const op of ops){
      if(op.kind==='import'){
        const bindings=op.bindings||[],items=bindings.slice(0,3),cells=[];
        items.forEach((binding,i)=>{cells.push({id:i*2,v:(op.module||binding.name).slice(0,18),x:10,y:70+i*53,size:125,height:36,color:0},{id:i*2+1,v:binding.local.slice(0,18),x:185,y:70+i*53,size:125,height:36,color:2});});
        const title=op.module?`from ${op.module} import …`:'Load the module, bind its name';
        const labels=[{text:'MODULE',x:12,y:42},{text:'YOUR SCOPE',x:185,y:42}];
        add('01 · Resolve the import','Python finds the module, loads it if necessary, and creates the requested name in this scope.',cells.map(c=>({...c,opacity:c.id%2?.2:1})),title).labels=labels;
        add('02 · Use its definitions','Access the imported module through its local name. Importing a module does not create a tensor.',cells,bindings.map(b=>`${b.name} → ${b.local}`).join(' · ')).labels=labels;
        continue;
      }
      if(op.kind==='print'){
        const cells=[{id:0,v:'arguments',x:12,y:90,size:112,height:45,color:0},{id:1,v:'stdout',x:192,y:90,size:112,height:45,color:2}];
        add('01 · Evaluate the arguments','Python evaluates the arguments, formats their text, and writes to the selected stream.',cells,'print → output');
        add('02 · Capture the actual text','The output below is captured from execution; previewing this diagram never calls print.',cells,'Actual output appears after execution');
        continue;
      }
      if(op.kind==='flow'){
        const from=(op.inputs||['Expression']).join(', '),to=(op.outputs||['Result']).join(', ');
        const cells=[{id:0,v:from.length>15?from.slice(0,13)+'…':from,x:12,y:100,size:112,height:48,color:0},{id:1,v:to.length>15?to.slice(0,13)+'…':to,x:192,y:100,size:112,height:48,color:1}];
        add('01 · Read the inputs',op.label,cells.map((c,i)=>({...c,opacity:i?.25:1})),`${from} → ${to}`);
        add('02 · Follow the result',op.label,cells,`${from} → ${to}`);
        continue;
      }
      if(op.kind==='slice'){
        const supplied=op.shape,valid=Array.isArray(supplied)&&supplied.length>0&&supplied.length<=3&&supplied.every(n=>Number.isInteger(n)&&n>0)&&supplied.reduce((p,n)=>p*n,1)<=48;
        const dims=valid?supplied:[3,4,4],specs=op.selectors||[],total=dims.reduce((p,n)=>p*n,1);
        const selections=dims.map((n,axis)=>sliceIndices(n,specs[axis]));
        if(specs.length>dims.length||selections.some(x=>x===null)){
          const flow=buildFrames({operations:[{kind:'flow',inputs:[op.source||'Source'],outputs:['Selection'],label:'The index is computed at runtime. Inspect the result to see the selected values.'}]});frames.push(...flow);continue;
        }
        const base=grid(Array.from({length:total},(_,i)=>i),dims.at(-1),dims.length===3?dims[0]:1);
        const keep=base.filter(c=>{let index=c.id;const coordinates=[];for(let axis=dims.length-1;axis>=0;axis--){coordinates[axis]=index%dims[axis];index=Math.floor(index/dims[axis]);}return coordinates.every((v,i)=>selections[i].includes(v));});
        // Selection order, including negative strides, follows the index lists.
        const offsets=[];function enumerate(axis,offset){if(axis===dims.length){offsets.push(offset);return;}for(const index of selections[axis])enumerate(axis+1,offset*dims[axis]+index);}enumerate(0,0);
        const target=dims.flatMap((n,i)=>specs[i]?.type==='index'?[]:[selections[i].length]);
        const selected=new Set(keep.map(c=>c.id)),formula=`(${dims.join(', ')}) [${op.label||':'}] → (${target.join(', ')||'scalar'})`;
        add('01 · Locate the selection','Numbers label element positions. The highlighted region is selected; the rest stays in the original tensor.',base,`${valid?'Source shape':'Example shape'} (${dims.join(', ')}) · positions, not values`);
        add('02 · Keep the matching positions','An integer index removes an axis. A colon keeps that axis and selects a range along it.',base.map(c=>({...c,opacity:selected.has(c.id)?1:.12})),formula);
        const output=grid(offsets,Math.max(1,target.at(-1)||1),target.length===3?Math.max(1,target[0]):1);const destinations=new Map(output.map(c=>[c.v,c]));
        add('03 · See the result shape',target.length?'Selected positions move into the result. Each remaining axis corresponds to a slice.':'All axes were indexed, so the result is a scalar.',base.map(c=>destinations.has(c.id)?{...destinations.get(c.id),id:c.id,v:c.id,color:c.color}:{...c,opacity:0}),formula);
        continue;
      }
      const a=op.args||[];
      if(op.kind==='arange'){
        let [start,end,step]=a.length===1?[0,a[0],1]:[a[0],a[1],a[2]??1];
        const count=Number.isFinite(start)&&Number.isFinite(end)&&Number.isFinite(step)&&step!==0?Math.max(0,Math.ceil((end-start)/step)):0;
        const exact=count>0&&count<=48;
        values=exact?Array.from({length:count},(_,i)=>Number((start+i*step).toPrecision(8))):sample;
        shape=[values.length];
        add('01 · A range has an order','Start at the first value. Each next value is one step away.',grid(values,Math.min(values.length,8)).map(c=>({...c,opacity:0})),exact?`start ${start}  ·  stop ${end} (excluded)  ·  step ${step}`:'Example: arange(12)');
        add('02 · Values appear in sequence','The stop value is excluded. This is a one-dimensional tensor; the line wraps here to fit.',grid(values,Math.min(values.length,8)),`shape (${values.length},)${exact?' · literal arguments':' · illustrative values'}`);
      } else if(op.kind==='reshape'||op.kind==='view'){
        const dims=Array.isArray(a[0])?a[0]:a;
        let valid=dims.length>=1&&dims.length<=3&&dims.every(x=>Number.isInteger(x)&&x>0)&&dims.reduce((p,n)=>p*n,1)===values.length;
        const target=valid?dims:[3,4];
        if(!valid)values=sample;
        if(!frames.length)add('01 · Keep the values', 'Follow each numbered tile. Reshaping preserves the element order.',grid(values,Math.min(values.length,8)),`(${values.length},) → (${target.join(', ')})${valid?'':' · example'}`);
        const layers=target.length===3?target[0]:1,cols=target.at(-1);
        add('02 · Change the coordinates','The same values fill the new shape, one row at a time. No elements are added or removed.',grid(values,cols,layers),`${values.length} elements = ${target.join(' × ')}`);
        add('03 · Read the dimensions',target.length===3?'Depth, rows, columns. Color separates the layers; tile numbers keep their identity.':'Each dimension tells you how many positions exist along that axis. The element count must stay equal.',grid(values,cols,layers),`shape (${target.join(', ')})${valid?'':' · illustrative example'}`);
        shape=target;
      } else if(op.kind==='transpose'||op.kind==='permute'){
        values=sample;
        add('01 · Start with two axes','A small 3 × 4 example: rows go down; columns go across.',grid(values,4),'example · (3, 4)');
        const cells=grid(values,3).map((c,i)=>({...c,x:35+Math.floor(i/4)*34,y:72+(i%4)*34,size:30}));
        add('02 · Axes trade places','In this two-axis example, entry [row, column] moves to [column, row]. Higher-dimensional permute follows the specified axis order.',cells,'example · (3, 4) → (4, 3)');
      } else if(op.kind==='unsqueeze'||op.kind==='repeat'){
        if(!Array.isArray(shape)||shape.length>6)shape=[3,4];
        const source=[...shape],prefix=shapeIsRuntime?'Runtime shape':'Example shape';
        if(op.kind==='unsqueeze'){
          const axis=Number.isInteger(a[0])?(a[0]<0?a[0]+source.length+1:a[0]):null;
          if(axis===null||axis<0||axis>source.length){frames.push(...buildFrames({operations:[{kind:'flow',inputs:[op.source||'Tensor'],outputs:['New axis'],label:'The axis is resolved at runtime.'}]}));continue;}
          const target=[...source];target.splice(axis,0,1);
          add('01 · Start with the tensor','Each box is a dimension; these numbers are sizes, not tensor values.',chips(source),`${prefix} (${source.join(', ')}) · ${elementCount(source)} elements`).labels=[{text:op.source||'input tensor',x:25,y:36}];
          add('02 · Insert a size-one axis','unsqueeze adds one dimension without copying or adding elements.',chips(target,axis),`unsqueeze(${a[0]}) → (${target.join(', ')})`).labels=[{text:`new axis ${axis}`,x:25,y:36},{text:`Still ${elementCount(target)} elements`,x:25,y:145}];
          shape=target;
        }else{
          const factors=Array.isArray(a[0])?a[0]:a;
          if(factors.length<source.length||factors.length>6||!factors.every(n=>Number.isInteger(n)&&n>=0)){frames.push(...buildFrames({operations:[{kind:'flow',inputs:[op.source||'Tensor'],outputs:['Repeated tensor'],label:'Repeat factors are resolved at runtime.'}]}));continue;}
          const padded=[...Array(factors.length-source.length).fill(1),...source],target=padded.map((n,i)=>n*factors[i]);
          if(!frames.length)add('01 · Start with the tensor','Repeat multiplies each dimension by its corresponding factor.',chips(padded),`${prefix} (${padded.join(', ')})`);
          const frame=add('03 · Repeat the contents','Each dimension is multiplied by its repeat factor. Unlike unsqueeze, repeat copies the data.',chips(target,factors.findIndex(n=>n!==1)),`(${padded.join(', ')}) × (${factors.join(', ')}) = (${target.join(', ')})`);
          frame.labels=[{text:`${elementCount(padded)} → ${elementCount(target)} elements`,x:25,y:36}];
          if(padded[0]===1&&factors[0]>1&&factors.slice(1).every(n=>n===1)){
            for(let i=0;i<Math.min(factors[0],3);i++)frame.cells.push({id:200+i,v:`batch ${i}`,x:25+i*90,y:135,size:80,height:42,color:i%3});
            frame.labels.push({text:`${factors[0]} copies · each (${padded.slice(1).join(', ')})`,x:25,y:200});
          }
          shape=target;
        }
      } else if(op.kind==='matmul'){
        values=[1,2,3,4,5,6];
        const left=grid(values,3).map(c=>({...c,x:25+(c.id%3)*27,y:75+Math.floor(c.id/3)*27,size:23,color:0}));
        const right=grid([1,2,3,4,5,6],2).map(c=>({...c,id:c.id+6,x:180+(c.id%2)*27,y:75+Math.floor(c.id/2)*27,size:23,color:1}));
        add('01 · Match the inner dimension','Each row on the left meets a column on the right. Their lengths must match.',[...left,...right],'example · (2 × 3) @ (3 × 2) → (2 × 2)');
        add('02 · Multiply pairs, then add','The first output cell is the dot product of row zero and column zero.',[...left.map(c=>({...c,opacity:c.id<3?1:.2})),...right.map(c=>({...c,opacity:(c.id-6)%2===0?1:.2}))],'1 × 1 + 2 × 3 + 3 × 5 = 22');
        add('03 · Repeat for every output cell','Each pair produces one number. The result keeps the outer dimensions.',grid([22,28,49,64],2),'example · output shape (2, 2)');
      }
    }
    return frames.slice(0,15);
  }
  class TensorExplainer {
    constructor(elements){this.el=elements;this.frames=[];this.recipe=null;this.progress=0;}
    set(recipe){this.recipe=recipe;this.frames=buildFrames(recipe);this.el.title.textContent=recipe?.operations.map(o=>names[o.kind]).join(' → ')||'See what the operation means.';this.el.empty.hidden=!!this.frames.length;this.el.stage.hidden=!this.frames.length;this.el.controls.hidden=!this.frames.length;this.draw(0);}
    draw(progress){
      this.progress=progress;if(!this.frames.length)return;
      const p=progress*(this.frames.length-1),i=Math.min(Math.floor(p),this.frames.length-1),a=this.frames[i],b=this.frames[Math.min(i+1,this.frames.length-1)],t=p-i,e=t*t*(3-2*t);
      const previous=new Map(a.cells.map(c=>[c.id,c]));
      const svg=this.el.svg;svg.replaceChildren();
      const ns='http://www.w3.org/2000/svg',make=(tag,attrs)=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;};
      for(const cell of b.cells){const old=previous.get(cell.id)||{...cell,opacity:0};const mix=k=>old[k]+(cell[k]-old[k])*e;const g=make('g',{transform:`translate(${mix('x')},${mix('y')})`,opacity:old.opacity===0&&cell.opacity!==0?Math.max(0,Math.min(1,(t-cell.id/b.cells.length*.7)/.3)):(old.opacity??1)+((cell.opacity??1)-(old.opacity??1))*e});const colors=['#337ab7','#aa6b16','#3c8544'];const rect=make('rect',{width:mix('size'),height:(old.height??old.size)+((cell.height??cell.size)-(old.height??old.size))*e,rx:4,fill:colors[cell.color||0],'fill-opacity':'.15',stroke:colors[cell.color||0],'stroke-width':1});const label=make('text',{x:mix('size')/2,y:((old.height??old.size)+((cell.height??cell.size)-(old.height??old.size))*e)/2+4,'text-anchor':'middle',fill:colors[cell.color||0],'font-size':Math.max(8,Math.min(12,mix('size')*.4))});label.textContent=cell.v;g.append(rect,label);svg.append(g);}
      const arrow=make('path',{d:'M 42 242 H 275 M 265 236 L 275 242 L 265 248',fill:'none',stroke:'#778d9c','stroke-width':1.5});svg.append(arrow);
      const dot=make('circle',{cx:42+233*progress,cy:242,r:4,fill:'#337ab7'});svg.append(dot);
      const current=t>.5?b:a;
      if(current.labels)for(const item of current.labels){const label=make('text',{x:item.x,y:item.y,fill:'#66717b','font-size':10});label.textContent=item.text;svg.append(label);}
      if(current.formula.startsWith('shape (')&&current.cells.some(c=>c.color>0)){for(const color of [...new Set(current.cells.map(c=>c.color))]){const cells=current.cells.filter(c=>c.color===color);const label=make('text',{x:Math.min(...cells.map(c=>c.x)),y:Math.min(...cells.map(c=>c.y))-12,fill:['#337ab7','#aa6b16','#3c8544'][color],'font-size':9});label.textContent=`layer ${color}`;svg.append(label);}}
      this.el.phase.textContent=current.title;this.el.caption.textContent=current.caption;this.el.formula.textContent=current.formula;this.el.scrub.value=Math.round(progress*100);this.el.counter.textContent=`${Math.min(this.frames.length,Math.floor(p)+1)} / ${this.frames.length}`;
    }
    async play(signal,speed=1){
      if(!this.frames.length)return;
      const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
      const duration=(reduced?1200:Math.max(4200,this.frames.length*2100))/speed;
      await new Promise((resolve,reject)=>{let frame,start;const cancel=()=>{cancelAnimationFrame(frame);signal.removeEventListener('abort',cancel);reject(new DOMException('Cancelled','AbortError'));};signal.addEventListener('abort',cancel,{once:true});if(signal.aborted)return cancel();const tick=time=>{start??=time;const p=Math.min(1,(time-start)/duration);this.draw(reduced?Math.round(p*(this.frames.length-1))/(this.frames.length-1):p);if(p<1)frame=requestAnimationFrame(tick);else{signal.removeEventListener('abort',cancel);resolve();}};frame=requestAnimationFrame(tick);});
    }
  }
  root.TensorExplainer=TensorExplainer;
  if(typeof module!=='undefined')module.exports={buildFrames,sliceIndices};
})(typeof window!=='undefined'?window:globalThis);
