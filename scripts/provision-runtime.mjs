import {Sandbox} from '@vercel/sandbox';
import {writeFile} from 'node:fs/promises';
const sandbox=await Sandbox.create({name:`forgetcode-runtime-build-${Date.now()}`,persistent:false,timeout:10*60*1000,resources:{vcpus:2}});
try{
  for(const [cmd,args] of [
    ['uv',['venv','--python','3.12','/vercel/sandbox/.venv']],
    ['uv',['pip','install','--python','/vercel/sandbox/.venv/bin/python','torch==2.6.0','--index-url','https://download.pytorch.org/whl/cpu']],
    ['uv',['pip','install','--python','/vercel/sandbox/.venv/bin/python','numpy==2.2.6','black==25.1.0']],
    ['/vercel/sandbox/.venv/bin/python',['-c','import torch, numpy, black; print(torch.__version__)']]
  ]){
    console.log(`Preparing Python: ${cmd} ${args.slice(0,2).join(' ')}`);
    const result=await sandbox.runCommand({cmd,args,timeoutMs:240000});
    if(result.exitCode!==0)throw Error(await result.stderr());
    console.log((await result.stdout()).trim());
  }
  await sandbox.update({networkPolicy:'deny-all'});
  const snapshot=await sandbox.snapshot({expiration:0});
  await writeFile('.sandbox-runtime.json',JSON.stringify({snapshotId:snapshot.snapshotId})+'\n');
  console.log('Python runtime snapshot is ready.');
}finally{await sandbox.stop().catch(()=>{});}
