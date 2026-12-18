const decimal=/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
export function auditLoss(text) {
  if(typeof text!=='string'||text.length>6000)throw Error('Enter up to 100 short CSV rows.');
  const lines=text.trim().split(/\r?\n/).filter(l=>l.trim());
  if(lines.length===0||lines.length>100)throw Error('Enter 1 to 100 rows.');
  const rows=lines.map((line,i)=>{
    const fields=line.split(',').map(f=>f.trim());
    const [count,meanA,meanB]=fields.map(Number);
    if(fields.length!==3||!/^\d+$/.test(fields[0])||!Number.isSafeInteger(count)||count<0)
      throw Error('Row '+(i+1)+': enter a valid target count followed by two losses.');
    if(count===0&&fields[1]==='-'&&fields[2]==='-')return null;
    if(count===0||!decimal.test(fields[1])||!decimal.test(fields[2])||
       !Number.isFinite(meanA)||!Number.isFinite(meanB))
      throw Error('Row '+(i+1)+': use two finite, nonnegative losses, or 0, -, - for a fully ignored batch.');
    return {count,meanA,meanB};
  }).filter(Boolean);
  const targets=rows.reduce((n,r)=>n+r.count,0);
  if(targets===0)throw Error('No valid targets. Average loss is undefined.');
  if(!Number.isSafeInteger(targets))throw Error('Total target count is too large.');
  const summaries=['meanA','meanB'].map(key=>{
    const mean=rows.reduce((n,r)=>n+r[key]/rows.length,0);
    const perTarget=rows.reduce((n,r)=>n+r[key]*(r.count/targets),0);
    if(!Number.isFinite(mean)||!Number.isFinite(perTarget))throw Error('Use smaller loss values.');
    return {mean,perTarget};
  });
  return {rows,targets,summaries,ignored:lines.length-rows.length};
}

export const exampleLosses=Object.freeze([
  Object.freeze([.2,.2,.2,.2,.2,.2,.2,.2,.9,.9]),
  Object.freeze([.4,.4,.4,.4,.4,.4,.4,.4,.3,.3]),
]);

export function rebatchExample(split){
  if(split!==5&&split!==8)throw Error('Choose the 5 + 5 or 8 + 2 split.');
  const rows=[[0,split],[split,10]].map(([start,end])=>{
    const count=end-start;
    return [count,...exampleLosses.map(losses=>
      losses.slice(start,end).reduce((sum,loss)=>sum+loss,0)/count)].join(',');
  });
  return auditLoss(rows.join('\n'));
}
