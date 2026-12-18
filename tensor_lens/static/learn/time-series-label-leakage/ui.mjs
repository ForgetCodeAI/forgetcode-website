import {auditSplit,presets} from './audit.mjs';

const by = id => document.getElementById(id);
const SVG = 'http://www.w3.org/2000/svg';
function draw(result) {
  const svg = by('chart');
  svg.replaceChildren();
  const rows = [...result.leaks.slice(-3), ...result.candidates.filter(row=>row.labelKnown && row.keptByGap).slice(-3)]
    .sort((a,b)=>a.predictedAt-b.predictedAt);
  svg.hidden = !rows.length;
  by('legend').hidden = !rows.length;
  if (!rows.length) return;
  const low = Math.min(result.fitAt-3600000,...rows.map(r=>r.predictedAt));
  const high = Math.max(result.fitAt+3600000,...rows.map(r=>r.labelReadyAt));
  const x = t => 40+(t-low)*280/(high-low);
  const child = (tag, attrs, label) => {
    const el = document.createElementNS(SVG,tag);
    for (const [key,v] of Object.entries(attrs)) el.setAttribute(key,v);
    if (label) el.textContent=label;
    svg.append(el);
  };
  const height=41+rows.length*24;
  svg.setAttribute('viewBox','0 0 360 '+height);
  const cutoff=x(result.fitAt);
  child('line',{x1:cutoff,y1:24,x2:cutoff,y2:height-6,'class':'axis'});
  child('text',{x:Math.max(38,Math.min(cutoff,310)),y:16,'text-anchor':'middle'},'Fit cutoff');
  rows.forEach((r,i)=>{
    const y=36+i*24, a=x(r.predictedAt), b=x(r.labelReadyAt), color=r.labelKnown?'#9cebd2':'#ffbf9c';
    child('line',{x1:a,y1:y,x2:b,y2:y,stroke:color,'stroke-width':3});
    child('circle',{cx:a,cy:y,r:3,fill:color});
    child('circle',{cx:b,cy:y,r:5,fill:color});
  });
}
function render() {
  try {
    const rawGap = by('gap').value.trim();
    const r=auditSplit(by('csv').value,by('fit').value.trim(),rawGap===''?NaN:Number(rawGap));
    by('error').hidden=true;
    by('report').hidden=false;
    const kept=r.candidates.filter(x=>x.keptByGap).length;
    const n=r.leaks.length;
    by('verdict').textContent=n ? n+' kept '+(n===1?'row has':'rows have')+' a label unavailable at fit time'
      : kept ? 'No unavailable labels among the '+kept+' kept rows' : 'No training rows kept by this gap';
    by('verdict').className=n?'late':kept?'safe':'';
    by('count').textContent='Row gap keeps '+kept+' of '+r.candidates.length+' candidates. Checking label availability keeps '+r.allowed.length+
      ' of '+r.candidates.length+'. '+r.future.length+' rows are at or after the fit cutoff and are not training candidates.';
    const body=by('body');
    body.replaceChildren();
    for (const row of r.candidates.slice(-120)) {
      const tr=document.createElement('tr');
      for (const val of [row.id,row.prediction.replace('T',' ').replace('Z',''),row.ready.replace('T',' ').replace('Z',''),
        row.keptByGap ? row.labelKnown?'Kept · ready':'Kept · too late':'Excluded by gap']) {
        const td=document.createElement('td');
        td.textContent=val;
        tr.append(td);
      }
      if (row.keptByGap && !row.labelKnown) tr.lastChild.className='late';
      body.append(tr);
    }
    if (r.candidates.length>120) by('count').textContent+=' Table shows the last 120 candidates; counts cover all.';
    draw(r);
  } catch(error) {
    by('report').hidden=true;
    by('error').textContent=error.message;
    by('error').hidden=false;
  }
}
function select(key) {
  const p=presets[key];
  by('fit').value=p.fit;
  by('gap').value=p.gap;
  by('csv').value=p.text;
  render();
}
by('panel').addEventListener('click',()=>select('panel'));
by('single').addEventListener('click',()=>select('single'));
by('split').addEventListener('submit',e=>{e.preventDefault();render();});
select('panel');
