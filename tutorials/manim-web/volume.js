import {Scene,Rectangle,VGroup,Arrow} from 'manim-web';
import {frameAt,beat} from './timeline.js';
import {createLabels} from './labels.js';
const muted='#607683',colors=['#4486aa','#5b977c','#c79a4a'],textColors=['#316d90','#40795e','#936c2e'];
const titles={import:'First, a language for tensors.',sequence:'Every value has a position.',reshape:'Same values. New coordinates.',layer:'Choose a layer.',row:'Then choose a row.',slice:'Keep every other column.',transpose:'A row becomes a column.',output:'The result, written out.'};
const codes={import:'import torch',sequence:'values = torch.arange(24)',reshape:'volume = values.reshape(2, 3, 4)',layer:'volume[1, 1] → first index: 1',row:'volume[1, 1] → second index: 1',slice:'every_other = volume[:, :, ::2]',transpose:'transposed = volume.transpose(1, 2)',output:'print(transposed)'};
export function createVolumeScene(host,step,event,{onContextLost=()=>{}}={}){
 const w=Math.max(280,host.clientWidth),id=step.id;
 const scene=new Scene(host,{width:w,height:w*.75,frameWidth:12,frameHeight:9,backgroundColor:'#fbfcfd',autoRender:false,pixelRatio:Math.min(window.devicePixelRatio||1,2),powerPreference:'low-power',preserveDrawingBuffer:false});
 let labels;
 try{
 let disposed=false,lastNote='',progress=0;
 const canvas=host.querySelector('canvas');
 const contextLost=e=>{e.preventDefault();onContextLost();};canvas.addEventListener('webglcontextlost',contextLost);
 labels=createLabels(host);
 labels.add(titles[id],[0,3.65,0],{size:40,minPixels:14,weight:600});
 labels.add(codes[id],[0,3.05,0],{size:26,minPixels:9,color:muted,mono:true});
 const footer=labels.add('',[0,-3.35,0],{size:27,minPixels:10,color:muted});
 const planes=[];
 if(['reshape','layer','slice','transpose'].includes(id))for(let l=0;l<2;l++){
  const box=new Rectangle({width:4.25,height:3.75,color:'#dde7ec',strokeWidth:1}).moveTo([-2.85+l*5.7,-.05,0]);
  const name=labels.add('layer '+l,[-2.85+l*5.7,2.15,0],{size:25,minPixels:10,color:muted});
  scene.add(box);planes.push({box,name});
 }
 const objects=[];
 if(!['import','output'].includes(id))for(let i=0;i<24;i++){
  const row=Math.floor(i/4)%3;
  const box=new Rectangle({width:.65,height:.65,color:colors[row],strokeWidth:1.5,fillOpacity:.12});
  const number=labels.add(i,[0,0,0],{size:31,minPixels:10,color:textColors[row],weight:500});
  const group=new VGroup(box);group.setUserId('value-'+i);scene.add(group);objects.push({group,box,number});
 }
 let importTarget,importArrow,importName;const output=[];
 if(id==='import'){
  const module=new Rectangle({width:3.3,height:1.5,color:colors[0],fillOpacity:.08,strokeWidth:1.5}).moveTo([-3,0,0]);
  importTarget=new Rectangle({width:3.3,height:1.5,color:colors[1],fillOpacity:.08,strokeWidth:1.5}).moveTo([3,0,0]);
  labels.add('PyTorch',[-3,0,0],{size:50,minPixels:18,color:textColors[0]});
  importName=labels.add('torch',[3,0,0],{size:50,minPixels:18,color:textColors[1]});
  importArrow=new Arrow({start:[-1.2,0,0],end:[1.2,0,0],color:muted,strokeWidth:2,tipLength:.2});scene.add(module,importArrow,importTarget);
 }
 if(id==='output'){
  const lines=(event.text||'').trimEnd().split('\n');
  lines.forEach((line,i)=>{const text=labels.add(line,[-3.35,(lines.length-1)*.24-i*.48,0],{size:30,minPixels:10,mono:true,anchor:'start'});text.element.setAttribute('xml:space','preserve');text.element.style.whiteSpace='pre';output.push(text);});
 }
 function seek(p){
  if(disposed)return;progress=p;
  const state=frameAt(id,p);
  state.tiles.forEach((t,i)=>{if(!objects[i])return;const {group,box,number}=objects[i];group.moveTo(t.position);group.opacity=t.opacity;box.setStrokeWidth(t.highlight?3:1.5);number.move(t.position);number.opacity(t.opacity);});
  let note=state.note;
  if(id==='import'){const opacity=beat(p,.2,.5);importTarget.opacity=importArrow.opacity=opacity;importName.opacity(opacity);note='A module in scope. No tensor values yet.';}
  if(id==='output'){output.forEach(line=>line.opacity(beat(p,0,.3)));note='Inspect the actual tensor in Visualizer.';}
  planes.forEach(({box,name})=>{const opacity=id==='reshape'?beat(p,.55,.83):id==='layer'?1-beat(p,.52,.85):1;box.opacity=opacity;name.opacity(opacity);});
  if(note!==lastNote){footer.text(note);lastNote=note;}
  scene.render();
 }
 labels.resize(w);
 const observer=new ResizeObserver(()=>{if(disposed||!host.clientWidth)return;scene.resize(host.clientWidth,host.clientWidth*.75);labels.resize(host.clientWidth);seek(progress);});observer.observe(host);
 seek(0);
 return {seek,destroy(){if(disposed)return;disposed=true;observer.disconnect();canvas.removeEventListener('webglcontextlost',contextLost);labels.destroy();scene.dispose();canvas.remove();}};
 }catch(error){labels?.destroy();scene.dispose();throw error;}
}
