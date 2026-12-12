import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
export function issueSession(secret,owner,now=Date.now()){
  if(!secret||secret.length<32)throw Error('Session signing key is not configured.');
  const claims={name:'fc-'+randomBytes(18).toString('hex'),owner,exp:now+60*60*1000};
  const body=Buffer.from(JSON.stringify(claims)).toString('base64url');
  return `${body}.${createHmac('sha256',secret).update(body).digest('base64url')}`;
}
export function verifySession(token,secret,now=Date.now()){
  if(!secret||typeof token!=='string'||token.length>1024)throw Error('Reload the player to start a session.');
  const [body,signature,...rest]=token.split('.');
  if(!body||!signature||rest.length)throw Error('Invalid player session.');
  const expected=createHmac('sha256',secret).update(body).digest();
  const received=Buffer.from(signature,'base64url');
  if(expected.length!==received.length||!timingSafeEqual(expected,received))throw Error('Invalid player session.');
  const claims=JSON.parse(Buffer.from(body,'base64url'));
  if(!/^fc-[a-f0-9]{36}$/.test(claims.name)||!/^[a-f0-9]{32}$/.test(claims.owner)||!Number.isFinite(claims.exp)||claims.exp<=now)throw Error('This player session expired. Reload the page.');
  return claims;
}
export function ownerFor(req,secret){
  const address=req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||req.socket?.remoteAddress||'local';
  return createHmac('sha256',secret).update(String(address).split(',')[0].trim()).digest('hex').slice(0,32);
}
export function sameOrigin(req){
  if(req.headers['sec-fetch-site']==='cross-site')return false;
  if(!req.headers.origin)return true;
  try{return new URL(req.headers.origin).host===req.headers.host;}catch{return false;}
}
