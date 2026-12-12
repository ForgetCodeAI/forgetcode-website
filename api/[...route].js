import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {issueSession,verifySession,ownerFor,sameOrigin} from '../lib/session.mjs';
import {remoteCommand} from '../lib/cloud-runtime.mjs';

export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(!sameOrigin(req))return res.status(403).json({error:'Open the player on Forget Code to execute Python.'});
  const route=new URL(req.url,'https://forgetcode.com').pathname.replace(/^\/api\//,'');
  try{
    if(route==='config'&&req.method==='GET'){
      const token=issueSession(process.env.SESSION_SIGNING_KEY,ownerFor(req,process.env.SESSION_SIGNING_KEY));
      return res.json({token,session_id:token,python:'3.12',runtime:'vercel-sandbox',speech:{available:true,engine:'Recorded narration',voices:['Jasper']}});
    }
    if(req.method!=='POST')return res.status(405).json({error:'Method not allowed.'});
    if(!['command','lesson','format','speech','session/close'].includes(route))return res.status(404).json({error:'Not found.'});
    const claims=verifySession(req.headers['x-tensor-lens-token'],process.env.SESSION_SIGNING_KEY);
    if(route!=='speech'&&req.headers['x-tensor-lens-session']!==req.headers['x-tensor-lens-token'])return res.status(403).json({error:'Player session does not match.'});
    let body=req.body;if(typeof body==='string')body=JSON.parse(body);
    if(!body||typeof body!=='object'||Array.isArray(body)||Buffer.byteLength(JSON.stringify(body))>120000)return res.status(413).json({error:'Request is too large.'});
    if(route==='speech'){
      if(typeof body.text!=='string'||body.text.length>1600)return res.status(400).json({error:'Invalid narration.'});
      const hash=createHash('sha256').update('Jasper\0'+body.text).digest('hex');
      const manifest=JSON.parse(await readFile(new URL('../lib/voice-manifest.json',import.meta.url),'utf8'));
      if(!manifest[hash])return res.status(404).json({error:'No recorded narration for this text.'});
      return res.redirect(303,`/narration/${hash}.mp3`);
    }
    if(route==='lesson'){
      // Known lesson notes are generated from Python AST at build time; merely
      // opening an article does not allocate a VM.
      const manifest=JSON.parse(await readFile(new URL('../lib/lesson-notes.json',import.meta.url),'utf8'));
      const hash=createHash('sha256').update(body.code||'').digest('hex');
      if(manifest[hash])return res.json({notes:manifest[hash]});
      if(typeof body.code!=='string'||body.code.length>100000)return res.status(400).json({error:'Invalid code.'});
      return res.json(await remoteCommand(claims,'lesson',body));
    }
    if(route==='command'&&!['start','stop','step','next','continue','run_to','inspect'].includes(body.action))return res.status(400).json({error:'Unknown command.'});
    if((route==='command'&&body.action==='start'||route==='format')&&(typeof body.code!=='string'||body.code.length>100000))return res.status(400).json({error:'Code must be text, up to 100,000 characters.'});
    return res.json(await remoteCommand(claims,route==='session/close'?'close':route,body));
  }catch(error){
    console.error('Forget Code API',route,error.name,error.code||'',error.message);
    const known=/session|execution|Python|runtime|Code|Trace|player/i.test(error.message);
    return res.status(400).json({error:known?error.message:'The execution service is unavailable. Please try again shortly.'});
  }
}
