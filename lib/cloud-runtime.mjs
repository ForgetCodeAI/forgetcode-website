import {Sandbox} from '@vercel/sandbox';
import {readFile} from 'node:fs/promises';
const PYTHON='/vercel/sandbox/.venv/bin/python';
const cwd='/vercel/sandbox';
let bundle;
async function find(name){
  try{return await Sandbox.get({name,resume:false});}
  catch(error){if(error.response?.status===404||error.status===404||error.statusCode===404||error.code==='not_found')return null;throw error;}
}
async function provision(claims){
  if(!process.env.SANDBOX_SNAPSHOT_ID)throw Error('Python runtime has not been provisioned.');
  const list=await Sandbox.list({namePrefix:'fc-',sortBy:'name',limit:50});
  let total=0,owned=0;
  for await(const session of list){
    if(!['pending','running'].includes(session.status))continue;
    total++;if(session.tags?.owner===claims.owner)owned++;
    if(total>=12||owned>=3)throw Error('All Python sessions are busy. Close another player or try again shortly.');
  }
  const sandbox=await Sandbox.create({name:claims.name,persistent:false,source:{type:'snapshot',snapshotId:process.env.SANDBOX_SNAPSHOT_ID},timeout:10*60*1000,resources:{vcpus:2},networkPolicy:'deny-all',tags:{app:'forgetcode',owner:claims.owner},env:{OMP_NUM_THREADS:'1',MKL_NUM_THREADS:'1'}});
  try{
    bundle??=JSON.parse(await readFile(new URL('./python-bundle.json',import.meta.url),'utf8'));
    await sandbox.writeFiles(bundle.map(f=>({path:`${cwd}/${f.path}`,content:Buffer.from(f.content)})));
    await sandbox.runCommand({cmd:PYTHON,args:['-m','tensor_lens.cloud_gateway'],cwd,detached:true});
    return sandbox;
  }catch(error){await sandbox.stop().catch(()=>{});throw error;}
}
export async function remoteCommand(claims,route,payload){
  let sandbox=await find(claims.name);
  if(route==='close'){
    if(sandbox)await sandbox.stop();
    return {closed:true};
  }
  if(payload.action==='stop'){
    if(sandbox)await sandbox.stop();
    return {status:'stopped',variables:[],output:''};
  }
  if(sandbox&&sandbox.status!=='running'){
    if(route==='command'&&payload.action!=='start')throw Error('Python session ended. Restart execution to continue.');
    await sandbox.delete();sandbox=null;
  }
  if(!sandbox){
    if(route==='command'&&payload.action!=='start')throw Error('Start execution first.');
    sandbox=await provision(claims);
  }
  const input=Buffer.from(JSON.stringify({...payload,_route:route})).toString('base64');
  const result=await sandbox.runCommand({cmd:PYTHON,args:['-m','tensor_lens.cloud_gateway',input],cwd,timeoutMs:40000});
  if(result.exitCode!==0)throw Error('Python session disconnected. Restart execution to continue.');
  const text=await result.stdout();
  if(Buffer.byteLength(text)>4_000_000)throw Error('Trace is too large to display. Use a smaller example.');
  return JSON.parse(text);
}
