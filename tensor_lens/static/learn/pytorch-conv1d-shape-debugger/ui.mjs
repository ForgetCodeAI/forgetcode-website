import {cases,inspectConv1d,squareExample} from './axes.mjs';
const by=id=>document.getElementById(id);
const form=by('check');
const buttons=[...form.querySelectorAll('[data-case]')];
const axes=['Batch','Channels','Length'];
function draw(target,shape,match) {
  target.replaceChildren(...shape.map((value,i)=>{
    const element=document.createElement('div');
    const label=document.createElement('span'),number=document.createElement('b');
    element.className=i===1?'dim '+(match?'good':'alert'):'dim';
    label.textContent=axes[i];number.textContent=String(value);
    element.append(label,number);
    return element;
  }));
}
function render(caseId) {
  const note=by('square-note');
  note.hidden=caseId!=='square';
  if(!note.hidden){
    const e=squareExample();
    note.textContent='Both orientations produce shape [1, 1, 2]. But a filter with weights [1, 10] on the first channel reads ['+e.firstRow.join(', ')+'] before the swap and ['+e.firstColumn.join(', ')+'] after it. The values change from ['+e.unchanged.join(', ')+'] to ['+e.transposed.join(', ')+']. Shape alone can’t tell you which values are right.';
  }
  const values={};
  for (const [key,value] of new FormData(form)) values[key]=['shape','layout'].includes(key)?value:Number(value||NaN);
  try {
    const result=inspectConv1d(values);
    const {raw,prepared,expected,rawRead,channels,channelsMatch,transpose,output,tooShort,rawMatches}=result;
    draw(by('before'),raw,rawMatches);draw(by('after'),prepared,channelsMatch);
    by('step').textContent=(transpose?'Because the input is batch, length, channels, swap axes 1 and 2 with x.transpose(1, 2). ':'Your input is already batch, channels, length. Leave the axes in place. ')+'The layer reads '+rawRead+' channels before any change and expects '+values.channelsPerGroup+' × '+values.groups+' = '+expected+'.';
    by('out').textContent=output?'Output: ['+output.join(', ')+']. The batch stays '+output[0]+'; the layer emits '+output[1]+' channels and '+output[2]+' positions.':!channelsMatch?'Still a mismatch: the declared channel axis has '+channels+' but the layer expects '+expected+'. Check the data pipeline or layer configuration.':tooShort?'The channels match, but the padded sequence is shorter than the effective kernel.':'No valid output.';
    by('view').hidden=false;by('problem').hidden=true;
  } catch(error) {
    by('view').hidden=true;by('problem').hidden=false;by('problem').textContent=error.message;
  }
}
form.addEventListener('submit',event=>{event.preventDefault();render();});
form.addEventListener('input',()=>{by('square-note').hidden=true;buttons.forEach(x=>x.setAttribute('aria-pressed','false'));});
for(const button of buttons)button.addEventListener('click',()=>{
  for (const [key,value] of Object.entries(cases[button.dataset.case]))form.elements.namedItem(key).value=value;
  for(const other of buttons)other.setAttribute('aria-pressed',String(other===button));
  by('layer').open=button.dataset.case==='grouped';
  render(button.dataset.case);
});
render();
