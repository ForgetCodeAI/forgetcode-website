import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
const base=process.argv[2];
if(!base?.startsWith('https://'))throw Error('Pass the deployment HTTPS URL.');
const publicSite=process.argv.includes('--public');
async function request(path,{method='GET',headers={},body}={}){
  if(publicSite){
    const r=await fetch(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),redirect:'manual'});
    return {status:r.status,text:await r.text(),headers:r.headers};
  }
  const args=['node_modules/vercel/dist/vc.js','curl',path,'--deployment',base,'--scope','radical-sh','--','--silent','--show-error','--max-time','65','--write-out','\n%{http_code}','--request',method];
  for(const [key,value] of Object.entries(headers))args.push('--header',`${key}: ${value}`);
  if(body!==undefined)args.push('--data-binary','@-');
  const r=spawnSync(process.execPath,args,{input:body===undefined?undefined:JSON.stringify(body),encoding:'utf8',maxBuffer:6_000_000,timeout:80000});
  if(r.status!==0)throw Error(`Deployment request failed (${path}): ${r.stderr}`);
  const cut=r.stdout.lastIndexOf('\n');
  return {status:Number(r.stdout.slice(cut+1)),text:r.stdout.slice(0,cut)};
}
async function json(path,options){const r=await request(path,options);assert.equal(r.status,200,`${path}: ${r.text.slice(0,300)}`);return JSON.parse(r.text);}
for(const path of ['/','/playground','/player?embed=1&lesson=volume']){
  const r=await request(path);assert.equal(r.status,200,path);assert.ok(r.text.includes('Forget Code'));console.log('Page passed:',path);
}
const library=await json('/library.json');assert.equal(library.articles.length,8);
const tutorials=await json('/tutorials.json');assert.equal(tutorials.tutorials.length,3);
const config=await json('/api/config');assert.equal(config.runtime,'vercel-sandbox');
const headers={'Content-Type':'application/json','X-Tensor-Lens-Token':config.token,'X-Tensor-Lens-Session':config.session_id,Origin:base};
const api=(route,body)=>json('/api/'+route,{method:'POST',headers,body});
try{
  const denied=await request('/api/command',{method:'POST',headers:{...headers,'X-Tensor-Lens-Token':'tampered'},body:{action:'start',code:'x=1'}});
  assert.notEqual(denied.status,200);console.log('Invalid session rejected.');
  const code='import torch\nx = torch.arange(48).reshape(3, 4, 4)\ny = x[:, :, 1]\nprint(y)\n';
  const notes=await api('lesson',{code});assert.ok(notes.notes.length);
  assert.equal((await api('command',{action:'start',code})).status,'paused');
  const state=await api('command',{action:'continue'});assert.equal(state.status,'finished',state.error);assert.ok(state.trace.events.some(e=>e.kind==='operation'));
  const inspection=(await api('command',{action:'inspect',expression:'x'})).inspection;
  assert.deepEqual(inspection.shape,[3,4,4]);assert.equal(inspection.layers[0].values[0][0],0);
  console.log('Remote execution, slicing, trace and Layers passed.');
  await api('command',{action:'start',code:'import torch\nx=torch.arange(120).reshape(5,4,6)\n'});
  await api('command',{action:'continue'});
  assert.deepEqual((await api('command',{action:'inspect',expression:'x'})).inspection.shape,[5,4,6]);
  console.log('Edit-and-update shape refresh passed.');
  const volume=tutorials.tutorials.find(t=>t.id==='volume');
  const audio=await request('/api/speech',{method:'POST',headers,body:{text:volume.steps[2].cues[0].text,voice:'Jasper'}});
  assert.equal(audio.status,303,'Narration redirects to a pre-generated audio file.');
  console.log('Recorded narration endpoint passed.');
  if(publicSite){
    const audioFile=await fetch(new URL(audio.headers.get('location'),base));assert.equal(audioFile.status,200);assert.match(audioFile.headers.get('content-type'),/audio/);
    await audioFile.arrayBuffer();
    const video=await fetch(base+library.collections[0].intro.src,{headers:{Range:'bytes=0-1023'}});
    assert.equal(video.status,206);assert.equal((await video.arrayBuffer()).byteLength,1024);
    const captions=await fetch(base+library.collections[0].intro.captions);assert.equal(captions.status,200);assert.match(await captions.text(),/^WEBVTT/);
    console.log('Public audio, video byte-range seeking and captions passed.');
  }
}finally{await api('session/close',{});}
console.log('Deployment checks passed:',base);
